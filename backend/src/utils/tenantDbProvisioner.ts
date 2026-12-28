import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import {
  buildTenantDatabaseUrl,
  disconnectTenantPrismaClient,
  getMasterDatabaseName,
  isValidTenantDbName,
  masterPrisma,
  prisma,
  runWithTenantDb,
} from './prisma';
import { ensureMasterQuestionSchema } from '../controllers/masterQuestions.controller';
import { ensureTalentTestTables } from '../controllers/talentTest.controller';
import { ensureAcademicQuestionBankTables } from './ensureAcademicQuestionBankTables';
import { ensureHostelTables } from './ensureHostelTables';
import { ensureHRTables } from './ensureHRTables';
import { ensureRbacTableExists } from './rbac';
import { ensureExamHallTables } from './ensureExamHallTables';

const execFileAsync = promisify(execFile);

export interface ProvisionTenantParams {
  schoolId: string;
  schoolCode: string;
  schoolName: string;
  tagline?: string;
  boardType?: string;
  city?: string;
  state?: string;
  contactPhone?: string;
  contactEmail?: string;
  logoUrl?: string;
  dbName?: string | null;
}

export function buildSanitizedDbName(schoolCode: string): string {
  const slug =
    String(schoolCode || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 36) || 'school';
  return `jy_tenant_${slug}`;
}

async function resolveUniqueTenantDbName(schoolCode: string, preferred?: string | null): Promise<string> {
  const masterDb = getMasterDatabaseName();
  const base =
    preferred && isValidTenantDbName(preferred) && preferred.startsWith('jy_tenant_') && preferred !== masterDb
      ? preferred
      : buildSanitizedDbName(schoolCode);

  let candidate = base;
  let counter = 2;
  while (true) {
    const inUseRows = (await masterPrisma.$queryRawUnsafe(
      `SELECT "id" FROM "SaasSchool" WHERE "dbName" = $1 LIMIT 1`,
      candidate
    )) as any[];
    const dbExistsRows = (await masterPrisma.$queryRawUnsafe(
      `SELECT 1 FROM pg_database WHERE datname = $1 LIMIT 1`,
      candidate
    )) as any[];

    if (inUseRows.length === 0 && dbExistsRows.length === 0 && candidate !== masterDb) {
      return candidate;
    }
    candidate = `${base.slice(0, 42)}_${counter}`;
    counter++;
  }
}

async function pushCoreSchemaToTenantDb(dbName: string): Promise<void> {
  const masterDb = getMasterDatabaseName();
  if (!dbName.startsWith('jy_tenant_') || dbName === masterDb || !isValidTenantDbName(dbName)) {
    throw new Error(`Refusing to push schema to non-tenant database "${dbName}"`);
  }

  const tenantUrl = buildTenantDatabaseUrl(dbName);
  const backendRoot = path.resolve(__dirname, '../..');

  let prismaCliJs: string | null = null;
  try {
    prismaCliJs = require.resolve('prisma/build/index.js');
  } catch {
    const fallback = path.join(backendRoot, 'node_modules', 'prisma', 'build', 'index.js');
    if (fs.existsSync(fallback)) prismaCliJs = fallback;
  }

  const localPrismaBin = path.join(
    backendRoot,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'prisma.cmd' : 'prisma'
  );

  const env = {
    ...process.env,
    DATABASE_URL: tenantUrl,
    DIRECT_URL: tenantUrl,
  };

  if (prismaCliJs) {
    await execFileAsync(
      process.execPath,
      [prismaCliJs, 'db', 'push', '--skip-generate', '--accept-data-loss'],
      { cwd: backendRoot, env, timeout: 90000 }
    );
  } else if (fs.existsSync(localPrismaBin)) {
    await execFileAsync(
      localPrismaBin,
      ['db', 'push', '--skip-generate', '--accept-data-loss'],
      { cwd: backendRoot, env, timeout: 90000, shell: process.platform === 'win32' }
    );
  } else {
    const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    await execFileAsync(
      npxBin,
      ['prisma', 'db', 'push', '--skip-generate', '--accept-data-loss'],
      { cwd: backendRoot, env, timeout: 90000, shell: process.platform === 'win32' }
    );
  }
}

export async function ensureTenantRuntimeSchema(dbName: string): Promise<void> {
  await runWithTenantDb(dbName, async () => {
    const extraDdls = [
      `ALTER TABLE "Student" ADD COLUMN IF NOT EXISTS "childId" TEXT`,
      `ALTER TABLE "Student" ADD COLUMN IF NOT EXISTS "apaarId" TEXT`,
      `CREATE INDEX IF NOT EXISTS "Student_childId_idx" ON "Student"("childId")`,
      `CREATE INDEX IF NOT EXISTS "Student_apaarId_idx" ON "Student"("apaarId")`,
      `ALTER TABLE "Teacher" ADD COLUMN IF NOT EXISTS "designation" TEXT`,
      `ALTER TABLE "Teacher" ADD COLUMN IF NOT EXISTS "gender" TEXT`,
      `ALTER TABLE "Teacher" ADD COLUMN IF NOT EXISTS "dob" TIMESTAMP(3)`,
      `ALTER TABLE "Teacher" ADD COLUMN IF NOT EXISTS "aadhaarNo" TEXT`,
      `ALTER TABLE "Teacher" ADD COLUMN IF NOT EXISTS "address" TEXT`,
    ];
    for (const stmt of extraDdls) {
      await prisma.$executeRawUnsafe(stmt).catch((err) => {
        console.warn(`[Tenant ${dbName}] Extra DDL notice:`, err?.message);
      });
    }

    await ensureMasterQuestionSchema().catch((err) =>
      console.warn(`[Tenant ${dbName}] MasterQuestion notice:`, err?.message)
    );
    await ensureTalentTestTables().catch((err) =>
      console.warn(`[Tenant ${dbName}] TalentTest notice:`, err?.message)
    );
    await ensureAcademicQuestionBankTables().catch((err) =>
      console.warn(`[Tenant ${dbName}] AcademicQBank notice:`, err?.message)
    );
    await ensureHostelTables().catch((err) =>
      console.warn(`[Tenant ${dbName}] Hostel notice:`, err?.message)
    );
    await ensureHRTables().catch((err) =>
      console.warn(`[Tenant ${dbName}] HR notice:`, err?.message)
    );
    await ensureRbacTableExists().catch((err) =>
      console.warn(`[Tenant ${dbName}] RBAC notice:`, err?.message)
    );
    await ensureExamHallTables().catch((err) =>
      console.warn(`[Tenant ${dbName}] ExamHall notice:`, err?.message)
    );
  });
}

export async function provisionTenantDatabase(params: ProvisionTenantParams): Promise<string> {
  const dbName = await resolveUniqueTenantDbName(params.schoolCode, params.dbName);
  const masterDb = getMasterDatabaseName();
  if (!dbName.startsWith('jy_tenant_') || dbName === masterDb) {
    throw new Error(`Invalid tenant db name "${dbName}"`);
  }

  console.log(`🗄️ [TenantDB] Provisioning isolated PostgreSQL DB "${dbName}" for ${params.schoolName} (${params.schoolCode})...`);

  const existsRows = (await masterPrisma.$queryRawUnsafe(
    `SELECT 1 FROM pg_database WHERE datname = $1 LIMIT 1`,
    dbName
  )) as any[];
  if (existsRows.length === 0) {
    await masterPrisma.$executeRawUnsafe(`CREATE DATABASE "${dbName}"`);
  }

  try {
    await pushCoreSchemaToTenantDb(dbName);
    await ensureTenantRuntimeSchema(dbName);

    // Seed isolated SchoolSettings row so PDFs, report cards, and portal match the client school
    await runWithTenantDb(dbName, async () => {
      const existingSettings = await prisma.schoolSettings.findFirst();
      if (!existingSettings) {
        const address = [params.city, params.state].filter(Boolean).join(', ') || null;
        const subtitle =
          (params.tagline || '').trim() ||
          (params.boardType ? `${params.boardType} • School ERP Portal` : 'School ERP & Academic Portal');
        await prisma.schoolSettings.create({
          data: {
            schoolName: params.schoolName,
            address,
            phone: (params.contactPhone || '').trim() || null,
            email: (params.contactEmail || '').trim() || null,
            logoUrl: (params.logoUrl || '').trim() || null,
            website: JSON.stringify({ schoolSubtitle: subtitle }),
            currentYear: '2026-2027',
          },
        });
      }
    }, params.schoolId);

    console.log(`✅ [TenantDB] "${dbName}" provisioned and schema-synced cleanly.`);
    return dbName;
  } catch (err) {
    console.error(`❌ [TenantDB] Failed provisioning "${dbName}", rolling back empty DB:`, err);
    await dropTenantDatabase(dbName).catch(() => {});
    throw err;
  }
}

export async function dropTenantDatabase(dbName?: string | null): Promise<void> {
  if (!dbName) return;
  const masterDb = getMasterDatabaseName();
  if (!dbName.startsWith('jy_tenant_') || dbName === masterDb || !isValidTenantDbName(dbName)) {
    console.warn(`⚠️ [TenantDB] Refusing to drop protected database "${dbName}"`);
    return;
  }

  await disconnectTenantPrismaClient(dbName);
  await masterPrisma
    .$executeRawUnsafe(
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`,
      dbName
    )
    .catch(() => {});
  await masterPrisma.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  console.log(`🗑️ [TenantDB] Dropped isolated database "${dbName}".`);
}

/**
 * Ensures a single non-primary tenant school has an isolated PostgreSQL DB.
 * Used both on boot and on-demand during login so a non-primary tenant NEVER falls back to Master DB.
 */
export async function ensureNonPrimaryTenantDb(s: any): Promise<string> {
  if (!s || s.isPrimary) {
    throw new Error('ensureNonPrimaryTenantDb called for primary school');
  }
  if (s.dbName && isValidTenantDbName(s.dbName)) {
    return s.dbName;
  }

  const dbName = await provisionTenantDatabase({
    schoolId: s.id,
    schoolCode: s.schoolCode,
    schoolName: s.schoolName,
    tagline: s.tagline,
    boardType: s.boardType,
    city: s.city,
    state: s.state,
    contactPhone: s.contactPhone,
    contactEmail: s.contactEmail,
    logoUrl: s.logoUrl,
  });

  // Migrate existing linked admin user(s) from Master DB into this isolated Tenant DB
  const masterUsers = (await masterPrisma.$queryRawUnsafe(
    `SELECT * FROM "User" WHERE "schoolId" = $1 OR id = $2`,
    s.id,
    s.adminUserId || ''
  )) as any[];

  for (const mu of masterUsers) {
    await runWithTenantDb(
      dbName,
      async () => {
        const already = await prisma.user.findUnique({ where: { email: mu.email } });
        if (!already) {
          await prisma.user.create({
            data: {
              id: mu.id,
              name: mu.name,
              email: mu.email,
              password: mu.password,
              plainPassword: mu.plainPassword || null,
              role: mu.role,
              phone: mu.phone || null,
              photoUrl: mu.photoUrl || null,
              isActive: Boolean(mu.isActive),
            },
          });
        }
      },
      s.id
    );
  }

  await masterPrisma.$executeRawUnsafe(
    `UPDATE "SaasSchool" SET "dbName" = $1, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $2`,
    dbName,
    s.id
  );

  // Remove non-primary tenant user rows from Master DB once safely copied
  if (masterUsers.length > 0 && !s.isPrimary && s.id !== 'school-primary-svjy' && s.schoolCode !== 'SVJY') {
    await masterPrisma.$executeRawUnsafe(`DELETE FROM "User" WHERE "schoolId" = $1`, s.id);
  }

  s.dbName = dbName;
  console.log(`🚀 [TenantDB] Provisioned & migrated tenant ${s.schoolName} (${s.schoolCode}) -> ${dbName}`);
  return dbName;
}

/**
 * Boot-time migration helper:
 * 1) Any non-primary SaasSchool created before Phase 4 (missing `dbName`) automatically gets
 *    its own isolated Postgres DB + migrated initial Admin user (and cleaned from Master DB User table).
 * 2) Any existing isolated tenant DB gets runtime module DDLs synced idempotently.
 */
export async function syncExistingNonPrimaryTenants(): Promise<void> {
  try {
    const schools = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasSchool" WHERE "isPrimary" = false ORDER BY "createdAt" ASC`
    )) as any[];

    for (const s of schools) {
      try {
        if (!s.dbName) {
          await ensureNonPrimaryTenantDb(s);
        } else {
          await ensureTenantRuntimeSchema(s.dbName);
        }
      } catch (innerErr: any) {
        console.warn(`⚠️ [TenantDB] Sync notice for ${s.schoolCode}:`, innerErr?.message || innerErr);
      }
    }
  } catch (err: any) {
    console.warn('⚠️ [TenantDB] syncExistingNonPrimaryTenants notice:', err?.message || err);
  }
}
