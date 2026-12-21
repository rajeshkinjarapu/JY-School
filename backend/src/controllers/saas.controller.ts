import { Request, Response } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { masterPrisma, prisma, runWithTenantDb } from '../utils/prisma';
import { AuthRequest } from '../middlewares/auth';
import { ensureSaasTables, computeTenantLifecycle } from '../utils/ensureSaasTables';
import {
  provisionTenantDatabase,
  dropTenantDatabase,
  ensureNonPrimaryTenantDb,
  ensureTenantRuntimeSchema,
} from '../utils/tenantDbProvisioner';
import { invalidateTenantRoutingCache } from '../middlewares/tenantContext';
import { seedDemoDataIntoTenant, ensureExtraDemoRoleAccounts } from '../utils/demoTenantSeed';
import { ALL_RBAC_MODULE_KEYS, applyTenantEntitlements, RbacModuleKey } from '../utils/rbac';
import { getAppFeatureCatalog, applyTenantAppLayout } from '../routes/appPermissions.routes';

/** Roles whose mobile app layout the SaaS owner can control. */
const APP_LAYOUT_ROLES = [
  'TEACHER',
  'STUDENT',
  'ADMIN',
  'ACCOUNTANT',
  'TRANSPORT_MANAGER',
  'SECURITY',
  'FRONT_OFFICE',
] as const;

/** Where a mobile app feature can be placed. */
const APP_PLACEMENTS = ['DASHBOARD', 'BOTTOM_NAV', 'MORE', 'HIDDEN'] as const;

type AppPlacementMap = Record<string, Record<string, { placement: string; order: number }>>;

function parseFeatures(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Reads the ERP module entitlements stored for a school. Returns `null` when the school
 * has no restriction recorded, meaning every module is entitled.
 */
function parseEnabledModules(raw: unknown): RbacModuleKey[] | null {
  if (raw === undefined || raw === null || raw === '') return null;
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      list = Array.isArray(parsed) ? parsed : [];
    } catch {
      list = [];
    }
  }
  const wanted = list.map(String);
  return ALL_RBAC_MODULE_KEYS.filter((key) => wanted.includes(key));
}

/**
 * Reads the sidebar route paths the SaaS owner explicitly hid for a school.
 * Returns `null` when nothing has been hidden (i.e. every sidebar option is visible).
 */
function parseHiddenSidebarItems(raw: unknown): string[] | null {
  if (raw === undefined || raw === null || raw === '') return null;
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      list = Array.isArray(parsed) ? parsed : [];
    } catch {
      list = [];
    }
  }
  const paths = list.map((v) => String(v).trim()).filter((p) => p.startsWith('/'));
  return paths.length > 0 ? Array.from(new Set(paths)) : null;
}

/**
 * Reads the per-role mobile app layout (placement + order per feature) stored for a school.
 * Returns `null` when nothing has been configured, meaning the app falls back to its defaults.
 */
function parseAppLayout(raw: unknown): AppPlacementMap | null {
  if (raw === undefined || raw === null || raw === '') return null;
  let obj: any = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;

  const out: AppPlacementMap = {};
  for (const role of APP_LAYOUT_ROLES) {
    const roleMap = obj[role];
    if (!roleMap || typeof roleMap !== 'object') continue;
    const clean: Record<string, { placement: string; order: number }> = {};
    for (const [key, val] of Object.entries(roleMap)) {
      if (!val || typeof val !== 'object') continue;
      const placement = String((val as any).placement || '').toUpperCase();
      if (!APP_PLACEMENTS.includes(placement as any)) continue;
      const order = Number((val as any).order ?? 999);
      clean[key] = { placement, order: Number.isFinite(order) ? order : 999 };
    }
    if (Object.keys(clean).length > 0) out[role] = clean;
  }
  return Object.keys(out).length > 0 ? out : null;
}

function getActorName(req: AuthRequest): string {
  return req.user?.email || req.user?.role || 'SaaS Owner';
}

export async function getSaasOverview(req: AuthRequest, res: Response) {
  try {
    await ensureSaasTables();

    // Keep live student count synced on the flagship primary school
    const livePrimaryStudents = await masterPrisma.student.count().catch(() => 0);
    await masterPrisma.$executeRawUnsafe(
      `UPDATE "SaasSchool" SET "currentStudents" = $1, "updatedAt" = CURRENT_TIMESTAMP WHERE "isPrimary" = true`,
      livePrimaryStudents
    );

    const rawPlans = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasPlan" ORDER BY "monthlyPrice" ASC`
    )) as any[];

    const plans = rawPlans.map((p) => ({
      ...p,
      monthlyPrice: Number(p.monthlyPrice || 0),
      annualPrice: Number(p.annualPrice || 0),
      maxStudents: Number(p.maxStudents || 0),
      maxStaff: Number(p.maxStaff || 0),
      features: parseFeatures(p.featuresJson),
    }));

    const rawSchools = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasSchool" ORDER BY "isPrimary" DESC, "createdAt" DESC`
    )) as any[];

    // Sync live student counts from each isolated tenant DB in parallel
    await Promise.all(
      rawSchools
        .filter((s) => !s.isPrimary && s.dbName)
        .map(async (s) => {
          try {
            const count = await runWithTenantDb(s.dbName, () => prisma.student.count(), s.id);
            if (Number(count) !== Number(s.currentStudents || 0)) {
              s.currentStudents = count;
              await masterPrisma
                .$executeRawUnsafe(
                  `UPDATE "SaasSchool" SET "currentStudents" = $1, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $2`,
                  count,
                  s.id
                )
                .catch(() => {});
            }
          } catch {
            // Keep stored count if tenant DB is temporarily unreachable
          }
        })
    );

    const schools = rawSchools.map((s) => {
      const lifecycle = computeTenantLifecycle(s);
      return {
        ...s,
        maxStudents: Number(s.maxStudents || 0),
        currentStudents: Number(s.currentStudents || 0),
        monthlyFee: Number(s.monthlyFee || 0),
        enabledModules: parseEnabledModules(s.entitlementsJson),
        hiddenSidebarItems: parseHiddenSidebarItems(s.hiddenSidebarJson),
        appLayout: parseAppLayout(s.appLayoutJson),
        ...lifecycle,
      };
    });

    const rawInvoices = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasInvoice" ORDER BY "createdAt" DESC LIMIT 100`
    )) as any[];

    const invoices = rawInvoices.map((inv) => ({
      ...inv,
      amount: Number(inv.amount || 0),
    }));

    const activityLogs = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasActivityLog" ORDER BY "createdAt" DESC LIMIT 60`
    )) as any[];

    const activeSchools = schools.filter((s) => s.status === 'ACTIVE');
    const trialSchools = schools.filter((s) => s.status === 'TRIAL');
    const suspendedSchools = schools.filter((s) => s.status === 'SUSPENDED');
    const expiredSchools = schools.filter((s) => !s.isPrimary && s.isExpired);
    const expiringSoonSchools = schools.filter((s) => !s.isPrimary && (s.isExpiringSoon || s.isExpired));

    const mrr = activeSchools
      .filter((s) => !s.isExpired)
      .reduce((sum, s) => {
        const fee = Number(s.monthlyFee || 0);
        return sum + fee;
      }, 0);

    const totalPaidRevenue = invoices
      .filter((i) => i.status === 'PAID')
      .reduce((sum, i) => sum + Number(i.amount || 0), 0);

    const totalAllocatedSeats = schools.reduce((sum, s) => sum + Number(s.maxStudents || 0), 0);
    const totalActiveStudents = schools.reduce((sum, s) => sum + Number(s.currentStudents || 0), 0);

    return res.json({
      stats: {
        totalSchools: schools.length,
        activeSchools: activeSchools.length,
        trialSchools: trialSchools.length,
        suspendedSchools: suspendedSchools.length,
        expiredSchools: expiredSchools.length,
        expiringSoonCount: expiringSoonSchools.length,
        mrr,
        arr: mrr * 12,
        totalPaidRevenue,
        totalAllocatedSeats,
        totalActiveStudents,
      },
      plans,
      schools,
      invoices,
      activityLogs,
    });
  } catch (error: any) {
    console.error('SaaS overview error:', error);
    return res.status(500).json({ message: error?.message || 'Failed to load SaaS overview' });
  }
}

export async function createSchool(req: AuthRequest, res: Response) {
  let provisionedDbName: string | null = null;
  try {
    await ensureSaasTables();

    const {
      schoolCode: rawCode,
      schoolName,
      tagline = '',
      boardType = 'CBSE / State',
      city = '',
      state = '',
      contactName = '',
      contactPhone = '',
      contactEmail = '',
      customDomain = '',
      logoUrl = '',
      planCode = 'PRO',
      status = 'TRIAL',
      billingCycle = 'MONTHLY',
      trialDays = 14,
      maxStudents: reqMaxStudents,
      monthlyFee: reqMonthlyFee,
      createAdminAccount = true,
      adminName,
      adminEmail,
      adminPassword,
      enabledModules,
      hiddenSidebarItems,
      appLayout,
    } = req.body || {};

    const schoolCode = String(rawCode || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '');

    if (!schoolCode || schoolCode.length < 2) {
      return res.status(400).json({ message: 'Valid school code (2-16 letters/numbers) is required' });
    }
    if (!schoolName || !String(schoolName).trim()) {
      return res.status(400).json({ message: 'School name is required' });
    }

    // Onboarding entitlements: which ERP modules this school may use. Undefined = all modules.
    let schoolModules: RbacModuleKey[] | null = null;
    if (enabledModules !== undefined) {
      schoolModules = parseEnabledModules(enabledModules) || [];
      if (schoolModules.length === 0) {
        return res.status(400).json({ message: 'Select at least one ERP module to entitle this school' });
      }
    }
    const entitlementsJson = schoolModules ? JSON.stringify(schoolModules) : null;

    // Fine-grained sidebar control: route paths the SaaS owner chose to hide for this school.
    const hiddenSidebarList = parseHiddenSidebarItems(hiddenSidebarItems);
    const hiddenSidebarJson = hiddenSidebarList ? JSON.stringify(hiddenSidebarList) : null;

    // Per-role mobile app layout (what appears on the Flutter app dashboard / nav / more menu).
    const parsedAppLayout = parseAppLayout(appLayout);
    const appLayoutJson = parsedAppLayout ? JSON.stringify(parsedAppLayout) : null;

    const existing = (await masterPrisma.$queryRawUnsafe(
      `SELECT id FROM "SaasSchool" WHERE "schoolCode" = $1 LIMIT 1`,
      schoolCode
    )) as any[];
    if (existing.length > 0) {
      return res.status(400).json({ message: `School code "${schoolCode}" is already registered` });
    }

    const planRows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasPlan" WHERE "code" = $1 LIMIT 1`,
      String(planCode).toUpperCase()
    )) as any[];
    const plan = planRows[0] || {
      code: 'PRO',
      monthlyPrice: 3999,
      maxStudents: 1500,
    };

    const schoolId = `sch-${crypto.randomUUID().slice(0, 12)}`;
    const normalizedStatus = ['ACTIVE', 'TRIAL', 'SUSPENDED'].includes(String(status).toUpperCase())
      ? String(status).toUpperCase()
      : 'TRIAL';
    const normalizedCycle = billingCycle === 'ANNUAL' ? 'ANNUAL' : 'MONTHLY';

    const now = new Date();
    let trialEndsAt: Date | null = null;
    let subscriptionEndsAt: Date | null = null;

    if (normalizedStatus === 'TRIAL') {
      trialEndsAt = new Date(now);
      trialEndsAt.setDate(trialEndsAt.getDate() + Math.max(1, Number(trialDays || 14)));
    } else if (normalizedStatus === 'ACTIVE') {
      subscriptionEndsAt = new Date(now);
      if (normalizedCycle === 'ANNUAL') {
        subscriptionEndsAt.setFullYear(subscriptionEndsAt.getFullYear() + 1);
      } else {
        subscriptionEndsAt.setMonth(subscriptionEndsAt.getMonth() + 1);
      }
    }

    let finalAdminEmail = String(adminEmail || contactEmail || '').trim().toLowerCase();
    let finalPassword = String(adminPassword || '').trim();

    if (createAdminAccount) {
      if (!finalAdminEmail) {
        finalAdminEmail = `admin.${schoolCode.toLowerCase()}@rajeshcloud.in`;
      }
      if (!finalPassword) {
        finalPassword = `${schoolCode}@2026`;
      }

      const existingMasterUser = await masterPrisma.user.findUnique({ where: { email: finalAdminEmail } });
      if (existingMasterUser) {
        return res.status(400).json({
          message: `Admin email "${finalAdminEmail}" is already in use on the flagship portal. Use a unique email for this school.`,
        });
      }
    }

    // Step 1: Provision a dedicated isolated PostgreSQL database for this school
    provisionedDbName = await provisionTenantDatabase({
      schoolId,
      schoolCode,
      schoolName: String(schoolName).trim(),
      tagline: String(tagline || '').trim(),
      boardType: String(boardType || 'CBSE / State').trim(),
      city: String(city || '').trim(),
      state: String(state || '').trim(),
      contactPhone: String(contactPhone || '').trim(),
      contactEmail: String(contactEmail || finalAdminEmail || '').trim(),
      logoUrl: String(logoUrl || '').trim(),
    });

    // Step 2: Create initial Tenant ADMIN user strictly inside that school's isolated DB
    let createdAdminUserId: string | null = null;
    if (createAdminAccount) {
      const hashedPassword = await bcrypt.hash(finalPassword, 12);
      const user = await runWithTenantDb(
        provisionedDbName,
        async () =>
          prisma.user.create({
            data: {
              name: String(adminName || contactName || `${String(schoolName).trim()} Admin`).trim(),
              email: finalAdminEmail,
              password: hashedPassword,
              plainPassword: finalPassword,
              role: 'ADMIN',
              phone: contactPhone ? String(contactPhone).trim() : null,
              // Tenant lockouts are enforced via SaasSchool status without altering individual User.isActive flags
              isActive: true,
            },
          }),
        schoolId
      );
      createdAdminUserId = user.id;
    }

    // Step 3: Register tenant metadata & dbName in Master Control Plane
    await masterPrisma.$executeRawUnsafe(
      `INSERT INTO "SaasSchool" (
        "id", "schoolCode", "schoolName", "tagline", "boardType", "city", "state",
        "contactName", "contactPhone", "contactEmail", "customDomain", "logoUrl",
        "planCode", "status", "maxStudents", "currentStudents", "monthlyFee", "billingCycle",
        "trialEndsAt", "subscriptionEndsAt", "adminUserId", "adminEmail", "dbName", "isPrimary",
        "entitlementsJson", "hiddenSidebarJson", "appLayoutJson"
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12,
        $13, $14, $15, 0, $16, $17,
        $18, $19, $20, $21, $22, false,
        $23, $24, $25
      )`,
      schoolId,
      schoolCode,
      String(schoolName).trim(),
      String(tagline || '').trim(),
      String(boardType || 'CBSE / State').trim(),
      String(city || '').trim(),
      String(state || '').trim(),
      String(contactName || '').trim(),
      String(contactPhone || '').trim(),
      String(contactEmail || finalAdminEmail || '').trim(),
      String(customDomain || '').trim(),
      String(logoUrl || '').trim(),
      plan.code,
      normalizedStatus,
      Number(reqMaxStudents ?? plan.maxStudents ?? 1000),
      Number(reqMonthlyFee ?? plan.monthlyPrice ?? 3999),
      normalizedCycle,
      trialEndsAt,
      subscriptionEndsAt,
      createdAdminUserId,
      finalAdminEmail,
      provisionedDbName,
      entitlementsJson,
      hiddenSidebarJson,
      appLayoutJson
    );

    // Step 4: Enforce onboarding entitlements inside the tenant's own database
    if (schoolModules && provisionedDbName) {
      await applyTenantEntitlements(provisionedDbName, schoolModules, schoolId).catch((err) =>
        console.warn('Tenant entitlement notice:', err?.message)
      );
    }

    // Step 4b: Push the SaaS-defined mobile app layout into the tenant's app-permissions store
    if (parsedAppLayout && provisionedDbName) {
      await runWithTenantDb(
        provisionedDbName,
        async () => {
          applyTenantAppLayout(parsedAppLayout);
        },
        schoolId
      ).catch((err) => console.warn('Tenant app layout notice:', err?.message));
    }

    await masterPrisma.$executeRawUnsafe(
      `INSERT INTO "SaasActivityLog" ("id", "schoolId", "schoolName", "action", "details", "actorName")
       VALUES ($1, $2, $3, $4, $5, $6)`,
      `log-${crypto.randomUUID().slice(0, 12)}`,
      schoolId,
      String(schoolName).trim(),
      'SCHOOL_ONBOARDED',
      `Onboarded [${schoolCode}] on ${plan.code} plan (${normalizedStatus}) with isolated DB ${provisionedDbName} • Modules: ${
        schoolModules ? `${schoolModules.length}/${ALL_RBAC_MODULE_KEYS.length}` : 'all'
      }`,
      getActorName(req)
    );

    invalidateTenantRoutingCache();

    const createdRows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasSchool" WHERE id = $1 LIMIT 1`,
      schoolId
    )) as any[];

    return res.status(201).json({
      message: 'School tenant & isolated database onboarded successfully',
      school: createdRows[0],
      adminCredentials: createAdminAccount
        ? {
            email: finalAdminEmail,
            password: finalPassword,
            schoolCode,
          }
        : null,
    });
  } catch (error: any) {
    if (provisionedDbName) {
      await dropTenantDatabase(provisionedDbName).catch(() => {});
    }
    console.error('Create SaaS school error:', error);
    return res.status(500).json({ message: error?.message || 'Failed to onboard school' });
  }
}

export async function updateSchool(req: AuthRequest, res: Response) {
  try {
    await ensureSaasTables();
    const { id } = req.params;

    const existingRows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasSchool" WHERE id = $1 LIMIT 1`,
      id
    )) as any[];
    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'School tenant not found' });
    }
    const existing = existingRows[0];

    const {
      schoolName = existing.schoolName,
      tagline = existing.tagline,
      boardType = existing.boardType,
      city = existing.city,
      state = existing.state,
      contactName = existing.contactName,
      contactPhone = existing.contactPhone,
      contactEmail = existing.contactEmail,
      customDomain = existing.customDomain,
      logoUrl = existing.logoUrl,
      planCode = existing.planCode,
      billingCycle = existing.billingCycle,
      maxStudents,
      monthlyFee,
      subscriptionEndsAt,
      enabledModules,
      hiddenSidebarItems,
      appLayout,
    } = req.body || {};

    let nextModules: RbacModuleKey[] | null = null;
    if (enabledModules !== undefined) {
      nextModules = parseEnabledModules(enabledModules) || [];
      if (nextModules.length === 0) {
        return res.status(400).json({ message: 'Select at least one ERP module to entitle this school' });
      }
    }

    const nextHiddenJson =
      hiddenSidebarItems !== undefined
        ? (() => {
            const list = parseHiddenSidebarItems(hiddenSidebarItems);
            return list ? JSON.stringify(list) : null;
          })()
        : existing.hiddenSidebarJson ?? null;

    const parsedAppLayout = appLayout !== undefined ? parseAppLayout(appLayout) : null;
    const nextAppLayoutJson =
      appLayout !== undefined
        ? parsedAppLayout
          ? JSON.stringify(parsedAppLayout)
          : null
        : existing.appLayoutJson ?? null;

    let nextMaxStudents = maxStudents !== undefined ? Math.max(1, Number(maxStudents)) : Number(existing.maxStudents);
    let nextMonthlyFee = monthlyFee !== undefined ? Math.max(0, Number(monthlyFee)) : Number(existing.monthlyFee);

    if (planCode && planCode !== existing.planCode) {
      const planRows = (await masterPrisma.$queryRawUnsafe(
        `SELECT * FROM "SaasPlan" WHERE "code" = $1 LIMIT 1`,
        String(planCode).toUpperCase()
      )) as any[];
      if (planRows[0]) {
        if (maxStudents === undefined) nextMaxStudents = Number(planRows[0].maxStudents);
        if (monthlyFee === undefined) nextMonthlyFee = Number(planRows[0].monthlyPrice);
      }
    }

    const parsedSubEnd = subscriptionEndsAt ? new Date(subscriptionEndsAt) : null;
    const nextSubEnd =
      parsedSubEnd && !Number.isNaN(parsedSubEnd.getTime()) ? parsedSubEnd : existing.subscriptionEndsAt;

    const cleanLogoUrl = String(logoUrl || '').trim();

    await masterPrisma.$executeRawUnsafe(
      `UPDATE "SaasSchool" SET
        "schoolName" = $1,
        "tagline" = $2,
        "boardType" = $3,
        "city" = $4,
        "state" = $5,
        "contactName" = $6,
        "contactPhone" = $7,
        "contactEmail" = $8,
        "customDomain" = $9,
        "logoUrl" = $10,
        "planCode" = $11,
        "billingCycle" = $12,
        "maxStudents" = $13,
        "monthlyFee" = $14,
        "subscriptionEndsAt" = $15,
        "entitlementsJson" = $17,
        "hiddenSidebarJson" = $18,
        "appLayoutJson" = $19,
        "updatedAt" = CURRENT_TIMESTAMP
      WHERE id = $16`,
      String(schoolName).trim(),
      String(tagline || '').trim(),
      String(boardType || 'CBSE / State').trim(),
      String(city || '').trim(),
      String(state || '').trim(),
      String(contactName || '').trim(),
      String(contactPhone || '').trim(),
      String(contactEmail || '').trim(),
      String(customDomain || '').trim(),
      cleanLogoUrl,
      String(planCode).toUpperCase(),
      billingCycle === 'ANNUAL' ? 'ANNUAL' : 'MONTHLY',
      nextMaxStudents,
      nextMonthlyFee,
      nextSubEnd,
      id,
      nextModules ? JSON.stringify(nextModules) : existing.entitlementsJson ?? null,
      nextHiddenJson,
      nextAppLayoutJson
    );

    // Re-apply entitlements inside the tenant database when the SaaS owner changes modules
    if (nextModules && !existing.isPrimary) {
      const tenantDb = existing.dbName || (await ensureNonPrimaryTenantDb(existing).catch(() => null));
      if (tenantDb) {
        await applyTenantEntitlements(tenantDb, nextModules, id).catch((err) =>
          console.warn('Tenant entitlement notice:', err?.message)
        );
      }
    }

    // Push the SaaS-defined mobile app layout into the tenant's app-permissions store so the
    // Flutter app immediately reflects what the platform owner hid / placed.
    if (appLayout !== undefined && parsedAppLayout) {
      const layoutDb = existing.isPrimary ? null : existing.dbName || (await ensureNonPrimaryTenantDb(existing).catch(() => null));
      if (existing.isPrimary || layoutDb) {
        await runWithTenantDb(
          layoutDb,
          async () => {
            applyTenantAppLayout(parsedAppLayout);
          },
          existing.id
        ).catch((err) => console.warn('Tenant app layout notice:', err?.message));
      }
    }

    const targetSyncDb = existing.isPrimary ? null : existing.dbName || null;
    if (existing.isPrimary || targetSyncDb) {
      await runWithTenantDb(
        targetSyncDb,
        async () => {
          const settings = await prisma.schoolSettings.findFirst();
          if (settings) {
            await prisma.schoolSettings.update({
              where: { id: settings.id },
              data: {
                schoolName: String(schoolName).trim(),
                address: [city, state].filter(Boolean).join(', ') || settings.address,
                phone: String(contactPhone || '').trim() || settings.phone,
                email: String(contactEmail || '').trim() || settings.email,
                ...(logoUrl !== undefined ? { logoUrl: cleanLogoUrl || null } : {}),
              },
            });
          }
        },
        existing.id
      ).catch(() => {});
    }

    await masterPrisma.$executeRawUnsafe(
      `INSERT INTO "SaasActivityLog" ("id", "schoolId", "schoolName", "action", "details", "actorName")
       VALUES ($1, $2, $3, $4, $5, $6)`,
      `log-${crypto.randomUUID().slice(0, 12)}`,
      id,
      String(schoolName).trim(),
      'SCHOOL_UPDATED',
      `Updated profile/plan (${String(planCode).toUpperCase()}, ₹${nextMonthlyFee}/mo)`,
      getActorName(req)
    );

    invalidateTenantRoutingCache();

    return res.json({ message: 'School tenant updated successfully' });
  } catch (error: any) {
    console.error('Update SaaS school error:', error);
    return res.status(500).json({ message: error?.message || 'Failed to update school' });
  }
}

export async function updateSchoolStatus(req: AuthRequest, res: Response) {
  try {
    await ensureSaasTables();
    const { id } = req.params;
    const status = String(req.body?.status || '').toUpperCase();

    if (!['ACTIVE', 'TRIAL', 'SUSPENDED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Must be ACTIVE, TRIAL, or SUSPENDED.' });
    }

    const rows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasSchool" WHERE id = $1 LIMIT 1`,
      id
    )) as any[];
    if (rows.length === 0) {
      return res.status(404).json({ message: 'School tenant not found' });
    }
    const school = rows[0];

    if (school.isPrimary && status === 'SUSPENDED') {
      return res.status(400).json({ message: 'Primary flagship institution cannot be suspended.' });
    }

    let nextTrialEnd = school.trialEndsAt;
    let nextSubEnd = school.subscriptionEndsAt;

    if (status === 'TRIAL' && !nextTrialEnd) {
      const d = new Date();
      d.setDate(d.getDate() + 14);
      nextTrialEnd = d;
    } else if (status === 'ACTIVE' && (!nextSubEnd || new Date(nextSubEnd) < new Date())) {
      const d = new Date();
      if (school.billingCycle === 'ANNUAL') d.setFullYear(d.getFullYear() + 1);
      else d.setMonth(d.getMonth() + 1);
      nextSubEnd = d;
    }

    await masterPrisma.$executeRawUnsafe(
      `UPDATE "SaasSchool" SET "status" = $1, "trialEndsAt" = $2, "subscriptionEndsAt" = $3, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $4`,
      status,
      nextTrialEnd,
      nextSubEnd,
      id
    );

    // Ensure primary tenant admin account can sign in upon activation without mass-reactivating deactivated staff/students
    if (!school.isPrimary && status !== 'SUSPENDED' && school.adminUserId) {
      if (school.dbName) {
        await runWithTenantDb(
          school.dbName,
          async () => {
            await prisma.user.update({
              where: { id: school.adminUserId },
              data: { isActive: true },
            }).catch(() => {});
          },
          school.id
        ).catch(() => {});
      } else {
        await masterPrisma.$executeRawUnsafe(
          `UPDATE "User" SET "isActive" = true WHERE id = $1 AND "schoolId" = $2`,
          school.adminUserId,
          id
        ).catch(() => {});
      }
    }

    await masterPrisma.$executeRawUnsafe(
      `INSERT INTO "SaasActivityLog" ("id", "schoolId", "schoolName", "action", "details", "actorName")
       VALUES ($1, $2, $3, $4, $5, $6)`,
      `log-${crypto.randomUUID().slice(0, 12)}`,
      id,
      school.schoolName,
      'STATUS_CHANGED',
      `Status switched from ${school.status} to ${status}`,
      getActorName(req)
    );

    invalidateTenantRoutingCache();

    return res.json({ message: `School status updated to ${status}` });
  } catch (error: any) {
    console.error('Update SaaS school status error:', error);
    return res.status(500).json({ message: error?.message || 'Failed to update status' });
  }
}

export async function deleteSchool(req: AuthRequest, res: Response) {
  try {
    await ensureSaasTables();
    const { id } = req.params;

    const rows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasSchool" WHERE id = $1 LIMIT 1`,
      id
    )) as any[];
    if (rows.length === 0) {
      return res.status(404).json({ message: 'School tenant not found' });
    }
    const school = rows[0];

    if (school.isPrimary) {
      return res.status(400).json({ message: 'Primary flagship institution cannot be deleted.' });
    }

    if (String(school.schoolCode || '').toUpperCase() === 'DEMO') {
      return res.status(400).json({
        message:
          'The Live Sales Demo tenant (DEMO) is permanent and cannot be deleted. Use Setup / Reset Demo Tenant to refresh its showcase data.',
      });
    }

    await masterPrisma.$executeRawUnsafe(`UPDATE "User" SET "schoolId" = NULL, "isActive" = false WHERE "schoolId" = $1`, id);
    await masterPrisma.$executeRawUnsafe(`DELETE FROM "SaasInvoice" WHERE "schoolId" = $1`, id);
    await masterPrisma.$executeRawUnsafe(`DELETE FROM "SaasSchool" WHERE id = $1`, id);

    if (school.dbName) {
      await dropTenantDatabase(school.dbName).catch((err) => {
        console.warn('Drop tenant DB notice:', err?.message);
      });
    }

    await masterPrisma.$executeRawUnsafe(
      `INSERT INTO "SaasActivityLog" ("id", "schoolId", "schoolName", "action", "details", "actorName")
       VALUES ($1, $2, $3, $4, $5, $6)`,
      `log-${crypto.randomUUID().slice(0, 12)}`,
      null,
      school.schoolName,
      'SCHOOL_REMOVED',
      `Removed tenant [${school.schoolCode}] and dropped isolated database`,
      getActorName(req)
    );

    invalidateTenantRoutingCache();

    return res.json({ message: 'School tenant and isolated database removed successfully' });
  } catch (error: any) {
    console.error('Delete SaaS school error:', error);
    return res.status(500).json({ message: error?.message || 'Failed to delete school' });
  }
}

export async function updatePlan(req: AuthRequest, res: Response) {
  try {
    await ensureSaasTables();
    const { id } = req.params;

    const rows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasPlan" WHERE id = $1 LIMIT 1`,
      id
    )) as any[];
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Plan not found' });
    }
    const existing = rows[0];

    const {
      name = existing.name,
      tagline = existing.tagline,
      monthlyPrice = existing.monthlyPrice,
      annualPrice = existing.annualPrice,
      maxStudents = existing.maxStudents,
      maxStaff = existing.maxStaff,
      features,
      isPopular = existing.isPopular,
      isActive = existing.isActive,
    } = req.body || {};

    const featuresJson = Array.isArray(features)
      ? JSON.stringify(features.map((f: any) => String(f).trim()).filter(Boolean))
      : existing.featuresJson;

    await masterPrisma.$executeRawUnsafe(
      `UPDATE "SaasPlan" SET
        "name" = $1,
        "tagline" = $2,
        "monthlyPrice" = $3,
        "annualPrice" = $4,
        "maxStudents" = $5,
        "maxStaff" = $6,
        "featuresJson" = $7,
        "isPopular" = $8,
        "isActive" = $9,
        "updatedAt" = CURRENT_TIMESTAMP
      WHERE id = $10`,
      String(name).trim(),
      String(tagline || '').trim(),
      Number(monthlyPrice || 0),
      Number(annualPrice || 0),
      Number(maxStudents || 500),
      Number(maxStaff || 40),
      featuresJson,
      Boolean(isPopular),
      Boolean(isActive),
      id
    );

    await masterPrisma.$executeRawUnsafe(
      `INSERT INTO "SaasActivityLog" ("id", "schoolId", "schoolName", "action", "details", "actorName")
       VALUES ($1, NULL, $2, $3, $4, $5)`,
      `log-${crypto.randomUUID().slice(0, 12)}`,
      'Platform Catalog',
      'PLAN_UPDATED',
      `Updated ${existing.code} (${String(name).trim()}) pricing to ₹${Number(monthlyPrice || 0)}/mo`,
      getActorName(req)
    );

    return res.json({ message: 'Subscription plan updated successfully' });
  } catch (error: any) {
    console.error('Update SaaS plan error:', error);
    return res.status(500).json({ message: error?.message || 'Failed to update plan' });
  }
}

export async function createInvoice(req: AuthRequest, res: Response) {
  try {
    await ensureSaasTables();

    const {
      schoolId,
      planCode,
      amount,
      billingCycle = 'MONTHLY',
      paymentMethod = 'UPI',
      transactionRef = '',
      status = 'PAID',
      extendDays,
      notes = '',
    } = req.body || {};

    if (!schoolId) {
      return res.status(400).json({ message: 'Please select a school tenant' });
    }

    const schoolRows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasSchool" WHERE id = $1 LIMIT 1`,
      schoolId
    )) as any[];
    if (schoolRows.length === 0) {
      return res.status(404).json({ message: 'School tenant not found' });
    }
    const school = schoolRows[0];

    const finalPlanCode = String(planCode || school.planCode || 'PRO').toUpperCase();
    const finalCycle = billingCycle === 'ANNUAL' ? 'ANNUAL' : 'MONTHLY';
    const daysToExtend = Math.max(1, Number(extendDays || (finalCycle === 'ANNUAL' ? 365 : 30)));

    const planRows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasPlan" WHERE UPPER("code") = $1 LIMIT 1`,
      finalPlanCode
    )) as any[];
    const matchedPlan = planRows[0] || null;

    const periodStart = new Date();
    const baseEnd =
      school.subscriptionEndsAt && new Date(school.subscriptionEndsAt) > periodStart
        ? new Date(school.subscriptionEndsAt)
        : new Date(periodStart);
    const periodEnd = new Date(baseEnd);
    periodEnd.setDate(periodEnd.getDate() + daysToExtend);

    const invoiceId = `inv-${crypto.randomUUID().slice(0, 12)}`;
    const invoiceNo = `INV-${periodStart.getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`;
    const finalStatus = ['PAID', 'PENDING', 'FAILED'].includes(String(status).toUpperCase())
      ? String(status).toUpperCase()
      : 'PAID';
    const defaultPlanAmount = matchedPlan
      ? finalCycle === 'ANNUAL'
        ? Number(matchedPlan.annualPrice || matchedPlan.monthlyPrice * 12)
        : Number(matchedPlan.monthlyPrice || 0)
      : Number(school.monthlyFee ?? 0);
    const hasExplicitAmount = amount !== undefined && amount !== null && String(amount).trim() !== '';
    const finalAmount = hasExplicitAmount ? Number(amount) : defaultPlanAmount;

    if (!Number.isFinite(finalAmount) || finalAmount < 0) {
      return res.status(400).json({ message: 'Valid payment amount is required' });
    }

    await masterPrisma.$executeRawUnsafe(
      `INSERT INTO "SaasInvoice" (
        "id", "invoiceNo", "schoolId", "schoolName", "planCode",
        "amount", "billingCycle", "paymentMethod", "transactionRef",
        "status", "periodStart", "periodEnd", "notes"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      invoiceId,
      invoiceNo,
      school.id,
      school.schoolName,
      finalPlanCode,
      finalAmount,
      finalCycle,
      String(paymentMethod || 'UPI').trim(),
      String(transactionRef || '').trim(),
      finalStatus,
      periodStart,
      periodEnd,
      String(notes || '').trim()
    );

    if (finalStatus === 'PAID') {
      const planChanged = finalPlanCode !== String(school.planCode || '').toUpperCase();
      const nextMaxStudents = matchedPlan
        ? planChanged
          ? Number(matchedPlan.maxStudents)
          : Math.max(Number(school.maxStudents || 0), Number(matchedPlan.maxStudents || 0))
        : Number(school.maxStudents || 1000);
      const nextMonthlyFee = matchedPlan
        ? planChanged || !Number(school.monthlyFee)
          ? Number(matchedPlan.monthlyPrice || 0)
          : Number(school.monthlyFee)
        : Number(school.monthlyFee || 0);

      await masterPrisma.$executeRawUnsafe(
        `UPDATE "SaasSchool" SET
          "status" = 'ACTIVE',
          "planCode" = $1,
          "billingCycle" = $2,
          "maxStudents" = $3,
          "monthlyFee" = $4,
          "subscriptionEndsAt" = $5,
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE id = $6`,
        finalPlanCode,
        finalCycle,
        nextMaxStudents,
        nextMonthlyFee,
        periodEnd,
        school.id
      );

      if (!school.isPrimary && school.adminUserId) {
        if (school.dbName) {
          await runWithTenantDb(
            school.dbName,
            async () => {
              await prisma.user.update({
                where: { id: school.adminUserId },
                data: { isActive: true },
              }).catch(() => {});
            },
            school.id
          ).catch(() => {});
        } else {
          await masterPrisma.$executeRawUnsafe(
            `UPDATE "User" SET "isActive" = true WHERE id = $1 AND "schoolId" = $2`,
            school.adminUserId,
            school.id
          ).catch(() => {});
        }
      }
    }

    await masterPrisma.$executeRawUnsafe(
      `INSERT INTO "SaasActivityLog" ("id", "schoolId", "schoolName", "action", "details", "actorName")
       VALUES ($1, $2, $3, $4, $5, $6)`,
      `log-${crypto.randomUUID().slice(0, 12)}`,
      school.id,
      school.schoolName,
      'INVOICE_RECORDED',
      `Generated ${invoiceNo} for ₹${finalAmount.toLocaleString('en-IN')} (${finalStatus})`,
      getActorName(req)
    );

    invalidateTenantRoutingCache();

    const createdRows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasInvoice" WHERE id = $1 LIMIT 1`,
      invoiceId
    )) as any[];

    return res.status(201).json({
      message: `Invoice ${invoiceNo} recorded successfully`,
      invoice: createdRows[0],
    });
  } catch (error: any) {
    console.error('Create SaaS invoice error:', error);
    return res.status(500).json({ message: error?.message || 'Failed to record invoice' });
  }
}

export async function resetSchoolAdminPassword(req: AuthRequest, res: Response) {
  try {
    await ensureSaasTables();
    const { id } = req.params;
    const newPassword = String(req.body?.password || '').trim();
    const explicitEmail = String(req.body?.email || '').trim().toLowerCase();
    const explicitName = String(req.body?.name || '').trim();

    if (!newPassword && !explicitEmail && !explicitName) {
      return res.status(400).json({ message: 'Please enter a new email, name, or password to update' });
    }
    if (newPassword && newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const rows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasSchool" WHERE id = $1 LIMIT 1`,
      id
    )) as any[];
    if (rows.length === 0) {
      return res.status(404).json({ message: 'School tenant not found' });
    }
    const school = rows[0];

    const targetDbName = school.isPrimary ? null : await ensureNonPrimaryTenantDb(school);
    const requestedEmail = explicitEmail || String(school.adminEmail || school.contactEmail || '').trim().toLowerCase();

    let resolvedAdminId: string | null = school.adminUserId || null;
    let resolvedAdminEmail: string = requestedEmail || `admin.${String(school.schoolCode || 'school').toLowerCase()}@jyschool.com`;
    let conflictMessage: string | null = null;

    await runWithTenantDb(
      targetDbName,
      async () => {
        let targetUser = school.adminUserId
          ? await prisma.user.findUnique({ where: { id: school.adminUserId } })
          : null;

        if (!targetUser && school.adminEmail) {
          targetUser = await prisma.user.findFirst({
            where: { email: { equals: String(school.adminEmail).trim(), mode: 'insensitive' } },
          });
        }

        if (!targetUser && explicitEmail) {
          targetUser = await prisma.user.findFirst({
            where: { email: { equals: explicitEmail, mode: 'insensitive' } },
          });
        }

        if (!targetUser) {
          targetUser = await prisma.user.findFirst({
            where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } },
            orderBy: { createdAt: 'asc' },
          });
        }

        if (targetUser) {
          if (explicitEmail && explicitEmail !== String(targetUser.email || '').toLowerCase()) {
            const clash = await prisma.user.findFirst({
              where: {
                email: { equals: explicitEmail, mode: 'insensitive' },
                NOT: { id: targetUser.id },
              },
              select: { id: true },
            });
            if (clash) {
              conflictMessage = `Another user with email "${explicitEmail}" already exists in this school.`;
              return;
            }
          }

          const updateData: any = { isActive: true };
          if (explicitEmail) updateData.email = explicitEmail;
          if (explicitName) updateData.name = explicitName;
          if (newPassword) {
            updateData.password = await bcrypt.hash(newPassword, 12);
            updateData.plainPassword = newPassword;
          }

          await prisma.user.update({
            where: { id: targetUser.id },
            data: updateData,
          });
          resolvedAdminId = targetUser.id;
          resolvedAdminEmail = explicitEmail || targetUser.email;
        } else {
          // Self-heal: create primary ADMIN inside tenant DB if missing
          const finalPass = newPassword || `${school.schoolCode}@2026`;
          const hashedPassword = await bcrypt.hash(finalPass, 12);
          const created = await prisma.user.create({
            data: {
              name: explicitName || String(school.contactName || `${school.schoolName} Admin`).trim(),
              email: resolvedAdminEmail,
              password: hashedPassword,
              plainPassword: finalPass,
              role: 'ADMIN',
              phone: school.contactPhone ? String(school.contactPhone).trim() : null,
              isActive: true,
            },
          });
          resolvedAdminId = created.id;
          resolvedAdminEmail = created.email;
        }
      },
      school.id
    );

    if (conflictMessage) {
      return res.status(400).json({ message: conflictMessage });
    }

    await masterPrisma.$executeRawUnsafe(
      `UPDATE "SaasSchool" SET "adminUserId" = $1, "adminEmail" = $2, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $3`,
      resolvedAdminId,
      resolvedAdminEmail,
      school.id
    );

    await masterPrisma.$executeRawUnsafe(
      `INSERT INTO "SaasActivityLog" ("id", "schoolId", "schoolName", "action", "details", "actorName")
       VALUES ($1, $2, $3, $4, $5, $6)`,
      `log-${crypto.randomUUID().slice(0, 12)}`,
      school.id,
      school.schoolName,
      'ADMIN_CREDENTIALS_UPDATED',
      `Updated admin credentials (${resolvedAdminEmail})${newPassword ? ' + password reset' : ''}`,
      getActorName(req)
    );

    return res.json({
      message: 'Tenant admin credentials updated successfully',
      adminEmail: resolvedAdminEmail,
    });
  } catch (error: any) {
    console.error('Reset school admin password error:', error);
    return res.status(500).json({ message: error?.message || 'Failed to update admin credentials' });
  }
}

export async function getPublicTenantByCode(req: Request, res: Response) {
  try {
    await ensureSaasTables();
    const rawCode = String(req.params.code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '');

    if (!rawCode) {
      return res.status(400).json({ message: 'School code is required' });
    }

    const rows = (await masterPrisma.$queryRawUnsafe(
      `SELECT "id", "schoolCode", "schoolName", "tagline", "boardType", "city", "state", "logoUrl", "customDomain", "status", "planCode", "isPrimary", "dbName", "trialEndsAt", "subscriptionEndsAt"
       FROM "SaasSchool"
       WHERE UPPER("schoolCode") = $1
       LIMIT 1`,
      rawCode
    )) as any[];

    let resolvedRow = rows[0];
    if (rawCode === 'DEMO' && (!resolvedRow || !resolvedRow.dbName)) {
      const provisioned = await provisionAndSeedDemoTenant('Auto-Provision (/s/DEMO)');
      resolvedRow = provisioned.school;
    } else if (rawCode === 'DEMO' && resolvedRow?.dbName) {
      await ensureExtraDemoRoleAccounts(resolvedRow.dbName, resolvedRow.id).catch(() => {});
    }

    if (!resolvedRow) {
      return res.status(404).json({ message: `School code "${rawCode}" not found. Please check with your administrator.` });
    }

    const lifecycle = computeTenantLifecycle(resolvedRow);
    return res.json({ tenant: { ...resolvedRow, ...lifecycle } });
  } catch (error: any) {
    console.error('Public tenant lookup error:', error);
    return res.status(500).json({ message: error?.message || 'Failed to lookup school code' });
  }
}

export async function getPublicTenantByHost(req: Request, res: Response) {
  try {
    await ensureSaasTables();
    const rawHost = String(req.query.host || req.headers.host || '')
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .split('/')[0]
      .split(':')[0]
      .replace(/^www\./, '');

    if (!rawHost || rawHost === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(rawHost)) {
      return res.json({ tenant: null });
    }

    // 1. Exact customDomain match (e.g. vikas.jyschool.com or portal.kalyanihighschool.com)
    let rows = (await masterPrisma.$queryRawUnsafe(
      `SELECT "id", "schoolCode", "schoolName", "tagline", "boardType", "city", "state", "logoUrl", "customDomain", "status", "planCode", "isPrimary", "trialEndsAt", "subscriptionEndsAt"
       FROM "SaasSchool"
       WHERE LOWER(REGEXP_REPLACE(REGEXP_REPLACE(COALESCE("customDomain", ''), '^https?://', ''), '^www\\.', '')) = $1
       LIMIT 1`,
      rawHost
    )) as any[];

    // 2. Wildcard subdomain prefix match (e.g. rk0305.eduerp.in -> RK0305)
    if (rows.length === 0 && !rawHost.endsWith('.vercel.app')) {
      const parts = rawHost.split('.').filter(Boolean);
      if (parts.length >= 3 && !['www', 'app', 'erp', 'portal', 'api', 'admin'].includes(parts[0])) {
        const subCode = parts[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '');
        if (subCode.length >= 2) {
          rows = (await masterPrisma.$queryRawUnsafe(
            `SELECT "id", "schoolCode", "schoolName", "tagline", "boardType", "city", "state", "logoUrl", "customDomain", "status", "planCode", "isPrimary", "trialEndsAt", "subscriptionEndsAt"
             FROM "SaasSchool"
             WHERE UPPER("schoolCode") = $1
             LIMIT 1`,
            subCode
          )) as any[];
        }
      }
    }

    if (rows.length === 0) {
      return res.json({ tenant: null });
    }

    const row = rows[0];
    const lifecycle = computeTenantLifecycle(row);
    return res.json({ tenant: { ...row, ...lifecycle } });
  } catch (error: any) {
    console.error('Public tenant-by-host error:', error);
    return res.json({ tenant: null });
  }
}

export async function extendSchoolTrial(req: AuthRequest, res: Response) {
  try {
    await ensureSaasTables();
    const { id } = req.params;
    const days = Math.min(90, Math.max(1, Number(req.body?.days || 14)));

    const rows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasSchool" WHERE id = $1 LIMIT 1`,
      id
    )) as any[];
    if (rows.length === 0) {
      return res.status(404).json({ message: 'School tenant not found' });
    }
    const school = rows[0];
    if (school.isPrimary) {
      return res.status(400).json({ message: 'Primary flagship school does not require trial extension' });
    }

    const now = new Date();
    const existingTrial = school.trialEndsAt ? new Date(school.trialEndsAt) : null;
    const baseDate = existingTrial && existingTrial > now ? existingTrial : now;
    const nextTrialEnd = new Date(baseDate);
    nextTrialEnd.setDate(nextTrialEnd.getDate() + days);

    await masterPrisma.$executeRawUnsafe(
      `UPDATE "SaasSchool"
       SET "status" = 'TRIAL',
           "trialEndsAt" = $1,
           "updatedAt" = CURRENT_TIMESTAMP
       WHERE id = $2`,
      nextTrialEnd,
      id
    );

    if (school.adminUserId) {
      if (school.dbName) {
        await runWithTenantDb(
          school.dbName,
          async () => {
            await prisma.user.update({
              where: { id: school.adminUserId },
              data: { isActive: true },
            }).catch(() => {});
          },
          school.id
        ).catch(() => {});
      } else {
        await masterPrisma.$executeRawUnsafe(
          `UPDATE "User" SET "isActive" = true WHERE id = $1 AND "schoolId" = $2`,
          school.adminUserId,
          id
        ).catch(() => {});
      }
    }

    await masterPrisma.$executeRawUnsafe(
      `INSERT INTO "SaasActivityLog" ("id", "schoolId", "schoolName", "action", "details", "actorName")
       VALUES ($1, $2, $3, $4, $5, $6)`,
      `log-${crypto.randomUUID().slice(0, 12)}`,
      school.id,
      school.schoolName,
      'TRIAL_EXTENDED',
      `Extended trial by +${days} days (until ${nextTrialEnd.toISOString().slice(0, 10)})`,
      getActorName(req)
    );

    invalidateTenantRoutingCache();

    return res.json({
      message: `Trial extended by ${days} days for ${school.schoolName}`,
      trialEndsAt: nextTrialEnd,
    });
  } catch (error: any) {
    console.error('Extend SaaS trial error:', error);
    return res.status(500).json({ message: error?.message || 'Failed to extend trial' });
  }
}

let demoProvisionInFlight: Promise<{ school: any; seedSummary: any; dbName: string }> | null = null;

/**
 * Idempotent, concurrency-safe helper to provision and seed the isolated `DEMO` tenant (`jy_tenant_demo`).
 */
export async function provisionAndSeedDemoTenant(
  actorName = 'Platform Owner'
): Promise<{ school: any; seedSummary: any; dbName: string }> {
  if (demoProvisionInFlight) {
    return demoProvisionInFlight;
  }

  demoProvisionInFlight = (async () => {
    await ensureSaasTables();

    const tenYearsLater = new Date(Date.now() + 10 * 365 * 86400000);
    const existingRows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasSchool" WHERE UPPER("schoolCode") = 'DEMO' LIMIT 1`
    )) as any[];

    const schoolId = existingRows[0]?.id || 'sch-demo-showcase';

    if (existingRows.length === 0) {
      await masterPrisma.$executeRawUnsafe(
        `INSERT INTO "SaasSchool" (
          "id", "schoolCode", "schoolName", "tagline", "boardType", "city", "state",
          "contactName", "contactPhone", "contactEmail", "customDomain", "logoUrl",
          "planCode", "status", "maxStudents", "currentStudents", "monthlyFee",
          "billingCycle", "trialEndsAt", "subscriptionEndsAt", "adminEmail",
          "isPrimary", "dbName", "createdAt", "updatedAt"
        ) VALUES (
          $1, 'DEMO', 'RAJESH INTERNATIONAL ACADEMY',
          'CBSE • IIT-JEE / NEET FOUNDATION • LIVE SAAS SHOWROOM',
          'CBSE / IIT-JEE Foundation', 'Hyderabad', 'Telangana',
          'Dr. Rajesh Verma', '+91 98765 43210', 'admissions@rajeshacademy.edu.in', '', '',
          'AI', 'ACTIVE', 5000, 0, 0,
          'ANNUAL', NULL, $2, 'admin@demo.school',
          false, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )`,
        schoolId,
        tenYearsLater
      );
    } else {
      await masterPrisma.$executeRawUnsafe(
        `UPDATE "SaasSchool" SET
          "schoolName" = 'RAJESH INTERNATIONAL ACADEMY',
          "tagline" = 'CBSE • IIT-JEE / NEET FOUNDATION • LIVE SAAS SHOWROOM',
          "planCode" = 'AI',
          "status" = 'ACTIVE',
          "maxStudents" = 5000,
          "monthlyFee" = 0,
          "subscriptionEndsAt" = $1,
          "adminEmail" = 'admin@demo.school',
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE id = $2`,
        tenYearsLater,
        schoolId
      );
    }

    const freshRows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasSchool" WHERE id = $1 LIMIT 1`,
      schoolId
    )) as any[];
    const demoSchool = freshRows[0];

    const dbName = demoSchool.dbName
      ? (await ensureTenantRuntimeSchema(demoSchool.dbName), demoSchool.dbName)
      : await ensureNonPrimaryTenantDb(demoSchool);

    const seedSummary = await seedDemoDataIntoTenant(dbName, schoolId);

    await masterPrisma.$executeRawUnsafe(
      `UPDATE "SaasSchool" SET "currentStudents" = $1, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $2`,
      seedSummary.students,
      schoolId
    );

    invalidateTenantRoutingCache();

    await masterPrisma.$executeRawUnsafe(
      `INSERT INTO "SaasActivityLog" ("id", "schoolId", "schoolName", "action", "details", "actorName", "createdAt")
       VALUES ($1, $2, $3, 'DEMO_TENANT_SEEDED', $4, $5, CURRENT_TIMESTAMP)`,
      crypto.randomUUID(),
      schoolId,
      'RAJESH INTERNATIONAL ACADEMY',
      `Seeded ${seedSummary.students} students, ${seedSummary.teachers} teachers, ${seedSummary.classes} classes, ${seedSummary.questions} questions into ${dbName}`,
      actorName
    ).catch(() => {});

    const updatedRows = (await masterPrisma.$queryRawUnsafe(
      `SELECT * FROM "SaasSchool" WHERE id = $1 LIMIT 1`,
      schoolId
    )) as any[];

    return {
      school: updatedRows[0] || demoSchool,
      seedSummary,
      dbName,
    };
  })().finally(() => {
    demoProvisionInFlight = null;
  });

  return demoProvisionInFlight;
}

/**
 * POST /api/saas/demo-tenant/setup
 * Provisions and/or resets the isolated All-in-One Sales Demo Tenant (`DEMO` -> `jy_tenant_demo`).
 * Safe: zero extra PM2/RAM overhead; monthlyFee stays 0 so MRR stats remain accurate.
 */
export async function setupOrResetDemoTenant(req: AuthRequest, res: Response) {
  try {
    const actorName = req.user?.name || req.user?.email || 'Platform Owner';
    const { school, seedSummary } = await provisionAndSeedDemoTenant(actorName);

    return res.json({
      message: 'Live Demo Tenant (DEMO) is ready with fresh showcase data.',
      school,
      demoUrl: '/s/DEMO',
      seedSummary,
    });
  } catch (error: any) {
    console.error('Setup/Reset Demo Tenant error:', error);
    return res.status(500).json({ message: error?.message || 'Failed to setup or reset DEMO tenant' });
  }
}

export async function getPublicSaasPlans(_req: Request, res: Response) {
  try {
    await ensureSaasTables();
    const rows = (await masterPrisma.$queryRawUnsafe(
      `SELECT "id", "code", "name", "tagline", "monthlyPrice", "annualPrice", "maxStudents", "maxTeachers", "features"
       FROM "SaasPlan"
       WHERE "isActive" = true
       ORDER BY "monthlyPrice" ASC`
    )) as any[];

    const plans = rows.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      tagline: p.tagline,
      monthlyPrice: Number(p.monthlyPrice || 0),
      annualPrice: Number(p.annualPrice || 0),
      maxStudents: Number(p.maxStudents || 0),
      maxTeachers: Number(p.maxTeachers || 0),
      features: parseFeatures(p.features),
    }));

    return res.json({ plans });
  } catch (error: any) {
    console.error('Public SaaS plans error:', error);
    return res.status(500).json({ message: error?.message || 'Failed to load plans' });
  }
}

/**
 * GET /api/saas/app-layout-catalog
 * Returns the mobile app feature catalog (per role) so the SaaS owner can decide what appears
 * on the Flutter app dashboard / bottom nav / more menu for each tenant.
 */
export async function getAppLayoutCatalog(_req: AuthRequest, res: Response) {
  try {
    return res.json({
      catalog: getAppFeatureCatalog(),
      roles: APP_LAYOUT_ROLES,
      placements: APP_PLACEMENTS,
    });
  } catch (error: any) {
    console.error('App layout catalog error:', error);
    return res.status(500).json({ message: error?.message || 'Failed to load app layout catalog' });
  }
}
