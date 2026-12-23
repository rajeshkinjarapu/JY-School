import crypto from 'crypto';
import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { prisma } from '../utils/prisma';
import { ensureInventoryTables } from '../utils/ensureInventoryTables';

const num = (v: any, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const parseDateOrNull = (val: any): Date | null => {
  if (!val) return null;
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
};

const VALID_CONDITIONS = new Set(['GOOD', 'NEEDS_REPAIR', 'UNDER_MAINTENANCE', 'RETIRED']);
const VALID_LOG_TYPES = new Set(['MAINTENANCE', 'REPAIR', 'AMC', 'INSPECTION', 'WARRANTY_CLAIM', 'STATUS_CHANGE']);
const VALID_PAYMENT_MODES = new Set(['CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'CARD', 'FREE']);

// ══════════════════════════════════════════════════════════════
// FIXED ASSETS & QR TRACKING
// ══════════════════════════════════════════════════════════════

// ── GET /api/inventory/assets ──
export const getAssets = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const search = String(req.query.search || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim().toUpperCase();
    const condition = String(req.query.condition || '').trim().toUpperCase();

    const [assets, logs] = await Promise.all([
      prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "InventoryAsset" WHERE "isActive" = true ORDER BY "createdAt" DESC`,
      ),
      prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "InventoryAssetLog" ORDER BY "logDate" DESC, "createdAt" DESC`,
      ).catch(() => [] as any[]),
    ]);

    const logMap = new Map<string, any[]>();
    for (const l of logs as any[]) {
      const k = String(l?.assetId || '');
      if (!k) continue;
      const list = logMap.get(k) || [];
      list.push(l);
      logMap.set(k, list);
    }

    let rows = (assets as any[]).map((a) => {
      const assetLogs = logMap.get(String(a.id)) || [];
      return {
        ...a,
        logCount: assetLogs.length,
        totalMaintenanceCost: Math.round(assetLogs.reduce((s, l) => s + num(l.cost), 0) * 100) / 100,
        recentLogs: assetLogs.slice(0, 5),
      };
    });

    if (category && category !== 'ALL') {
      rows = rows.filter((r) => String(r.category || '').toUpperCase() === category);
    }
    if (condition && condition !== 'ALL') {
      rows = rows.filter((r) => String(r.condition || '').toUpperCase() === condition);
    }
    if (search) {
      rows = rows.filter((r) =>
        `${r.assetTag || ''} ${r.name || ''} ${r.serialNumber || ''} ${r.brand || ''} ${r.location || ''} ${r.assignedTo || ''}`
          .toLowerCase()
          .includes(search),
      );
    }

    res.json({ success: true, data: rows });
  } catch (err: any) {
    console.error('Error in getAssets:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to load assets' });
  }
};

// ── GET /api/inventory/assets/lookup/:tag (For Mobile QR Scanner) ──
export const lookupAssetByTag = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const rawTag = decodeURIComponent(String(req.params.tag || '')).trim().toUpperCase();
    if (!rawTag) return res.status(400).json({ success: false, message: 'Asset QR tag is required' });

    const assetRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "InventoryAsset"
       WHERE "isActive" = true AND (UPPER("assetTag") = $1 OR "id" = $2 OR UPPER(COALESCE("serialNumber", '')) = $1)
       LIMIT 1`,
      rawTag,
      String(req.params.tag || '').trim(),
    );

    const asset = assetRows[0];
    if (!asset) {
      return res.status(404).json({ success: false, message: `No asset found for tag "${rawTag}"` });
    }

    const logs = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "InventoryAssetLog" WHERE "assetId" = $1 ORDER BY "logDate" DESC, "createdAt" DESC LIMIT 20`,
      asset.id,
    ).catch(() => [] as any[]);

    res.json({ success: true, data: { ...asset, logs } });
  } catch (err: any) {
    console.error('Error in lookupAssetByTag:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to lookup asset' });
  }
};

// ── POST /api/inventory/assets ──
export const createAsset = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ success: false, message: 'Asset name is required' });

    const id = crypto.randomUUID();
    const assetTag = req.body?.assetTag
      ? String(req.body.assetTag).trim().toUpperCase()
      : `JY-AST-${new Date().getFullYear().toString().slice(-2)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const category = String(req.body?.category || 'ELECTRONICS').trim().toUpperCase() || 'ELECTRONICS';
    const serialNumber = req.body?.serialNumber ? String(req.body.serialNumber).trim() : null;
    const brand = req.body?.brand ? String(req.body.brand).trim() : null;
    const location = req.body?.location ? String(req.body.location).trim() : null;
    const assignedTo = req.body?.assignedTo ? String(req.body.assignedTo).trim() : null;
    const purchaseDate = parseDateOrNull(req.body?.purchaseDate);
    const purchaseCost = Math.max(0, num(req.body?.purchaseCost, 0));
    const vendorName = req.body?.vendorName ? String(req.body.vendorName).trim() : null;
    const warrantyExpiry = parseDateOrNull(req.body?.warrantyExpiry);
    const amcExpiry = parseDateOrNull(req.body?.amcExpiry);
    const rawCond = String(req.body?.condition || 'GOOD').trim().toUpperCase();
    const condition = VALID_CONDITIONS.has(rawCond) ? rawCond : 'GOOD';
    const notes = req.body?.notes ? String(req.body.notes).trim() : null;

    await prisma.$executeRawUnsafe(
      `INSERT INTO "InventoryAsset"
       ("id", "assetTag", "name", "category", "serialNumber", "brand", "location", "assignedTo",
        "purchaseDate", "purchaseCost", "vendorName", "warrantyExpiry", "amcExpiry", "condition",
        "notes", "isActive", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      id,
      assetTag,
      name,
      category,
      serialNumber,
      brand,
      location,
      assignedTo,
      purchaseDate,
      purchaseCost,
      vendorName,
      warrantyExpiry,
      amcExpiry,
      condition,
      notes,
    );

    const created = await prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "InventoryAsset" WHERE "id" = $1`, id);
    res.status(201).json({ success: true, data: created[0], message: `Asset registered (${assetTag})` });
  } catch (err: any) {
    if (String(err?.message || '').toLowerCase().includes('unique')) {
      return res.status(409).json({ success: false, message: 'Asset Tag already exists. Choose a unique tag.' });
    }
    console.error('Error in createAsset:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to register asset' });
  }
};

// ── PUT /api/inventory/assets/:id ──
export const updateAsset = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const { id } = req.params;
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ success: false, message: 'Asset name is required' });

    const category = String(req.body?.category || 'ELECTRONICS').trim().toUpperCase() || 'ELECTRONICS';
    const serialNumber = req.body?.serialNumber ? String(req.body.serialNumber).trim() : null;
    const brand = req.body?.brand ? String(req.body.brand).trim() : null;
    const location = req.body?.location ? String(req.body.location).trim() : null;
    const assignedTo = req.body?.assignedTo ? String(req.body.assignedTo).trim() : null;
    const purchaseDate = parseDateOrNull(req.body?.purchaseDate);
    const purchaseCost = Math.max(0, num(req.body?.purchaseCost, 0));
    const vendorName = req.body?.vendorName ? String(req.body.vendorName).trim() : null;
    const warrantyExpiry = parseDateOrNull(req.body?.warrantyExpiry);
    const amcExpiry = parseDateOrNull(req.body?.amcExpiry);
    const rawCond = String(req.body?.condition || 'GOOD').trim().toUpperCase();
    const condition = VALID_CONDITIONS.has(rawCond) ? rawCond : 'GOOD';
    const notes = req.body?.notes ? String(req.body.notes).trim() : null;

    await prisma.$executeRawUnsafe(
      `UPDATE "InventoryAsset"
       SET "name" = $1, "category" = $2, "serialNumber" = $3, "brand" = $4,
           "location" = $5, "assignedTo" = $6, "purchaseDate" = $7, "purchaseCost" = $8,
           "vendorName" = $9, "warrantyExpiry" = $10, "amcExpiry" = $11, "condition" = $12,
           "notes" = $13, "updatedAt" = CURRENT_TIMESTAMP
       WHERE "id" = $14`,
      name,
      category,
      serialNumber,
      brand,
      location,
      assignedTo,
      purchaseDate,
      purchaseCost,
      vendorName,
      warrantyExpiry,
      amcExpiry,
      condition,
      notes,
      id,
    );

    res.json({ success: true, message: 'Asset updated successfully' });
  } catch (err: any) {
    console.error('Error in updateAsset:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to update asset' });
  }
};

// ── DELETE /api/inventory/assets/:id ──
export const deleteAsset = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    await prisma.$executeRawUnsafe(
      `UPDATE "InventoryAsset" SET "isActive" = false, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $1`,
      req.params.id,
    );
    res.json({ success: true, message: 'Asset removed from active register' });
  } catch (err: any) {
    console.error('Error in deleteAsset:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to delete asset' });
  }
};

// ── POST /api/inventory/assets/:id/logs ──
export const addAssetLog = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const assetId = req.params.id;
    const description = String(req.body?.description || '').trim();
    if (!description) {
      return res.status(400).json({ success: false, message: 'Maintenance/service description is required' });
    }

    const assetRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "InventoryAsset" WHERE "id" = $1 LIMIT 1`,
      assetId,
    );
    const asset = assetRows[0];
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found' });

    const rawType = String(req.body?.logType || 'MAINTENANCE').trim().toUpperCase();
    const logType = VALID_LOG_TYPES.has(rawType) ? rawType : 'MAINTENANCE';
    const cost = Math.max(0, num(req.body?.cost, 0));
    const vendorName = req.body?.vendorName ? String(req.body.vendorName).trim() : null;
    const performedBy = req.body?.performedBy ? String(req.body.performedBy).trim() : null;
    const logDate = parseDateOrNull(req.body?.logDate) || new Date();
    const nextServiceDate = parseDateOrNull(req.body?.nextServiceDate);
    const syncToExpense = Boolean(req.body?.syncToExpense) && cost > 0;
    const rawNewCond = req.body?.newCondition ? String(req.body.newCondition).trim().toUpperCase() : '';
    const newCondition = VALID_CONDITIONS.has(rawNewCond) ? rawNewCond : '';
    const logId = crypto.randomUUID();

    const ops: any[] = [
      prisma.$executeRawUnsafe(
        `INSERT INTO "InventoryAssetLog"
         ("id", "assetId", "logType", "description", "cost", "vendorName", "performedBy",
          "logDate", "nextServiceDate", "syncedToExpense", "createdBy", "createdAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_TIMESTAMP)`,
        logId,
        assetId,
        logType,
        description,
        cost,
        vendorName,
        performedBy,
        logDate,
        nextServiceDate,
        syncToExpense,
        req.user?.id || null,
      ),
    ];

    if (newCondition) {
      ops.push(
        prisma.$executeRawUnsafe(
          `UPDATE "InventoryAsset" SET "condition" = $1, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $2`,
          newCondition,
          assetId,
        ),
      );
    }

    if (syncToExpense) {
      ops.push(
        prisma.$executeRawUnsafe(
          `INSERT INTO "SchoolExpense"
           ("id", "title", "category", "department", "amount", "vendorName", "billNumber", "billUrl",
            "paymentMode", "sourceType", "sourceId", "expenseDate", "remarks", "createdBy", "createdAt")
           VALUES ($1, $2, 'MAINTENANCE', $3, $4, $5, NULL, NULL, 'CASH', 'ASSET_MAINTENANCE', $6, $7, $8, $9, CURRENT_TIMESTAMP)`,
          crypto.randomUUID(),
          `${logType}: ${asset.name} (${asset.assetTag})`,
          asset.location || 'Maintenance',
          cost,
          vendorName,
          logId,
          logDate,
          description,
          req.user?.id || null,
        ),
      );
    }

    await prisma.$transaction(ops);

    res.status(201).json({
      success: true,
      message: syncToExpense
        ? 'Maintenance log saved & synced to School Expenses!'
        : 'Maintenance log saved!',
    });
  } catch (err: any) {
    console.error('Error in addAssetLog:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to add asset log' });
  }
};

// ══════════════════════════════════════════════════════════════
// UNIFORM & BOOKS STUDENT DISTRIBUTION
// ══════════════════════════════════════════════════════════════

// ── GET /api/inventory/distributions ──
export const getDistributions = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const search = String(req.query.search || '').trim().toLowerCase();
    const paymentStatus = String(req.query.paymentStatus || '').trim().toUpperCase();

    let rows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "InventoryDistribution" ORDER BY "issuedDate" DESC, "createdAt" DESC LIMIT 500`,
    );

    if (paymentStatus && paymentStatus !== 'ALL') {
      rows = rows.filter((r) => String(r.paymentStatus || '').toUpperCase() === paymentStatus);
    }
    if (search) {
      rows = rows.filter((r) =>
        `${r.receiptNo || ''} ${r.studentName || ''} ${r.rollNo || ''} ${r.className || ''} ${r.itemName || ''}`
          .toLowerCase()
          .includes(search),
      );
    }

    const totalCollected = Math.round(
      rows
        .filter((r) => r.paymentStatus === 'PAID')
        .reduce((s, r) => s + num(r.totalAmount), 0) * 100,
    ) / 100;
    const totalPending = Math.round(
      rows
        .filter((r) => r.paymentStatus === 'PENDING')
        .reduce((s, r) => s + num(r.totalAmount), 0) * 100,
    ) / 100;

    res.json({ success: true, data: { distributions: rows, totalCollected, totalPending } });
  } catch (err: any) {
    console.error('Error in getDistributions:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to load distributions' });
  }
};

// ── POST /api/inventory/distributions ──
export const createDistribution = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const itemId = String(req.body?.itemId || '').trim();
    const studentName = String(req.body?.studentName || '').trim();
    const quantity = Math.max(1, num(req.body?.quantity, 1));
    if (!itemId || !studentName) {
      return res.status(400).json({ success: false, message: 'Student name and item are required' });
    }

    const itemRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "InventoryItem" WHERE "id" = $1 LIMIT 1`,
      itemId,
    );
    const item = itemRows[0];
    if (!item) return res.status(404).json({ success: false, message: 'Selected item not found' });
    if (num(item.availableQty) < quantity) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock. Only ${item.availableQty} ${item.unit} available.`,
      });
    }

    const studentId = req.body?.studentId ? String(req.body.studentId).trim() : null;
    const rollNo = req.body?.rollNo ? String(req.body.rollNo).trim() : null;
    const className = req.body?.className ? String(req.body.className).trim() : null;
    const unitPrice = req.body?.unitPrice !== undefined ? Math.max(0, num(req.body.unitPrice, 0)) : num(item.unitPrice, 0);
    const totalAmount = Math.round(quantity * unitPrice * 100) / 100;
    const rawPayStatus = String(req.body?.paymentStatus || 'PAID').trim().toUpperCase();
    const paymentStatus = ['PAID', 'PENDING', 'FREE'].includes(rawPayStatus) ? rawPayStatus : 'PAID';
    const rawMode = String(req.body?.paymentMode || 'CASH').trim().toUpperCase();
    const paymentMode = VALID_PAYMENT_MODES.has(rawMode) ? rawMode : 'CASH';
    const remarks = req.body?.remarks ? String(req.body.remarks).trim() : null;
    const id = crypto.randomUUID();
    const receiptNo = `UNI-${new Date().getFullYear().toString().slice(-2)}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    await prisma.$transaction([
      prisma.$executeRawUnsafe(
        `UPDATE "InventoryItem" SET "availableQty" = "availableQty" - $1, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $2`,
        quantity,
        itemId,
      ),
      prisma.$executeRawUnsafe(
        `INSERT INTO "InventoryTransaction"
         ("id", "itemId", "type", "quantity", "unitPrice", "totalCost", "personName", "department", "status", "remarks", "createdBy", "createdAt")
         VALUES ($1, $2, 'ISSUE', $3, $4, $5, $6, $7, 'COMPLETED', $8, $9, CURRENT_TIMESTAMP)`,
        crypto.randomUUID(),
        itemId,
        quantity,
        unitPrice,
        totalAmount,
        studentName,
        className || 'Student Distribution',
        `Receipt ${receiptNo}`,
        req.user?.id || null,
      ),
      prisma.$executeRawUnsafe(
        `INSERT INTO "InventoryDistribution"
         ("id", "receiptNo", "studentId", "studentName", "rollNo", "className", "itemId", "itemName", "unit",
          "quantity", "unitPrice", "totalAmount", "paymentStatus", "paymentMode", "issuedDate", "remarks", "createdBy", "createdAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, CURRENT_TIMESTAMP, $15, $16, CURRENT_TIMESTAMP)`,
        id,
        receiptNo,
        studentId,
        studentName,
        rollNo,
        className,
        itemId,
        item.name,
        item.unit || 'pcs',
        quantity,
        unitPrice,
        totalAmount,
        paymentStatus,
        paymentMode,
        remarks,
        req.user?.id || null,
      ),
    ]);

    const created = await prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "InventoryDistribution" WHERE "id" = $1`, id);
    res.status(201).json({ success: true, data: created[0], message: `Issued & receipt ${receiptNo} generated!` });
  } catch (err: any) {
    console.error('Error in createDistribution:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to record distribution' });
  }
};

// ── PUT /api/inventory/distributions/:id/payment ──
export const updateDistributionPayment = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const { id } = req.params;
    const rawPayStatus = String(req.body?.paymentStatus || 'PAID').trim().toUpperCase();
    const paymentStatus = ['PAID', 'PENDING', 'FREE'].includes(rawPayStatus) ? rawPayStatus : 'PAID';
    const rawMode = String(req.body?.paymentMode || 'CASH').trim().toUpperCase();
    const paymentMode = VALID_PAYMENT_MODES.has(rawMode) ? rawMode : 'CASH';

    await prisma.$executeRawUnsafe(
      `UPDATE "InventoryDistribution" SET "paymentStatus" = $1, "paymentMode" = $2 WHERE "id" = $3`,
      paymentStatus,
      paymentMode,
      id,
    );

    res.json({ success: true, message: `Marked as ${paymentStatus}` });
  } catch (err: any) {
    console.error('Error in updateDistributionPayment:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to update payment' });
  }
};

// ── DELETE /api/inventory/distributions/:id (Restores stock) ──
export const deleteDistribution = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const { id } = req.params;
    const rows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "InventoryDistribution" WHERE "id" = $1 LIMIT 1`,
      id,
    );
    const dist = rows[0];
    if (!dist) return res.status(404).json({ success: false, message: 'Distribution record not found' });

    await prisma.$transaction([
      prisma.$executeRawUnsafe(
        `UPDATE "InventoryItem" SET "availableQty" = "availableQty" + $1, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $2`,
        num(dist.quantity),
        dist.itemId,
      ),
      prisma.$executeRawUnsafe(`DELETE FROM "InventoryDistribution" WHERE "id" = $1`, id),
    ]);

    res.json({ success: true, message: 'Record deleted & stock restored' });
  } catch (err: any) {
    console.error('Error in deleteDistribution:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to delete distribution' });
  }
};
