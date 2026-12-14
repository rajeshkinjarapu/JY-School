import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { masterPrisma, tenantStorage, TenantContextStore } from '../utils/prisma';
import { ensureSaasTables } from '../utils/ensureSaasTables';

interface CachedTenantRoute {
  id: string;
  schoolCode: string;
  customDomain: string;
  dbName: string | null;
  isPrimary: boolean;
  status: string;
}

let cachedTenants: CachedTenantRoute[] = [];
let cacheExpiresAt = 0;

export function invalidateTenantRoutingCache(): void {
  cacheExpiresAt = 0;
}

function normalizeHost(raw?: string | string[]): string {
  const val = Array.isArray(raw) ? raw[0] : raw || '';
  return String(val)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0]
    .replace(/^www\./, '');
}

async function getTenantRoutesCached(): Promise<CachedTenantRoute[]> {
  const now = Date.now();
  if (now < cacheExpiresAt && cachedTenants.length > 0) {
    return cachedTenants;
  }
  try {
    await ensureSaasTables();
    const rows = (await masterPrisma.$queryRawUnsafe(
      `SELECT "id", "schoolCode", COALESCE("customDomain", '') AS "customDomain", "dbName", "isPrimary", "status"
       FROM "SaasSchool"`
    )) as any[];
    cachedTenants = rows.map((r) => ({
      id: r.id,
      schoolCode: String(r.schoolCode || '').toUpperCase(),
      customDomain: normalizeHost(r.customDomain),
      dbName: r.isPrimary ? null : r.dbName || null,
      isPrimary: Boolean(r.isPrimary),
      status: String(r.status || 'ACTIVE'),
    }));
    cacheExpiresAt = now + 15_000;
  } catch {
    // Return stale cache if DB lookup fails momentarily
  }
  return cachedTenants;
}

export async function findTenantRouteByCodeOrHost(
  code?: string,
  host?: string
): Promise<CachedTenantRoute | null> {
  const tenants = await getTenantRoutesCached();
  const cleanCode = String(code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');

  if (cleanCode) {
    const byCode = tenants.find((t) => t.schoolCode === cleanCode);
    if (byCode) return byCode;
  }

  const cleanHost = normalizeHost(host);
  if (cleanHost && cleanHost !== 'localhost' && !/^\d+\.\d+\.\d+\.\d+$/.test(cleanHost)) {
    const byDomain = tenants.find((t) => t.customDomain && t.customDomain === cleanHost);
    if (byDomain) return byDomain;

    if (!cleanHost.endsWith('.vercel.app')) {
      const parts = cleanHost.split('.').filter(Boolean);
      if (parts.length >= 3 && !['www', 'app', 'erp', 'portal', 'api', 'admin'].includes(parts[0])) {
        const subCode = parts[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '');
        if (subCode.length >= 2) {
          const bySub = tenants.find((t) => t.schoolCode === subCode);
          if (bySub) return bySub;
        }
      }
    }
  }

  return null;
}

export const tenantContextMiddleware = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const store: TenantContextStore = { dbName: null, schoolId: null };

  // SaaS Control Plane endpoints always operate on Master DB
  if (req.path.startsWith('/saas')) {
    tenantStorage.run(store, () => next());
    return;
  }

  // 1. Prefer verified JWT token's tenant binding
  let token = '';
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.query.token && typeof req.query.token === 'string') {
    token = req.query.token;
  }

  if (token) {
    try {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'RajeshSecretKey_12345!@#'
      ) as { dbName?: string | null; schoolId?: string | null };
      if (decoded && (decoded.dbName || decoded.schoolId)) {
        store.dbName = decoded.dbName || null;
        store.schoolId = decoded.schoolId || null;
        tenantStorage.run(store, () => next());
        return;
      }
    } catch {
      // Fall through to header/domain resolution when token is invalid or expired
    }
  }

  // 2. Public / unauthenticated tenant resolution via X-Tenant-Code or Custom Domain
  const headerCode =
    (typeof req.headers['x-tenant-code'] === 'string' && req.headers['x-tenant-code']) ||
    (typeof req.query.schoolCode === 'string' && req.query.schoolCode) ||
    '';
  const headerHost =
    (typeof req.headers['x-tenant-host'] === 'string' && req.headers['x-tenant-host']) ||
    req.headers.host ||
    '';

  if (headerCode || headerHost) {
    const matched = await findTenantRouteByCodeOrHost(headerCode, headerHost).catch(() => null);
    if (matched) {
      store.dbName = matched.isPrimary ? null : matched.dbName || null;
      store.schoolId = matched.id;
    }
  }

  tenantStorage.run(store, () => next());
};
