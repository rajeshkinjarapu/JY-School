import { AsyncLocalStorage } from 'async_hooks';
import { PrismaClient as MainPrismaClient } from '@prisma/client';
import { PrismaClient as LocalPrismaClient } from '../../prisma/generated/local-client';

export interface TenantContextStore {
  dbName: string | null;
  schoolId?: string | null;
}

export const tenantStorage = new AsyncLocalStorage<TenantContextStore>();

declare global {
  // eslint-disable-next-line no-var
  var __prisma: MainPrismaClient | undefined;
  // eslint-disable-next-line no-var
  var __prismaLocal: LocalPrismaClient | undefined;
  // eslint-disable-next-line no-var
  var __tenantPrismaPool: Map<string, { client: MainPrismaClient; lastUsed: number }> | undefined;
}

const logConfig: ('query' | 'error' | 'warn')[] =
  process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'];

export const masterPrisma: MainPrismaClient =
  global.__prisma ||
  new MainPrismaClient({
    log: logConfig,
  });

export const prismaLocal: LocalPrismaClient =
  global.__prismaLocal ||
  new LocalPrismaClient({
    log: logConfig,
  });

const tenantPool =
  global.__tenantPrismaPool || new Map<string, { client: MainPrismaClient; lastUsed: number }>();

if (process.env.NODE_ENV !== 'production') {
  global.__prisma = masterPrisma;
  global.__prismaLocal = prismaLocal;
  global.__tenantPrismaPool = tenantPool;
} else {
  global.__tenantPrismaPool = tenantPool;
}

const MAX_TENANT_CLIENTS = 40;
const DB_NAME_REGEX = /^[a-z][a-z0-9_]{2,55}$/;

export function getMasterDatabaseName(): string {
  const rawUrl = process.env.DATABASE_URL || '';
  try {
    const parsed = new URL(rawUrl);
    return parsed.pathname.replace(/^\/+/, '').split('/')[0] || 'jy_school_db';
  } catch {
    return 'jy_school_db';
  }
}

export function isValidTenantDbName(dbName?: string | null): dbName is string {
  if (!dbName || typeof dbName !== 'string') return false;
  return DB_NAME_REGEX.test(dbName);
}

export function buildTenantDatabaseUrl(dbName: string): string {
  if (!isValidTenantDbName(dbName)) {
    throw new Error(`Invalid tenant database name: ${dbName}`);
  }
  const baseUrl = process.env.DATABASE_URL || '';
  if (!baseUrl) {
    throw new Error('DATABASE_URL is not configured');
  }
  const parsed = new URL(baseUrl);
  parsed.pathname = `/${dbName}`;
  if (!parsed.searchParams.has('connection_limit')) {
    parsed.searchParams.set('connection_limit', '5');
  }
  return parsed.toString();
}

export function getCurrentDbKey(): string {
  const store = tenantStorage.getStore();
  return store?.dbName || 'MASTER';
}

export function getTenantPrismaClient(dbName?: string | null): MainPrismaClient {
  if (!dbName) return masterPrisma;
  const masterDb = getMasterDatabaseName();
  if (dbName === masterDb) return masterPrisma;
  if (!isValidTenantDbName(dbName)) return masterPrisma;

  const existing = tenantPool.get(dbName);
  if (existing) {
    existing.lastUsed = Date.now();
    return existing.client;
  }

  // Evict least-recently-used client when pool cap is reached
  if (tenantPool.size >= MAX_TENANT_CLIENTS) {
    let oldestKey: string | null = null;
    let oldestTs = Infinity;
    for (const [k, v] of tenantPool.entries()) {
      if (v.lastUsed < oldestTs) {
        oldestTs = v.lastUsed;
        oldestKey = k;
      }
    }
    if (oldestKey) {
      const evicted = tenantPool.get(oldestKey);
      tenantPool.delete(oldestKey);
      evicted?.client.$disconnect().catch(() => {});
    }
  }

  const tenantUrl = buildTenantDatabaseUrl(dbName);
  const client = new MainPrismaClient({
    datasources: { db: { url: tenantUrl } },
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
  tenantPool.set(dbName, { client, lastUsed: Date.now() });
  return client;
}

export async function disconnectTenantPrismaClient(dbName?: string | null): Promise<void> {
  if (!dbName) return;
  const entry = tenantPool.get(dbName);
  if (entry) {
    tenantPool.delete(dbName);
    await entry.client.$disconnect().catch(() => {});
  }
}

export function getActivePrisma(): MainPrismaClient {
  const store = tenantStorage.getStore();
  if (!store?.dbName) return masterPrisma;
  return getTenantPrismaClient(store.dbName);
}

export function runWithTenantDb<T>(
  dbName: string | null | undefined,
  fn: () => Promise<T>,
  schoolId?: string | null
): Promise<T> {
  return tenantStorage.run(
    { dbName: dbName || null, schoolId: schoolId || null },
    fn
  );
}

/**
 * Dynamic Prisma router: routes every Prisma model call & raw SQL call
 * transparently to the active tenant's PostgreSQL database via AsyncLocalStorage,
 * falling back to `masterPrisma` (SVJY / Control Plane) when no tenant DB is active.
 */
export const prisma: MainPrismaClient = new Proxy(masterPrisma, {
  get(_target, prop, _receiver) {
    const client = getActivePrisma();
    const value = (client as any)[prop];
    if (typeof value === 'function') {
      return value.bind(client);
    }
    return value;
  },
});
