import { prisma, getCurrentDbKey, runWithTenantDb } from './prisma';

export type AccessLevel = 'Full' | 'Manage' | 'View' | 'None';
export type RbacRole = 'SUPER_ADMIN' | 'ADMIN' | 'ACCOUNTANT' | 'TEACHER' | 'TRANSPORT_MANAGER' | 'SECURITY' | 'FRONT_OFFICE';
export type RbacModuleKey =
  | 'students'
  | 'finance'
  | 'exams'
  | 'questionBank'
  | 'attendance'
  | 'hrSalary'
  | 'transport'
  | 'hostel'
  | 'gatePass'
  | 'frontOffice'
  | 'settings';

export type RbacMatrixMap = Record<RbacModuleKey, Record<RbacRole, AccessLevel>>;

export const RBAC_MODULES: { key: RbacModuleKey; label: string }[] = [
  { key: 'students', label: 'Students & Admissions' },
  { key: 'finance', label: 'Finance & Fee Approvals' },
  { key: 'exams', label: 'Exams, Marks & OMR' },
  { key: 'questionBank', label: 'Question Bank & AI Studio' },
  { key: 'attendance', label: 'Attendance & Homework' },
  { key: 'hrSalary', label: 'HR Salary & Payroll' },
  { key: 'transport', label: 'Transport & Fleet' },
  { key: 'hostel', label: 'Hostel & Mess' },
  { key: 'gatePass', label: 'Gate Pass Verification' },
  { key: 'frontOffice', label: 'Front Office & Reception' },
  { key: 'settings', label: 'Website CMS & Settings' },
];

export const DEFAULT_RBAC_MATRIX: RbacMatrixMap = {
  students:     { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'View',   TEACHER: 'Manage', TRANSPORT_MANAGER: 'View', SECURITY: 'View', FRONT_OFFICE: 'View' },
  finance:      { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'Full',   TEACHER: 'None',   TRANSPORT_MANAGER: 'None', SECURITY: 'None', FRONT_OFFICE: 'View' },
  exams:        { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'None',   TEACHER: 'Manage', TRANSPORT_MANAGER: 'None', SECURITY: 'None', FRONT_OFFICE: 'None' },
  questionBank: { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'None',   TEACHER: 'Manage', TRANSPORT_MANAGER: 'None', SECURITY: 'None', FRONT_OFFICE: 'None' },
  attendance:   { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'View',   TEACHER: 'Full',   TRANSPORT_MANAGER: 'None', SECURITY: 'None', FRONT_OFFICE: 'None' },
  hrSalary:     { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'Manage', TEACHER: 'View',   TRANSPORT_MANAGER: 'None', SECURITY: 'None', FRONT_OFFICE: 'None' },
  transport:    { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'View',   TEACHER: 'None',   TRANSPORT_MANAGER: 'Full', SECURITY: 'None', FRONT_OFFICE: 'None' },
  hostel:       { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'View',   TEACHER: 'View',   TRANSPORT_MANAGER: 'None', SECURITY: 'View', FRONT_OFFICE: 'None' },
  gatePass:     { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'None',   TEACHER: 'Manage', TRANSPORT_MANAGER: 'None', SECURITY: 'Manage', FRONT_OFFICE: 'View' },
  frontOffice:  { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'View',   TEACHER: 'View',   TRANSPORT_MANAGER: 'None', SECURITY: 'View', FRONT_OFFICE: 'Full' },
  settings:     { SUPER_ADMIN: 'Full', ADMIN: 'Manage', ACCOUNTANT: 'None',   TEACHER: 'None',   TRANSPORT_MANAGER: 'None', SECURITY: 'None', FRONT_OFFICE: 'None' },
};

const VALID_LEVELS: AccessLevel[] = ['Full', 'Manage', 'View', 'None'];
const EDITABLE_ROLES: RbacRole[] = ['ADMIN', 'ACCOUNTANT', 'TEACHER', 'TRANSPORT_MANAGER', 'SECURITY', 'FRONT_OFFICE'];

const cloneDefaults = (): RbacMatrixMap =>
  JSON.parse(JSON.stringify(DEFAULT_RBAC_MATRIX)) as RbacMatrixMap;

const rbacReadyDbs = new Set<string>();
const cachedMatrixByDb = new Map<string, RbacMatrixMap>();

export const ensureRbacTableExists = async () => {
  const dbKey = getCurrentDbKey();
  if (rbacReadyDbs.has(dbKey)) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "RolePermission" (
        "id" TEXT PRIMARY KEY,
        "role" TEXT NOT NULL,
        "moduleKey" TEXT NOT NULL,
        "accessLevel" TEXT NOT NULL,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await prisma.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS "RolePermission_role_moduleKey_key" ON "RolePermission"("role", "moduleKey")
    `);
    rbacReadyDbs.add(dbKey);
  } catch (err: any) {
    console.warn('Notice ensuring RolePermission table:', err?.message);
  }
};

export const getRbacMatrix = async (): Promise<RbacMatrixMap> => {
  const dbKey = getCurrentDbKey();
  const cached = cachedMatrixByDb.get(dbKey);
  if (cached) return cached;
  await ensureRbacTableExists();

  const matrix = cloneDefaults();
  try {
    const rows = await prisma.$queryRaw<{ role: string; moduleKey: string; accessLevel: string }[]>`
      SELECT "role", "moduleKey", "accessLevel" FROM "RolePermission"
    `;
    for (const r of rows) {
      const mod = r.moduleKey as RbacModuleKey;
      const role = r.role as RbacRole;
      const lvl = r.accessLevel as AccessLevel;
      if (matrix[mod] && EDITABLE_ROLES.includes(role) && VALID_LEVELS.includes(lvl)) {
        matrix[mod][role] = lvl;
      }
    }
  } catch (err: any) {
    console.warn('Failed reading RolePermission overrides, using defaults:', err?.message);
  }

  cachedMatrixByDb.set(dbKey, matrix);
  return matrix;
};

export const saveRbacMatrix = async (incoming: Partial<RbacMatrixMap>): Promise<RbacMatrixMap> => {
  const dbKey = getCurrentDbKey();
  await ensureRbacTableExists();
  const base = await getRbacMatrix();

  for (const modDef of RBAC_MODULES) {
    const modKey = modDef.key;
    const incomingMod = incoming?.[modKey];
    if (!incomingMod) continue;

    for (const role of EDITABLE_ROLES) {
      const level = incomingMod[role];
      if (!level || !VALID_LEVELS.includes(level)) continue;

      base[modKey][role] = level;
      const rowId = `${role}__${modKey}`;
      await prisma.$executeRaw`
        INSERT INTO "RolePermission" ("id", "role", "moduleKey", "accessLevel", "updatedAt")
        VALUES (${rowId}, ${role}, ${modKey}, ${level}, CURRENT_TIMESTAMP)
        ON CONFLICT ("role", "moduleKey") DO UPDATE SET
          "accessLevel" = EXCLUDED."accessLevel",
          "updatedAt" = CURRENT_TIMESTAMP
      `;
    }
  }

  // Ensure SUPER_ADMIN is always Full across every module
  for (const modDef of RBAC_MODULES) {
    base[modDef.key].SUPER_ADMIN = 'Full';
  }

  cachedMatrixByDb.set(dbKey, base);
  return base;
};

export const resetRbacMatrix = async (): Promise<RbacMatrixMap> => {
  const dbKey = getCurrentDbKey();
  await ensureRbacTableExists();
  try {
    await prisma.$executeRawUnsafe(`DELETE FROM "RolePermission"`);
  } catch {}
  const fresh = cloneDefaults();
  cachedMatrixByDb.set(dbKey, fresh);
  return fresh;
};

export const invalidateRbacMatrixCache = (dbKey?: string): void => {
  if (dbKey) {
    cachedMatrixByDb.delete(dbKey);
    return;
  }
  cachedMatrixByDb.clear();
};

export const ALL_RBAC_MODULE_KEYS: RbacModuleKey[] = RBAC_MODULES.map((m) => m.key);

/**
 * Applies the SaaS onboarding entitlements of a school to its isolated tenant database.
 * Modules the school did not purchase get every managed role forced to `None`, which hides
 * them in the tenant sidebar and blocks their APIs. Purchased modules have their entitlement
 * lock released so the school administrator can configure roles normally.
 * Pass `enabled = null` to leave the tenant unrestricted (all modules entitled).
 */
export const applyTenantEntitlements = async (
  dbName: string | null,
  enabled: RbacModuleKey[] | null,
  schoolId?: string | null
): Promise<void> => {
  if (!enabled) return;

  const enabledSet = new Set(enabled);
  // The tenant admin control panel must always stay reachable, otherwise a school could lock itself out
  enabledSet.add('settings');

  await runWithTenantDb(
    dbName,
    async () => {
      await ensureRbacTableExists();
      for (const modKey of ALL_RBAC_MODULE_KEYS) {
        if (enabledSet.has(modKey)) {
          await prisma
            .$executeRaw`DELETE FROM "RolePermission" WHERE "moduleKey" = ${modKey} AND "accessLevel" = 'None'`
            .catch(() => {});
          continue;
        }
        for (const role of EDITABLE_ROLES) {
          const rowId = `${role}__${modKey}`;
          await prisma.$executeRaw`
            INSERT INTO "RolePermission" ("id", "role", "moduleKey", "accessLevel", "updatedAt")
            VALUES (${rowId}, ${role}, ${modKey}, 'None', CURRENT_TIMESTAMP)
            ON CONFLICT ("role", "moduleKey") DO UPDATE SET
              "accessLevel" = 'None',
              "updatedAt" = CURRENT_TIMESTAMP
          `.catch(() => {});
        }
      }
    },
    schoolId
  );

  invalidateRbacMatrixCache(dbName || 'MASTER');
};

const syncedTenantEntitlements = new Set<string>();

/**
 * Idempotently mirrors a school's onboarding entitlements into its tenant database so that
 * pre-existing tenants (created before entitlements existed) are also enforced on the API layer.
 * Memoised per process — repeated logins do not re-run the writes.
 */
export const syncTenantEntitlements = async (
  schoolId: string | null | undefined,
  dbName: string | null | undefined,
  enabled: RbacModuleKey[] | null
): Promise<void> => {
  if (!enabled || !dbName) return;
  const signature = `${schoolId || dbName}:${[...enabled].sort().join(',')}`;
  if (syncedTenantEntitlements.has(signature)) return;
  syncedTenantEntitlements.add(signature);
  try {
    await applyTenantEntitlements(dbName, enabled, schoolId);
  } catch (err: any) {
    syncedTenantEntitlements.delete(signature);
    console.warn('Tenant entitlement sync notice:', err?.message);
  }
};

export const resolveModuleFromBaseUrl = (baseUrl: string): RbacModuleKey | null => {
  const path = (baseUrl || '').toLowerCase();
  if (path.startsWith('/api/students') || path.startsWith('/api/admissions') || path.startsWith('/api/classes') || path.startsWith('/api/subjects') || path.startsWith('/api/address-collection') || path.startsWith('/api/promotion')) {
    return 'students';
  }
  if (path.startsWith('/api/fees')) return 'finance';
  if (path.startsWith('/api/exams') || path.startsWith('/api/exam-halls') || path.startsWith('/api/marks') || path.startsWith('/api/slip-tests') || path.startsWith('/api/timetable') || path.startsWith('/api/answer-keys') || path.startsWith('/api/online-exams') || path.startsWith('/api/competitive-exams') || path.startsWith('/api/reports')) {
    return 'exams';
  }
  if (path.startsWith('/api/question-papers') || path.startsWith('/api/generated-papers') || path.startsWith('/api/master-questions') || path.startsWith('/api/latex')) {
    return 'questionBank';
  }
  if (path.startsWith('/api/attendance') || path.startsWith('/api/teacher-attendance') || path.startsWith('/api/homework')) {
    return 'attendance';
  }
  if (path.startsWith('/api/salary') || path.startsWith('/api/leave')) return 'hrSalary';
  if (path.startsWith('/api/transport')) return 'transport';
  if (path.startsWith('/api/hostel')) return 'hostel';
  if (path.startsWith('/api/gate-pass') || path.startsWith('/api/visitors') || path.startsWith('/api/incidents')) return 'gatePass';
  if (path.startsWith('/api/front-office')) return 'frontOffice';
  if (path.startsWith('/api/website') || path.startsWith('/api/settings') || path.startsWith('/api/users')) return 'settings';
  return null;
};
