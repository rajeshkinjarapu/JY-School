import crypto from 'crypto';
import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { prisma } from '../utils/prisma';
import { ensureInventoryTables } from '../utils/ensureInventoryTables';

const num = (v: any, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const VALID_PO_STATUS = new Set(['DRAFT', 'PENDING', 'APPROVED', 'RECEIVED', 'CANCELLED']);
const VALID_PAYMENT_MODES = new Set(['CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'CARD', 'PENDING']);

// ══════════════════════════════════════════════════════════════
// VENDORS / SUPPLIERS
// ══════════════════════════════════════════════════════════════

// ── GET /api/inventory/vendors ──
export const getVendors = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const search = String(req.query.search || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim().toUpperCase();

    const [vendors, poStats] = await Promise.all([
      prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "InventoryVendor" WHERE "isActive" = true ORDER BY "name" ASC`,
      ),
      prisma.$queryRawUnsafe<any[]>(
        `SELECT "vendorId",
                COUNT(*)::int AS "poCount",
                COALESCE(SUM(CASE WHEN "status" = 'RECEIVED' THEN "totalAmount" ELSE 0 END), 0)::float AS "totalSpend",
                COUNT(CASE WHEN "status" IN ('PENDING', 'APPROVED') THEN 1 END)::int AS "openOrders"
         FROM "InventoryPurchaseOrder"
         WHERE "vendorId" IS NOT NULL
         GROUP BY "vendorId"`,
      ).catch(() => [] as any[]),
    ]);

    const statMap = new Map<string, any>();
    for (const s of poStats as any[]) {
      if (s?.vendorId) statMap.set(String(s.vendorId), s);
    }

    let rows = (vendors as any[]).map((v) => {
      const st = statMap.get(String(v.id)) || {};
      return {
        ...v,
        poCount: num(st.poCount),
        totalSpend: Math.round(num(st.totalSpend) * 100) / 100,
        openOrders: num(st.openOrders),
      };
    });

    if (category && category !== 'ALL') {
      rows = rows.filter((r) => String(r.category || '').toUpperCase() === category);
    }
    if (search) {
      rows = rows.filter((r) =>
        `${r.name || ''} ${r.code || ''} ${r.contactPerson || ''} ${r.phone || ''} ${r.gstNumber || ''}`
          .toLowerCase()
          .includes(search),
      );
    }

    res.json({ success: true, data: rows });
  } catch (err: any) {
    console.error('Error in getVendors:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to load vendors' });
  }
};

// ── POST /api/inventory/vendors ──
export const createVendor = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ success: false, message: 'Vendor name is required' });

    const id = crypto.randomUUID();
    const code = req.body?.code
      ? String(req.body.code).trim().toUpperCase()
      : `VND-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const contactPerson = req.body?.contactPerson ? String(req.body.contactPerson).trim() : null;
    const phone = req.body?.phone ? String(req.body.phone).trim() : null;
    const email = req.body?.email ? String(req.body.email).trim() : null;
    const gstNumber = req.body?.gstNumber ? String(req.body.gstNumber).trim().toUpperCase() : null;
    const address = req.body?.address ? String(req.body.address).trim() : null;
    const category = String(req.body?.category || 'GENERAL').trim().toUpperCase() || 'GENERAL';
    const notes = req.body?.notes ? String(req.body.notes).trim() : null;

    await prisma.$executeRawUnsafe(
      `INSERT INTO "InventoryVendor"
       ("id", "name", "code", "contactPerson", "phone", "email", "gstNumber", "address", "category", "notes", "isActive", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      id,
      name,
      code,
      contactPerson,
      phone,
      email,
      gstNumber,
      address,
      category,
      notes,
    );

    const created = await prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "InventoryVendor" WHERE "id" = $1`, id);
    res.status(201).json({ success: true, data: created[0], message: 'Vendor added successfully' });
  } catch (err: any) {
    console.error('Error in createVendor:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to add vendor' });
  }
};

// ── PUT /api/inventory/vendors/:id ──
export const updateVendor = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const { id } = req.params;
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ success: false, message: 'Vendor name is required' });

    const contactPerson = req.body?.contactPerson ? String(req.body.contactPerson).trim() : null;
    const phone = req.body?.phone ? String(req.body.phone).trim() : null;
    const email = req.body?.email ? String(req.body.email).trim() : null;
    const gstNumber = req.body?.gstNumber ? String(req.body.gstNumber).trim().toUpperCase() : null;
    const address = req.body?.address ? String(req.body.address).trim() : null;
    const category = String(req.body?.category || 'GENERAL').trim().toUpperCase() || 'GENERAL';
    const notes = req.body?.notes ? String(req.body.notes).trim() : null;

    await prisma.$executeRawUnsafe(
      `UPDATE "InventoryVendor"
       SET "name" = $1, "contactPerson" = $2, "phone" = $3, "email" = $4,
           "gstNumber" = $5, "address" = $6, "category" = $7, "notes" = $8,
           "updatedAt" = CURRENT_TIMESTAMP
       WHERE "id" = $9`,
      name,
      contactPerson,
      phone,
      email,
      gstNumber,
      address,
      category,
      notes,
      id,
    );

    res.json({ success: true, message: 'Vendor updated successfully' });
  } catch (err: any) {
    console.error('Error in updateVendor:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to update vendor' });
  }
};

// ── DELETE /api/inventory/vendors/:id ──
export const deleteVendor = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    await prisma.$executeRawUnsafe(
      `UPDATE "InventoryVendor" SET "isActive" = false, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $1`,
      req.params.id,
    );
    res.json({ success: true, message: 'Vendor removed' });
  } catch (err: any) {
    console.error('Error in deleteVendor:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to remove vendor' });
  }
};

// ══════════════════════════════════════════════════════════════
// PURCHASE ORDERS
// ══════════════════════════════════════════════════════════════

// ── GET /api/inventory/purchase-orders ──
export const getPurchaseOrders = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const statusFilter = String(req.query.status || '').trim().toUpperCase();

    const [orders, poItems] = await Promise.all([
      prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "InventoryPurchaseOrder" ORDER BY "createdAt" DESC LIMIT 300`,
      ),
      prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "InventoryPurchaseOrderItem"`,
      ).catch(() => [] as any[]),
    ]);

    const itemMap = new Map<string, any[]>();
    for (const pi of poItems as any[]) {
      const key = String(pi?.poId || '');
      if (!key) continue;
      const list = itemMap.get(key) || [];
      list.push(pi);
      itemMap.set(key, list);
    }

    let rows = (orders as any[]).map((po) => ({
      ...po,
      items: itemMap.get(String(po.id)) || [],
    }));

    if (statusFilter && statusFilter !== 'ALL' && VALID_PO_STATUS.has(statusFilter)) {
      rows = rows.filter((r) => String(r.status).toUpperCase() === statusFilter);
    }

    res.json({ success: true, data: rows });
  } catch (err: any) {
    console.error('Error in getPurchaseOrders:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to load purchase orders' });
  }
};

// ── POST /api/inventory/purchase-orders ──
export const createPurchaseOrder = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const vendorId = req.body?.vendorId ? String(req.body.vendorId).trim() : null;
    let vendorName = String(req.body?.vendorName || '').trim();
    const department = req.body?.department ? String(req.body.department).trim() : 'General';
    const expectedDateRaw = req.body?.expectedDate ? new Date(req.body.expectedDate) : null;
    const expectedDate = expectedDateRaw && !isNaN(expectedDateRaw.getTime()) ? expectedDateRaw : null;
    const billNumber = req.body?.billNumber ? String(req.body.billNumber).trim() : null;
    const billUrl = req.body?.billUrl ? String(req.body.billUrl).trim() : null;
    const rawPaymentMode = String(req.body?.paymentMode || 'PENDING').trim().toUpperCase();
    const paymentMode = VALID_PAYMENT_MODES.has(rawPaymentMode) ? rawPaymentMode : 'PENDING';
    const remarks = req.body?.remarks ? String(req.body.remarks).trim() : null;
    const rawStatus = String(req.body?.status || 'PENDING').trim().toUpperCase();
    const status = rawStatus === 'DRAFT' ? 'DRAFT' : 'PENDING';

    if (vendorId && !vendorName) {
      const vRows = await prisma.$queryRawUnsafe<any[]>(
        `SELECT "name" FROM "InventoryVendor" WHERE "id" = $1 LIMIT 1`,
        vendorId,
      );
      vendorName = vRows[0]?.name || '';
    }
    if (!vendorName) {
      return res.status(400).json({ success: false, message: 'Vendor name is required' });
    }

    const rawItems: any[] = Array.isArray(req.body?.items) ? req.body.items : [];
    const cleanItems = rawItems
      .map((it) => {
        const quantity = num(it?.quantity, 0);
        const unitPrice = Math.max(0, num(it?.unitPrice, 0));
        return {
          itemId: String(it?.itemId || '').trim(),
          quantity,
          unitPrice,
          totalCost: Math.round(quantity * unitPrice * 100) / 100,
        };
      })
      .filter((it) => it.itemId && it.quantity > 0);

    if (cleanItems.length === 0) {
      return res.status(400).json({ success: false, message: 'Add at least one item with valid quantity' });
    }

    const dbItems = await prisma.$queryRawUnsafe<any[]>(
      `SELECT "id", "name", "unit" FROM "InventoryItem" WHERE "isActive" = true`,
    );
    const invMap = new Map<string, any>();
    for (const d of dbItems as any[]) {
      if (d?.id) invMap.set(String(d.id), d);
    }

    const resolvedItems = cleanItems.map((it) => {
      const found = invMap.get(it.itemId);
      if (!found) {
        throw new Error('One or more selected inventory items were not found');
      }
      return {
        ...it,
        itemName: String(found.name || 'Item'),
        unit: String(found.unit || 'pcs'),
      };
    });

    const totalAmount = Math.round(resolvedItems.reduce((s, it) => s + it.totalCost, 0) * 100) / 100;
    const poId = crypto.randomUUID();
    const year = new Date().getFullYear();
    const countRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT COUNT(*)::int AS cnt FROM "InventoryPurchaseOrder"`,
    ).catch(() => [{ cnt: 0 }]);
    const seq = num(countRows[0]?.cnt) + 1;
    const poNumber = `PO-${year}-${String(seq).padStart(4, '0')}-${crypto.randomBytes(1).toString('hex').toUpperCase()}`;

    await prisma.$transaction([
      prisma.$executeRawUnsafe(
        `INSERT INTO "InventoryPurchaseOrder"
         ("id", "poNumber", "vendorId", "vendorName", "department", "orderDate", "expectedDate", "status",
          "totalAmount", "billNumber", "billUrl", "paymentMode", "syncedToExpense", "remarks", "createdBy", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, $6, $7, $8, $9, $10, $11, false, $12, $13, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        poId,
        poNumber,
        vendorId,
        vendorName,
        department,
        expectedDate,
        status,
        totalAmount,
        billNumber,
        billUrl,
        paymentMode,
        remarks,
        req.user?.id || null,
      ),
      ...resolvedItems.map((it) =>
        prisma.$executeRawUnsafe(
          `INSERT INTO "InventoryPurchaseOrderItem"
           ("id", "poId", "itemId", "itemName", "unit", "quantity", "unitPrice", "totalCost")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          crypto.randomUUID(),
          poId,
          it.itemId,
          it.itemName,
          it.unit,
          it.quantity,
          it.unitPrice,
          it.totalCost,
        ),
      ),
    ]);

    res.status(201).json({
      success: true,
      data: { id: poId, poNumber, totalAmount, status },
      message: `Purchase Order ${poNumber} created`,
    });
  } catch (err: any) {
    console.error('Error in createPurchaseOrder:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to create purchase order' });
  }
};

// ── PUT /api/inventory/purchase-orders/:id/status ──
export const updatePurchaseOrderStatus = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const { id } = req.params;
    const nextStatus = String(req.body?.status || '').trim().toUpperCase();
    if (!VALID_PO_STATUS.has(nextStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid PO status' });
    }

    const poRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "InventoryPurchaseOrder" WHERE "id" = $1 LIMIT 1`,
      id,
    );
    const po = poRows[0];
    if (!po) return res.status(404).json({ success: false, message: 'Purchase order not found' });

    if (po.status === 'RECEIVED') {
      return res.status(400).json({ success: false, message: 'Received POs cannot be modified' });
    }
    if (po.status === 'CANCELLED' && nextStatus !== 'PENDING') {
      return res.status(400).json({ success: false, message: 'Cancelled PO cannot move directly to ' + nextStatus });
    }

    if (nextStatus === 'APPROVED') {
      await prisma.$executeRawUnsafe(
        `UPDATE "InventoryPurchaseOrder"
         SET "status" = 'APPROVED', "approvedBy" = $1, "updatedAt" = CURRENT_TIMESTAMP
         WHERE "id" = $2`,
        req.user?.id || null,
        id,
      );
      return res.json({ success: true, message: `${po.poNumber} approved!` });
    }

    if (nextStatus === 'CANCELLED' || nextStatus === 'PENDING' || nextStatus === 'DRAFT') {
      await prisma.$executeRawUnsafe(
        `UPDATE "InventoryPurchaseOrder"
         SET "status" = $1, "updatedAt" = CURRENT_TIMESTAMP
         WHERE "id" = $2`,
        nextStatus,
        id,
      );
      return res.json({ success: true, message: `${po.poNumber} marked as ${nextStatus}` });
    }

    // ── RECEIVED: Auto-update Stock + Stock-In Ledger + Optional SchoolExpense Sync ──
    const billNumber = req.body?.billNumber !== undefined
      ? (String(req.body.billNumber || '').trim() || null)
      : po.billNumber;
    const billUrl = req.body?.billUrl !== undefined
      ? (String(req.body.billUrl || '').trim() || null)
      : po.billUrl;
    const rawPay = String(req.body?.paymentMode || po.paymentMode || 'CASH').trim().toUpperCase();
    const paymentMode = VALID_PAYMENT_MODES.has(rawPay) ? rawPay : 'CASH';
    const syncToExpense = req.body?.syncToExpense !== false;

    const poItems = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "InventoryPurchaseOrderItem" WHERE "poId" = $1`,
      id,
    );

    const ops: any[] = [];
    for (const pi of poItems as any[]) {
      const qty = num(pi.quantity);
      const unitPrice = num(pi.unitPrice);
      if (qty <= 0) continue;

      ops.push(
        prisma.$executeRawUnsafe(
          `UPDATE "InventoryItem"
           SET "totalQty" = "totalQty" + $1,
               "availableQty" = "availableQty" + $1,
               "unitPrice" = CASE WHEN $2 > 0 THEN $2 ELSE "unitPrice" END,
               "updatedAt" = CURRENT_TIMESTAMP
           WHERE "id" = $3`,
          qty,
          unitPrice,
          pi.itemId,
        ),
      );

      ops.push(
        prisma.$executeRawUnsafe(
          `INSERT INTO "InventoryTransaction"
           ("id", "itemId", "type", "quantity", "unitPrice", "totalCost", "department", "supplierName", "billNumber", "status", "remarks", "createdBy", "createdAt")
           VALUES ($1, $2, 'STOCK_IN', $3, $4, $5, $6, $7, $8, 'COMPLETED', $9, $10, CURRENT_TIMESTAMP)`,
          crypto.randomUUID(),
          pi.itemId,
          qty,
          unitPrice,
          num(pi.totalCost, qty * unitPrice),
          po.department || 'General',
          po.vendorName,
          billNumber,
          `Received via ${po.poNumber}`,
          req.user?.id || null,
        ),
      );
    }

    let expenseId: string | null = po.expenseId || null;
    let synced = Boolean(po.syncedToExpense);

    if (syncToExpense && !synced && num(po.totalAmount) > 0) {
      expenseId = crypto.randomUUID();
      synced = true;
      ops.push(
        prisma.$executeRawUnsafe(
          `INSERT INTO "SchoolExpense"
           ("id", "title", "category", "department", "amount", "vendorName", "billNumber", "billUrl",
            "paymentMode", "sourceType", "sourceId", "expenseDate", "remarks", "createdBy", "createdAt")
           VALUES ($1, $2, 'INVENTORY_PURCHASE', $3, $4, $5, $6, $7, $8, 'INVENTORY_PO', $9, CURRENT_TIMESTAMP, $10, $11, CURRENT_TIMESTAMP)`,
          expenseId,
          `Purchase Order ${po.poNumber} (${po.vendorName})`,
          po.department || 'General',
          num(po.totalAmount),
          po.vendorName,
          billNumber,
          billUrl,
          paymentMode,
          po.id,
          `Auto-synced from ${po.poNumber} (${poItems.length} item${poItems.length === 1 ? '' : 's'})`,
          req.user?.id || null,
        ),
      );
    }

    ops.push(
      prisma.$executeRawUnsafe(
        `UPDATE "InventoryPurchaseOrder"
         SET "status" = 'RECEIVED',
             "receivedDate" = CURRENT_TIMESTAMP,
             "billNumber" = $1,
             "billUrl" = $2,
             "paymentMode" = $3,
             "syncedToExpense" = $4,
             "expenseId" = $5,
             "receivedBy" = $6,
             "updatedAt" = CURRENT_TIMESTAMP
         WHERE "id" = $7`,
        billNumber,
        billUrl,
        paymentMode,
        synced,
        expenseId,
        req.user?.id || null,
        id,
      ),
    );

    await prisma.$transaction(ops);

    res.json({
      success: true,
      message: synced
        ? `${po.poNumber} received! Stock updated & synced to School Expenses.`
        : `${po.poNumber} received & stock updated!`,
    });
  } catch (err: any) {
    console.error('Error in updatePurchaseOrderStatus:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to update purchase order' });
  }
};

// ── DELETE /api/inventory/purchase-orders/:id ──
export const deletePurchaseOrder = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const { id } = req.params;
    const rows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT "status" FROM "InventoryPurchaseOrder" WHERE "id" = $1 LIMIT 1`,
      id,
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Purchase order not found' });
    if (rows[0].status === 'RECEIVED') {
      return res.status(400).json({ success: false, message: 'Received purchase orders cannot be deleted' });
    }
    await prisma.$transaction([
      prisma.$executeRawUnsafe(`DELETE FROM "InventoryPurchaseOrderItem" WHERE "poId" = $1`, id),
      prisma.$executeRawUnsafe(`DELETE FROM "InventoryPurchaseOrder" WHERE "id" = $1`, id),
    ]);
    res.json({ success: true, message: 'Purchase order deleted' });
  } catch (err: any) {
    console.error('Error in deletePurchaseOrder:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to delete purchase order' });
  }
};

// ══════════════════════════════════════════════════════════════
// SCHOOL EXPENSES (FINANCE SYNC LEDGER)
// ══════════════════════════════════════════════════════════════

// ── GET /api/inventory/expenses ──
export const getSchoolExpenses = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const category = String(req.query.category || '').trim().toUpperCase();
    const sourceType = String(req.query.sourceType || '').trim().toUpperCase();
    const month = String(req.query.month || '').trim(); // YYYY-MM

    let rows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "SchoolExpense" ORDER BY "expenseDate" DESC, "createdAt" DESC LIMIT 500`,
    );

    if (category && category !== 'ALL') {
      rows = rows.filter((r) => String(r.category || '').toUpperCase() === category);
    }
    if (sourceType && sourceType !== 'ALL') {
      rows = rows.filter((r) => String(r.sourceType || '').toUpperCase() === sourceType);
    }
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      rows = rows.filter((r) => {
        const d = new Date(r.expenseDate || r.createdAt);
        if (isNaN(d.getTime())) return false;
        const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        return m === month;
      });
    }

    const totalAmount = Math.round(rows.reduce((s, r) => s + num(r.amount), 0) * 100) / 100;
    const syncedCount = rows.filter((r) => r.sourceType === 'INVENTORY_PO' || r.sourceType === 'INVENTORY_STOCK_IN').length;

    res.json({ success: true, data: { expenses: rows, totalAmount, syncedCount } });
  } catch (err: any) {
    console.error('Error in getSchoolExpenses:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to load expenses' });
  }
};

// ── POST /api/inventory/expenses ──
export const createSchoolExpense = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const title = String(req.body?.title || '').trim();
    const amount = num(req.body?.amount, 0);
    if (!title || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Title and valid amount (> 0) are required' });
    }

    const id = crypto.randomUUID();
    const category = String(req.body?.category || 'OTHER').trim().toUpperCase() || 'OTHER';
    const department = req.body?.department ? String(req.body.department).trim() : 'General';
    const vendorName = req.body?.vendorName ? String(req.body.vendorName).trim() : null;
    const billNumber = req.body?.billNumber ? String(req.body.billNumber).trim() : null;
    const billUrl = req.body?.billUrl ? String(req.body.billUrl).trim() : null;
    const rawPay = String(req.body?.paymentMode || 'CASH').trim().toUpperCase();
    const paymentMode = VALID_PAYMENT_MODES.has(rawPay) ? rawPay : 'CASH';
    const rawDate = req.body?.expenseDate ? new Date(req.body.expenseDate) : new Date();
    const expenseDate = !isNaN(rawDate.getTime()) ? rawDate : new Date();
    const remarks = req.body?.remarks ? String(req.body.remarks).trim() : null;

    await prisma.$executeRawUnsafe(
      `INSERT INTO "SchoolExpense"
       ("id", "title", "category", "department", "amount", "vendorName", "billNumber", "billUrl",
        "paymentMode", "sourceType", "sourceId", "expenseDate", "remarks", "createdBy", "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'MANUAL', NULL, $10, $11, $12, CURRENT_TIMESTAMP)`,
      id,
      title,
      category,
      department,
      amount,
      vendorName,
      billNumber,
      billUrl,
      paymentMode,
      expenseDate,
      remarks,
      req.user?.id || null,
    );

    const created = await prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "SchoolExpense" WHERE "id" = $1`, id);
    res.status(201).json({ success: true, data: created[0], message: 'Expense recorded in School Ledger' });
  } catch (err: any) {
    console.error('Error in createSchoolExpense:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to record expense' });
  }
};

// ── DELETE /api/inventory/expenses/:id ──
export const deleteSchoolExpense = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    await prisma.$executeRawUnsafe(`DELETE FROM "SchoolExpense" WHERE "id" = $1`, req.params.id);
    res.json({ success: true, message: 'Expense entry removed' });
  } catch (err: any) {
    console.error('Error in deleteSchoolExpense:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to delete expense' });
  }
};

// ══════════════════════════════════════════════════════════════
// DEPARTMENT CONSUMPTION & SPEND ANALYTICS
// ══════════════════════════════════════════════════════════════

// ── GET /api/inventory/analytics/departments ──
export const getDepartmentAnalytics = async (_req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();

    const [deptIssueRows, monthlyPurchaseRows, monthlyExpenseRows, vendorSpendRows, catSpendRows, openPoRows] =
      await Promise.all([
        prisma.$queryRawUnsafe<any[]>(
          `SELECT COALESCE(NULLIF(TRIM("department"), ''), 'General') AS "department",
                  COUNT(*)::int AS "issueCount",
                  COALESCE(SUM("quantity"), 0)::float AS "totalQty",
                  COALESCE(SUM("totalCost"), 0)::float AS "totalValue"
           FROM "InventoryTransaction"
           WHERE "type" = 'ISSUE'
           GROUP BY COALESCE(NULLIF(TRIM("department"), ''), 'General')
           ORDER BY "totalValue" DESC`,
        ).catch(() => [] as any[]),
        prisma.$queryRawUnsafe<any[]>(
          `SELECT to_char(date_trunc('month', "createdAt"), 'YYYY-MM') AS "ym",
                  COALESCE(SUM("totalCost"), 0)::float AS "total"
           FROM "InventoryTransaction"
           WHERE "type" = 'STOCK_IN' AND "createdAt" >= CURRENT_DATE - INTERVAL '6 months'
           GROUP BY 1 ORDER BY 1 ASC`,
        ).catch(() => [] as any[]),
        prisma.$queryRawUnsafe<any[]>(
          `SELECT to_char(date_trunc('month', "expenseDate"), 'YYYY-MM') AS "ym",
                  COALESCE(SUM("amount"), 0)::float AS "total"
           FROM "SchoolExpense"
           WHERE "expenseDate" >= CURRENT_DATE - INTERVAL '6 months'
           GROUP BY 1 ORDER BY 1 ASC`,
        ).catch(() => [] as any[]),
        prisma.$queryRawUnsafe<any[]>(
          `SELECT "vendorName",
                  COUNT(*)::int AS "poCount",
                  COALESCE(SUM("totalAmount"), 0)::float AS "totalSpend"
           FROM "InventoryPurchaseOrder"
           WHERE "status" = 'RECEIVED'
           GROUP BY "vendorName"
           ORDER BY "totalSpend" DESC
           LIMIT 10`,
        ).catch(() => [] as any[]),
        prisma.$queryRawUnsafe<any[]>(
          `SELECT COALESCE(i."category", 'OTHER') AS "category",
                  COALESCE(SUM(t."totalCost"), 0)::float AS "spent",
                  COALESCE(SUM(t."quantity"), 0)::float AS "qty"
           FROM "InventoryTransaction" t
           LEFT JOIN "InventoryItem" i ON i."id" = t."itemId"
           WHERE t."type" = 'STOCK_IN'
           GROUP BY 1
           ORDER BY "spent" DESC`,
        ).catch(() => [] as any[]),
        prisma.$queryRawUnsafe<any[]>(
          `SELECT COUNT(*)::int AS "cnt",
                  COALESCE(SUM("totalAmount"), 0)::float AS "amount"
           FROM "InventoryPurchaseOrder"
           WHERE "status" IN ('PENDING', 'APPROVED')`,
        ).catch(() => [{ cnt: 0, amount: 0 }]),
      ]);

    // Build continuous last-6-months timeline
    const purchaseMap = new Map<string, number>();
    for (const r of monthlyPurchaseRows as any[]) {
      if (r?.ym) purchaseMap.set(String(r.ym), num(r.total));
    }
    const expenseMap = new Map<string, number>();
    for (const r of monthlyExpenseRows as any[]) {
      if (r?.ym) expenseMap.set(String(r.ym), num(r.total));
    }

    const monthlyTrend: Array<{ ym: string; label: string; purchases: number; expenses: number }> = [];
    const now = new Date();
    const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyTrend.push({
        ym,
        label: `${shortMonths[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
        purchases: Math.round((purchaseMap.get(ym) || 0) * 100) / 100,
        expenses: Math.round((expenseMap.get(ym) || 0) * 100) / 100,
      });
    }

    res.json({
      success: true,
      data: {
        departments: (deptIssueRows as any[]).map((d) => ({
          department: d.department || 'General',
          issueCount: num(d.issueCount),
          totalQty: num(d.totalQty),
          totalValue: Math.round(num(d.totalValue) * 100) / 100,
        })),
        monthlyTrend,
        topVendors: (vendorSpendRows as any[]).map((v) => ({
          vendorName: v.vendorName || 'Unknown',
          poCount: num(v.poCount),
          totalSpend: Math.round(num(v.totalSpend) * 100) / 100,
        })),
        categorySpend: (catSpendRows as any[]).map((c) => ({
          category: c.category || 'OTHER',
          spent: Math.round(num(c.spent) * 100) / 100,
          qty: num(c.qty),
        })),
        openPoCount: num(openPoRows[0]?.cnt),
        openPoAmount: Math.round(num(openPoRows[0]?.amount) * 100) / 100,
      },
    });
  } catch (err: any) {
    console.error('Error in getDepartmentAnalytics:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to load analytics' });
  }
};
