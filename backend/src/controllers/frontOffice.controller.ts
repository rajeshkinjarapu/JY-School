import { Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { AuthRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { prisma } from '../utils/prisma';
import { successResponse, paginatedResponse } from '../utils/response';
import { ensureFrontOfficeTables } from '../utils/ensureFrontOfficeTables';

/**
 * Front Office & Reception API — enquiry desk, visitor book, phone call log,
 * postal register, complaint register and setup master data.
 *
 * All access goes through the `frontOffice` RBAC module (see utils/rbac.ts):
 *  - SUPER_ADMIN / ADMIN / FRONT_OFFICE → Full
 *  - ACCOUNTANT / TEACHER / SECURITY     → View (read-only, enforced in authorize)
 */

interface EntityDef {
  table: string;
  label: string;
  /** Writable columns (excluding id / createdAt / updatedAt). */
  columns: string[];
  /** Columns that must have a value on create. */
  required: string[];
  /** Columns searched with ILIKE when ?search= is provided. */
  search: string[];
  /** Columns filtered with an exact match from query params. */
  filters: string[];
  dateFields: string[];
  boolFields: string[];
  /** ORDER BY clause (static, safe). */
  order: string;
  /** Column used for from/to date range filtering. */
  dateColumn: string;
  /** Whether the entity exposes PATCH /:id/status. */
  hasStatus?: boolean;
  /** Column that must be unique when provided. */
  uniqueField?: string;
}

const ENTITIES: Record<string, EntityDef> = {
  enquiries: {
    table: 'FrontOfficeEnquiry',
    label: 'Enquiry',
    columns: [
      'studentName', 'parentName', 'phone', 'email', 'classId', 'className',
      'enquiryTypeId', 'enquiryType', 'source', 'description',
      'nextFollowUpDate', 'assignedTo', 'status', 'note',
    ],
    required: ['studentName'],
    search: ['studentName', 'parentName', 'phone', 'enquiryType'],
    filters: ['status', 'enquiryTypeId', 'source', 'classId'],
    dateFields: ['nextFollowUpDate'],
    boolFields: [],
    order: '"createdAt" DESC',
    dateColumn: 'createdAt',
    hasStatus: true,
  },
  calls: {
    table: 'FrontOfficeCallLog',
    label: 'Call log',
    columns: ['name', 'phone', 'callType', 'purpose', 'callDuration', 'callDate', 'followUpDate', 'note'],
    required: ['name'],
    search: ['name', 'phone', 'purpose'],
    filters: ['callType'],
    dateFields: ['callDate', 'followUpDate'],
    boolFields: [],
    order: '"callDate" DESC',
    dateColumn: 'callDate',
  },
  postal: {
    table: 'FrontOfficePostal',
    label: 'Postal record',
    columns: ['type', 'referenceNo', 'fromTitle', 'toTitle', 'address', 'documentType', 'postalDate', 'note'],
    required: [],
    search: ['referenceNo', 'fromTitle', 'toTitle', 'address', 'documentType'],
    filters: ['type'],
    dateFields: ['postalDate'],
    boolFields: [],
    order: '"postalDate" DESC',
    dateColumn: 'postalDate',
  },
  complaints: {
    table: 'FrontOfficeComplaint',
    label: 'Complaint',
    columns: ['complaintBy', 'phone', 'against', 'complaintType', 'complaintDate', 'description', 'actionTaken', 'assignedTo', 'status'],
    required: ['complaintBy'],
    search: ['complaintBy', 'phone', 'against', 'complaintType'],
    filters: ['status', 'complaintType'],
    dateFields: ['complaintDate'],
    boolFields: [],
    order: '"complaintDate" DESC',
    dateColumn: 'complaintDate',
    hasStatus: true,
  },
  'enquiry-types': {
    table: 'FrontOfficeEnquiryType',
    label: 'Enquiry type',
    columns: ['name', 'description', 'isActive'],
    required: ['name'],
    search: ['name', 'description'],
    filters: [],
    dateFields: [],
    boolFields: ['isActive'],
    order: '"name" ASC',
    dateColumn: 'createdAt',
    uniqueField: 'name',
  },
  'visitor-purposes': {
    table: 'FrontOfficeVisitorPurpose',
    label: 'Visitor purpose',
    columns: ['name', 'description', 'isActive'],
    required: ['name'],
    search: ['name', 'description'],
    filters: [],
    dateFields: [],
    boolFields: ['isActive'],
    order: '"name" ASC',
    dateColumn: 'createdAt',
    uniqueField: 'name',
  },
};

const clampInt = (value: unknown, fallback: number, max: number): number => {
  const n = parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(n, max);
};

const normalizeValue = (def: EntityDef, column: string, value: unknown): unknown => {
  if (def.boolFields.includes(column)) {
    if (value === undefined || value === null || value === '') return true;
    return value === true || value === 'true' || value === 1 || value === '1';
  }
  if (def.dateFields.includes(column)) {
    if (value === undefined || value === null || value === '') return null;
    if (value instanceof Date) return value;
    const d = new Date(String(value));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (value === undefined || value === null || value === '') return null;
  return value;
};

const buildListFilters = (def: EntityDef, req: AuthRequest) => {
  const clauses: string[] = [];
  const params: unknown[] = [];
  const ph = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };

  for (const field of def.filters) {
    const raw = req.query[field];
    if (raw !== undefined && raw !== null && String(raw) !== '') {
      clauses.push(`"${field}" = ${ph(String(raw))}`);
    }
  }

  const search = String(req.query.search ?? '').trim();
  if (search && def.search.length) {
    const like = ph(`%${search}%`);
    clauses.push(`(${def.search.map((c) => `"${c}" ILIKE ${like}`).join(' OR ')})`);
  }

  const from = req.query.from;
  const to = req.query.to;
  if (def.dateColumn && from) clauses.push(`"${def.dateColumn}" >= ${ph(new Date(String(from)))}`);
  if (def.dateColumn && to) clauses.push(`"${def.dateColumn}" <= ${ph(new Date(String(to)))}`);

  return { whereSql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params };
};

const findRow = async (def: EntityDef, id: string): Promise<Record<string, unknown> | null> => {
  const rows = (await prisma.$queryRawUnsafe(
    `SELECT * FROM "${def.table}" WHERE "id" = $1 LIMIT 1`,
    id
  )) as any[];
  return rows[0] ?? null;
};

interface EntityHandlers {
  list: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
  get: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
  create: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
  update: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
  remove: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
  updateStatus?: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
}

const makeHandlers = (def: EntityDef): EntityHandlers => {
  const list: EntityHandlers['list'] = async (req, res, next) => {
    try {
      await ensureFrontOfficeTables();
      const { whereSql, params } = buildListFilters(def, req);
      const page = clampInt(req.query.page, 1, 100000);
      const limit = clampInt(req.query.limit, 20, 200);
      const skip = (page - 1) * limit;

      // limit/skip are sanitized integers, safe to inline (avoids LIMIT param typing issues)
      const rows = await prisma.$queryRawUnsafe(
        `SELECT * FROM "${def.table}" ${whereSql} ORDER BY ${def.order} LIMIT ${limit} OFFSET ${skip}`,
        ...params
      );
      const countRows = (await prisma.$queryRawUnsafe(
        `SELECT COUNT(*)::int AS count FROM "${def.table}" ${whereSql}`,
        ...params
      )) as any[];
      const total = countRows[0]?.count ?? 0;

      paginatedResponse(res, rows, total, page, limit, `${def.label} list fetched`);
    } catch (error) {
      next(error);
    }
  };

  const get: EntityHandlers['get'] = async (req, res, next) => {
    try {
      await ensureFrontOfficeTables();
      const row = await findRow(def, req.params.id);
      if (!row) return next(createError(`${def.label} not found`, 404));
      successResponse(res, row, `${def.label} fetched`);
    } catch (error) {
      next(error);
    }
  };

  const create: EntityHandlers['create'] = async (req, res, next) => {
    try {
      await ensureFrontOfficeTables();
      const body = (req.body ?? {}) as Record<string, unknown>;

      for (const key of def.required) {
        if (body[key] === undefined || String(body[key]).trim() === '') {
          return next(createError(`${def.label} requires '${key}'`, 400));
        }
      }

      if (def.uniqueField && body[def.uniqueField] !== undefined) {
        const dup = (await prisma.$queryRawUnsafe(
          `SELECT "id" FROM "${def.table}" WHERE LOWER("${def.uniqueField}") = LOWER($1) LIMIT 1`,
          String(body[def.uniqueField]).trim()
        )) as any[];
        if (dup[0]) return next(createError(`${def.label} already exists`, 409));
      }

      const provided = def.columns.filter((c) => body[c] !== undefined);
      const id = randomUUID();
      const columns = ['id', ...provided, 'createdAt', 'updatedAt'];
      const values: unknown[] = [id, ...provided.map((c) => normalizeValue(def, c, body[c])), new Date(), new Date()];
      const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');

      const rows = (await prisma.$queryRawUnsafe(
        `INSERT INTO "${def.table}" (${columns.map((c) => `"${c}"`).join(', ')}) VALUES (${placeholders}) RETURNING *`,
        ...values
      )) as any[];

      successResponse(res, rows[0], `${def.label} created`, 201);
    } catch (error) {
      next(error);
    }
  };

  const update: EntityHandlers['update'] = async (req, res, next) => {
    try {
      await ensureFrontOfficeTables();
      const id = req.params.id;
      const existing = await findRow(def, id);
      if (!existing) return next(createError(`${def.label} not found`, 404));

      const body = (req.body ?? {}) as Record<string, unknown>;

      if (def.uniqueField && body[def.uniqueField] !== undefined) {
        const dup = (await prisma.$queryRawUnsafe(
          `SELECT "id" FROM "${def.table}" WHERE LOWER("${def.uniqueField}") = LOWER($1) AND "id" <> $2 LIMIT 1`,
          String(body[def.uniqueField]).trim(),
          id
        )) as any[];
        if (dup[0]) return next(createError(`${def.label} already exists`, 409));
      }

      const values = def.columns.map((c) =>
        normalizeValue(def, c, body[c] !== undefined ? body[c] : existing[c])
      );
      const setSql = def.columns.map((c, i) => `"${c}" = $${i + 1}`).join(', ');

      await prisma.$executeRawUnsafe(
        `UPDATE "${def.table}" SET ${setSql}, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $${def.columns.length + 1}`,
        ...values,
        id
      );

      const row = await findRow(def, id);
      successResponse(res, row, `${def.label} updated`);
    } catch (error) {
      next(error);
    }
  };

  const remove: EntityHandlers['remove'] = async (req, res, next) => {
    try {
      await ensureFrontOfficeTables();
      const rows = (await prisma.$queryRawUnsafe(
        `DELETE FROM "${def.table}" WHERE "id" = $1 RETURNING "id"`,
        req.params.id
      )) as any[];
      if (!rows[0]) return next(createError(`${def.label} not found`, 404));
      successResponse(res, null, `${def.label} deleted`);
    } catch (error) {
      next(error);
    }
  };

  const handlers: EntityHandlers = { list, get, create, update, remove };

  if (def.hasStatus) {
    handlers.updateStatus = async (req, res, next) => {
      try {
        await ensureFrontOfficeTables();
        const status = String(req.body?.status ?? '').trim().toUpperCase();
        if (!status) return next(createError('status is required', 400));

        const rows = (await prisma.$queryRawUnsafe(
          `UPDATE "${def.table}" SET "status" = $1, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $2 RETURNING *`,
          status,
          req.params.id
        )) as any[];
        if (!rows[0]) return next(createError(`${def.label} not found`, 404));

        successResponse(res, rows[0], `${def.label} status updated`);
      } catch (error) {
        next(error);
      }
    };
  }

  return handlers;
};

export const enquiries = makeHandlers(ENTITIES.enquiries);
export const calls = makeHandlers(ENTITIES.calls);
export const postal = makeHandlers(ENTITIES.postal);
export const complaints = makeHandlers(ENTITIES.complaints);
export const enquiryTypes = makeHandlers(ENTITIES['enquiry-types']);
export const visitorPurposes = makeHandlers(ENTITIES['visitor-purposes']);

export const frontOfficeDashboard = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureFrontOfficeTables();

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const count = async (sql: string, ...params: unknown[]): Promise<number> => {
      const rows = (await prisma.$queryRawUnsafe(sql, ...params)) as any[];
      return rows[0]?.count ?? 0;
    };

    const [
      enquiriesTotal,
      enquiriesNew,
      enquiriesToday,
      enquiriesConverted,
      followUpsDueToday,
      callsToday,
      callsTotal,
      postalReceivedMonth,
      postalDispatchedMonth,
      complaintsOpen,
      complaintsResolved,
    ] = await Promise.all([
      count(`SELECT COUNT(*)::int AS count FROM "FrontOfficeEnquiry"`),
      count(`SELECT COUNT(*)::int AS count FROM "FrontOfficeEnquiry" WHERE "status" = 'NEW'`),
      count(`SELECT COUNT(*)::int AS count FROM "FrontOfficeEnquiry" WHERE "createdAt" >= $1`, startOfDay),
      count(`SELECT COUNT(*)::int AS count FROM "FrontOfficeEnquiry" WHERE "status" = 'CONVERTED'`),
      count(`SELECT COUNT(*)::int AS count FROM "FrontOfficeEnquiry" WHERE "nextFollowUpDate" >= $1 AND "nextFollowUpDate" < $2`, startOfDay, endOfDay),
      count(`SELECT COUNT(*)::int AS count FROM "FrontOfficeCallLog" WHERE "callDate" >= $1`, startOfDay),
      count(`SELECT COUNT(*)::int AS count FROM "FrontOfficeCallLog"`),
      count(`SELECT COUNT(*)::int AS count FROM "FrontOfficePostal" WHERE "type" = 'RECEIVE' AND "postalDate" >= $1`, startOfMonth),
      count(`SELECT COUNT(*)::int AS count FROM "FrontOfficePostal" WHERE "type" = 'DISPATCH' AND "postalDate" >= $1`, startOfMonth),
      count(`SELECT COUNT(*)::int AS count FROM "FrontOfficeComplaint" WHERE "status" = 'OPEN'`),
      count(`SELECT COUNT(*)::int AS count FROM "FrontOfficeComplaint" WHERE "status" = 'RESOLVED'`),
    ]);

    // Visitor stats live in the Security module's "Visitor" table; degrade
    // gracefully if that table has not been provisioned yet.
    let visitorsInside = 0;
    let visitorsToday = 0;
    try {
      visitorsInside = await count(`SELECT COUNT(*)::int AS count FROM "Visitor" WHERE "status" = 'INSIDE'`);
      visitorsToday = await count(`SELECT COUNT(*)::int AS count FROM "Visitor" WHERE "checkedInAt" >= $1`, startOfDay);
    } catch {
      visitorsInside = 0;
      visitorsToday = 0;
    }

    const recentEnquiries = await prisma.$queryRawUnsafe(
      `SELECT "id", "studentName", "phone", "enquiryType", "status", "nextFollowUpDate", "createdAt"
       FROM "FrontOfficeEnquiry" ORDER BY "createdAt" DESC LIMIT 5`
    );

    successResponse(
      res,
      {
        enquiries: {
          total: enquiriesTotal,
          new: enquiriesNew,
          today: enquiriesToday,
          converted: enquiriesConverted,
          followUpsDueToday,
        },
        calls: { today: callsToday, total: callsTotal },
        postal: { receivedThisMonth: postalReceivedMonth, dispatchedThisMonth: postalDispatchedMonth },
        complaints: { open: complaintsOpen, resolved: complaintsResolved },
        visitors: { inside: visitorsInside, today: visitorsToday },
        recentEnquiries,
      },
      'Front office dashboard fetched'
    );
  } catch (error) {
    next(error);
  }
};
