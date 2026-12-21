import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { AuthRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { masterPrisma, prisma, getCurrentDbKey, runWithTenantDb } from '../utils/prisma';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { sendWelcomeEmail, sendResetLinkEmail } from '../utils/email';
import crypto from 'crypto';
import { successResponse } from '../utils/response';
import { generateRollNo, generateEmployeeId } from '../utils/helpers';
import { Role } from '../types/enums';
import { ensureSaasTables, computeTenantLifecycle } from '../utils/ensureSaasTables';
import { ensureNonPrimaryTenantDb } from '../utils/tenantDbProvisioner';
import { checkTenantAccess, invalidateTenantRoutingCache } from '../middlewares/tenantContext';
import { syncTenantEntitlements, type RbacModuleKey } from '../utils/rbac';

interface ResolvedTenantResult {
  userSchoolId: string | null;
  tenant: {
    id: string;
    schoolCode: string;
    schoolName: string;
    tagline: string;
    boardType: string;
    city: string;
    state: string;
    logoUrl: string;
    customDomain: string;
    status: string;
    planCode: string;
    isPrimary: boolean;
    dbName: string | null;
    enabledModules: string[] | null;
    hiddenSidebarItems: string[] | null;
    trialEndsAt: string | null;
    subscriptionEndsAt: string | null;
    daysRemaining: number | null;
    isExpired: boolean;
    isExpiringSoon: boolean;
    expiryDate: string | null;
  } | null;
}

/**
 * Parses the SaaS onboarding entitlements stored on the control-plane school row.
 * Returns `null` (unrestricted) for the primary flagship tenant or when nothing valid is stored.
 */
export function parseTenantEntitlements(raw: any): string[] | null {
  if (raw === null || raw === undefined || raw === '') return null;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(parsed)) {
      const list = parsed.map(String).filter(Boolean);
      return list.length > 0 ? list : null;
    }
  } catch {}
  return null;
}

function formatTenantPayload(row: any): ResolvedTenantResult['tenant'] {
  if (!row || !row.id) return null;
  const lifecycle = computeTenantLifecycle(row);
  return {
    enabledModules: row.isPrimary ? null : parseTenantEntitlements(row.entitlementsJson),
    hiddenSidebarItems: row.isPrimary ? null : parseTenantEntitlements(row.hiddenSidebarJson),
    id: row.id,
    schoolCode: row.schoolCode,
    schoolName: row.schoolName,
    tagline: row.tagline || '',
    boardType: row.boardType || '',
    city: row.city || '',
    state: row.state || '',
    logoUrl: row.logoUrl || '',
    customDomain: row.customDomain || '',
    status: row.status || 'ACTIVE',
    planCode: row.planCode || 'PRO',
    isPrimary: Boolean(row.isPrimary),
    dbName: row.isPrimary ? null : row.dbName || null,
    trialEndsAt: row.trialEndsAt ? new Date(row.trialEndsAt).toISOString() : null,
    subscriptionEndsAt: row.subscriptionEndsAt ? new Date(row.subscriptionEndsAt).toISOString() : null,
    ...lifecycle,
  };
}

/**
 * Re-applies a school's purchased-module entitlements into its tenant database so the RBAC
 * matrix (and therefore the API gate) always reflects the SaaS onboarding selection.
 */
async function enforceTenantEntitlements(
  tenant: ResolvedTenantResult['tenant'],
  dbName?: string | null
): Promise<void> {
  if (!tenant || tenant.isPrimary) return;
  const targetDb = dbName || tenant.dbName || null;
  if (!targetDb) return;
  await syncTenantEntitlements(tenant.id, targetDb, (tenant.enabledModules || null) as RbacModuleKey[] | null);
}

function normalizeHostHeader(raw?: string | string[]): string {
  const val = Array.isArray(raw) ? raw[0] : raw || '';
  return String(val)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0]
    .replace(/^www\./, '');
}

async function resolveUserTenant(
  userId: string,
  schoolIdHint?: string | null
): Promise<ResolvedTenantResult> {
  try {
    await ensureSaasTables();
    if (schoolIdHint) {
      const schoolRows = (await masterPrisma.$queryRawUnsafe(
        `SELECT "id", "schoolCode", "schoolName", "tagline", "boardType",
                "city", "state", "logoUrl", "customDomain", "status", "planCode", "isPrimary", "dbName", "entitlementsJson", "hiddenSidebarJson",
                "trialEndsAt", "subscriptionEndsAt"
         FROM "SaasSchool"
         WHERE "id" = $1
         LIMIT 1`,
        schoolIdHint
      )) as any[];
      if (schoolRows?.[0]) {
        return {
          userSchoolId: schoolRows[0].id,
          tenant: formatTenantPayload(schoolRows[0]),
        };
      }
    }

    const rows = (await masterPrisma.$queryRawUnsafe(
      `SELECT u."schoolId" AS "userSchoolId",
              s."id", s."schoolCode", s."schoolName", s."tagline", s."boardType",
              s."city", s."state", s."logoUrl", s."customDomain", s."status", s."planCode", s."isPrimary", s."dbName", s."entitlementsJson", "hiddenSidebarJson",
              s."trialEndsAt", s."subscriptionEndsAt"
       FROM "User" u
       LEFT JOIN "SaasSchool" s ON s."id" = u."schoolId"
       WHERE u.id = $1
       LIMIT 1`,
      userId
    )) as any[];
    const row = rows?.[0];
    if (!row) return { userSchoolId: null, tenant: null };
    return {
      userSchoolId: row.userSchoolId || null,
      tenant: formatTenantPayload(row),
    };
  } catch {
    return { userSchoolId: null, tenant: null };
  }
}

async function findSchoolRecordByCodeOrDomain(rawCode: string, rawHost: string): Promise<any | null> {
  await ensureSaasTables().catch(() => {});

  if (rawCode) {
    const rows = (await masterPrisma.$queryRawUnsafe(
      `SELECT "id", "schoolCode", "schoolName", "tagline", "boardType", "city", "state", "logoUrl", "customDomain", "status", "planCode", "isPrimary", "dbName", "entitlementsJson", "hiddenSidebarJson", "trialEndsAt", "subscriptionEndsAt"
       FROM "SaasSchool"
       WHERE UPPER("schoolCode") = $1
       LIMIT 1`,
      rawCode
    )) as any[];
    return rows?.[0] || null;
  }

  const host = normalizeHostHeader(rawHost);
  if (host && host !== 'localhost' && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    const byDomain = (await masterPrisma.$queryRawUnsafe(
      `SELECT "id", "schoolCode", "schoolName", "tagline", "boardType", "city", "state", "logoUrl", "customDomain", "status", "planCode", "isPrimary", "dbName", "entitlementsJson", "hiddenSidebarJson", "trialEndsAt", "subscriptionEndsAt"
       FROM "SaasSchool"
       WHERE LOWER(REGEXP_REPLACE(REGEXP_REPLACE(COALESCE("customDomain", ''), '^https?://', ''), '^www\\.', '')) = $1
       LIMIT 1`,
      host
    )) as any[];
    if (byDomain?.[0]) return byDomain[0];

    if (!host.endsWith('.vercel.app')) {
      const parts = host.split('.').filter(Boolean);
      if (parts.length >= 3 && !['www', 'app', 'erp', 'portal', 'api', 'admin'].includes(parts[0])) {
        const subCode = parts[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '');
        if (subCode.length >= 2) {
          const bySub = (await masterPrisma.$queryRawUnsafe(
            `SELECT "id", "schoolCode", "schoolName", "tagline", "boardType", "city", "state", "logoUrl", "customDomain", "status", "planCode", "isPrimary", "dbName", "entitlementsJson", "hiddenSidebarJson", "trialEndsAt", "subscriptionEndsAt"
             FROM "SaasSchool"
             WHERE UPPER("schoolCode") = $1
             LIMIT 1`,
            subCode
          )) as any[];
          if (bySub?.[0]) return bySub[0];
        }
      }
    }
  }

  return null;
}

async function findUserInCurrentDb(searchTerm: string) {
  let user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: { equals: searchTerm, mode: 'insensitive' } },
        { student: { rollNo: { equals: searchTerm, mode: 'insensitive' } } },
        { teacher: { employeeId: { equals: searchTerm, mode: 'insensitive' } } },
      ],
    },
    include: {
      student: { include: { class: true } },
      teacher: { include: { homeRoomClass: true } },
    },
  });

  if (!user) {
    user = await prisma.user.findFirst({
      where: { phone: searchTerm, role: { not: 'STUDENT' } },
      include: {
        student: { include: { class: true } },
        teacher: { include: { homeRoomClass: true } },
      },
    });
  }

  if (!user) {
    user = await prisma.user.findFirst({
      where: { phone: searchTerm },
      include: {
        student: { include: { class: true } },
        teacher: { include: { homeRoomClass: true } },
      },
    });
  }

  return user;
}

export const register = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { name, email, password, role, phone, photoUrl, ...profileData } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return next(createError('Email already registered', 409));

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: { name, email, password: hashedPassword, role, phone, photoUrl },
  });

  if (role === Role.STUDENT) {
    const count = await prisma.student.count();
    const rollNo = generateRollNo(count + 1);
    await prisma.student.create({
      data: {
        userId: user.id,
        rollNo,
        classId: profileData.classId || null,
        dob: profileData.dob ? new Date(profileData.dob) : null,
        gender: profileData.gender || null,
        address: profileData.address || null,
        bloodGroup: profileData.bloodGroup || null,
      },
    });
  } else if (role === Role.TEACHER) {
    const count = await prisma.teacher.count();
    const employeeId = generateEmployeeId(count + 1);
    await prisma.teacher.create({
      data: {
        userId: user.id,
        employeeId,
        qualification: profileData.qualification || null,
        specialization: profileData.specialization || null,
      },
    });
  }

  const tokenPayload = {
    id: user.id,
    email: user.email,
    role: user.role as Role,
    name: user.name,
    schoolId: req.user?.schoolId || null,
    dbName: req.user?.dbName || null,
  };
  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken(tokenPayload);

  await prisma.user.update({ where: { id: user.id }, data: { refreshToken } });

  try {
    await sendWelcomeEmail(email, name, role, password);
  } catch (e) {
    console.error('Welcome email failed:', e);
  }

  const { password: _p, refreshToken: _rt, resetOtp: _o, resetOtpExp: _e, ...safeUser } = user as any;
  successResponse(res, { accessToken, refreshToken, user: safeUser }, 'User registered successfully', 201);
};

export const login = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const emailOrId = req.body.email?.trim();
  const password = req.body.password?.trim();
  console.log('Login attempt:', { emailOrId, passwordLength: password ? password.length : 0 });

  if (!emailOrId || !password) {
    return next(createError('Email / mobile / Student ID and password are required', 400));
  }

  const portalMode = req.body.portalMode === 'saas' ? 'saas' : 'school';
  const rawSchoolCode = String(
    req.body.schoolCode || req.headers['x-tenant-code'] || ''
  )
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
  const rawHost = String(req.headers['x-tenant-host'] || req.headers.origin || req.headers.host || '');
  const client = req.body.client;
  const isMobile = client === 'mobile';

  // CASE 1: Dedicated SaaS Control Plane Login (always on Master DB)
  if (portalMode === 'saas') {
    const masterMatch = await runWithTenantDb(null, async () => {
      const user = await findUserInCurrentDb(emailOrId);
      if (!user || !user.isActive) return null;
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return null;
      return user;
    });

    if (!masterMatch) {
      return next(createError('Invalid credentials', 401));
    }

    const { userSchoolId, tenant: linkedTenant } = await resolveUserTenant(masterMatch.id);
    const roleUpper = String(masterMatch.role || '').toUpperCase();
    const isAllowedSaasOwner =
      (roleUpper === 'SUPER_ADMIN' || roleUpper === 'GROUP_CHAIRMAN') &&
      (!userSchoolId || Boolean(linkedTenant?.isPrimary));

    if (!isAllowedSaasOwner) {
      return next(
        createError(
          'Access denied. Only authorized SaaS Platform Owners can sign in to the SaaS Control Plane.',
          403
        )
      );
    }

    const tokenPayload = {
      id: masterMatch.id,
      email: masterMatch.email,
      role: masterMatch.role as Role,
      name: masterMatch.name,
      schoolId: linkedTenant?.id || null,
      dbName: null,
    };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    await masterPrisma.user.update({
      where: { id: masterMatch.id },
      data: { refreshToken },
    });

    const { password: _p, refreshToken: _rt, resetOtp: _o, resetOtpExp: _e, ...safeUser } = masterMatch as any;
    if (linkedTenant) safeUser.tenant = linkedTenant;
    successResponse(res, { accessToken, refreshToken, user: safeUser }, 'Login successful');
    return;
  }

  // CASE 2: Explicit School Code or Branded Custom Domain / Subdomain
  let explicitTenant: any = null;
  if (rawSchoolCode) {
    explicitTenant = await findSchoolRecordByCodeOrDomain(rawSchoolCode, '');
    if (!explicitTenant && rawSchoolCode === 'DEMO') {
      const { provisionAndSeedDemoTenant } = await import('./saas.controller');
      await provisionAndSeedDemoTenant('Auto-Provision (Login)').catch(() => {});
      explicitTenant = await findSchoolRecordByCodeOrDomain(rawSchoolCode, '');
    }
    if (!explicitTenant) {
      return next(createError(`Invalid School Code "${rawSchoolCode}". Please check with your administrator.`, 404));
    }
  } else {
    explicitTenant = await findSchoolRecordByCodeOrDomain('', rawHost);
  }

  if (explicitTenant) {
    const requestedLifecycle = computeTenantLifecycle(explicitTenant);
    if (explicitTenant.status === 'SUSPENDED' && !explicitTenant.isPrimary) {
      return next(
        createError(
          `${explicitTenant.schoolName} subscription is currently suspended. Please contact your School Admin.`,
          403
        )
      );
    }
    if (requestedLifecycle.isExpired && !explicitTenant.isPrimary) {
      const expiredLabel = explicitTenant.status === 'TRIAL' ? '14-day free trial' : 'subscription';
      return next(
        createError(
          `Your ${expiredLabel} for ${explicitTenant.schoolName} has expired. Please renew your plan to continue.`,
          403
        )
      );
    }

    let targetDbName: string | null = null;
    if (!explicitTenant.isPrimary) {
      try {
        targetDbName = await ensureNonPrimaryTenantDb(explicitTenant);
        invalidateTenantRoutingCache();
      } catch (provErr: any) {
        console.error('Tenant DB provision error during login:', provErr);
        return next(
          createError(
            `Isolated database for ${explicitTenant.schoolName} is not ready (${provErr?.message || 'Provisioning failed'}). Please contact Platform Support.`,
            503
          )
        );
      }
    }

    const matchedUser = await runWithTenantDb(
      targetDbName,
      async () => {
        const user = await findUserInCurrentDb(emailOrId);
        if (!user || !user.isActive) return null;
        const ok = await bcrypt.compare(password, user.password);
        if (!ok) return null;
        return user;
      },
      explicitTenant.id
    );

    if (!matchedUser) {
      return next(createError('Invalid credentials', 401));
    }

    // For primary school on Master DB, block legacy non-primary accounts bound to another schoolId
    if (explicitTenant.isPrimary) {
      const { userSchoolId } = await resolveUserTenant(matchedUser.id);
      if (userSchoolId && userSchoolId !== explicitTenant.id) {
        return next(createError(`This account does not belong to ${explicitTenant.schoolName}.`, 403));
      }
    }

    const activeTenant = formatTenantPayload(explicitTenant);
    await enforceTenantEntitlements(activeTenant, targetDbName).catch(() => {});
    const tokenPayload = {
      id: matchedUser.id,
      email: matchedUser.email,
      role: matchedUser.role as Role,
      name: matchedUser.name,
      schoolId: explicitTenant.id,
      dbName: targetDbName,
    };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    await runWithTenantDb(
      targetDbName,
      async () => {
        await prisma.user.update({
          where: { id: matchedUser.id },
          data: {
            refreshToken,
            ...(isMobile ? { isAppInstalled: true, lastAppLoginAt: new Date() } : {}),
          },
        });
      },
      explicitTenant.id
    );

    const { password: _p, refreshToken: _rt, resetOtp: _o, resetOtpExp: _e, ...safeUser } = matchedUser as any;
    safeUser.tenant = activeTenant;
    successResponse(res, { accessToken, refreshToken, user: safeUser }, 'Login successful');
    return;
  }

  // CASE 3: Generic /login or Mobile App without schoolCode -> check Master DB first, then active Tenant DBs
  const masterUser = await runWithTenantDb(null, async () => {
    const u = await findUserInCurrentDb(emailOrId);
    if (!u || !u.isActive) return null;
    const ok = await bcrypt.compare(password, u.password);
    return ok ? u : null;
  });

  if (masterUser) {
    const { tenant: linkedTenant } = await resolveUserTenant(masterUser.id);
    if (linkedTenant && !linkedTenant.isPrimary) {
      if (linkedTenant.status === 'SUSPENDED') {
        return next(
          createError(
            `${linkedTenant.schoolName} subscription is currently suspended. Please contact your School Admin.`,
            403
          )
        );
      }
      if (linkedTenant.isExpired) {
        const expiredLabel = linkedTenant.status === 'TRIAL' ? '14-day free trial' : 'subscription';
        return next(
          createError(
            `Your ${expiredLabel} for ${linkedTenant.schoolName} has expired. Please renew your plan to continue.`,
            403
          )
        );
      }
    }

    let targetDbName: string | null = null;
    if (linkedTenant && !linkedTenant.isPrimary) {
      try {
        targetDbName = await ensureNonPrimaryTenantDb(linkedTenant);
        invalidateTenantRoutingCache();
      } catch (provErr: any) {
        console.error('Tenant DB provision error during master fallback login:', provErr);
        return next(
          createError(
            `Isolated database for ${linkedTenant.schoolName} is not ready (${provErr?.message || 'Provisioning failed'}).`,
            503
          )
        );
      }
    }
    const tokenPayload = {
      id: masterUser.id,
      email: masterUser.email,
      role: masterUser.role as Role,
      name: masterUser.name,
      schoolId: linkedTenant?.id || 'school-primary-svjy',
      dbName: targetDbName,
    };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    await runWithTenantDb(
      targetDbName,
      async () => {
        await prisma.user.update({
          where: { id: masterUser.id },
          data: {
            refreshToken,
            ...(isMobile ? { isAppInstalled: true, lastAppLoginAt: new Date() } : {}),
          },
        });
      },
      linkedTenant?.id || null
    );

    const { password: _p, refreshToken: _rt, resetOtp: _o, resetOtpExp: _e, ...safeUser } = masterUser as any;
    if (linkedTenant) safeUser.tenant = linkedTenant;
    await enforceTenantEntitlements(linkedTenant, targetDbName).catch(() => {});
    successResponse(res, { accessToken, refreshToken, user: safeUser }, 'Login successful');
    return;
  }

  // Search across provisioned isolated tenant databases
  await ensureSaasTables().catch(() => {});
  const tenantSchools = (await masterPrisma.$queryRawUnsafe(
    `SELECT "id", "schoolCode", "schoolName", "tagline", "boardType", "city", "state", "logoUrl", "customDomain", "status", "planCode", "isPrimary", "dbName", "entitlementsJson", "hiddenSidebarJson", "trialEndsAt", "subscriptionEndsAt"
     FROM "SaasSchool"
     WHERE "isPrimary" = false AND "dbName" IS NOT NULL AND "dbName" <> ''`
  )) as any[];

  let matchedTenantPair: { user: any; school: any } | null = null;
  if (tenantSchools.length > 0) {
    const results = await Promise.all(
      tenantSchools.map(async (sch) => {
        try {
          const u = await runWithTenantDb(
            sch.dbName,
            async () => {
              const found = await findUserInCurrentDb(emailOrId);
              if (!found || !found.isActive) return null;
              const ok = await bcrypt.compare(password, found.password);
              return ok ? found : null;
            },
            sch.id
          );
          return u ? { user: u, school: sch } : null;
        } catch {
          return null;
        }
      })
    );
    matchedTenantPair = results.find(Boolean) || null;
  }

  if (!matchedTenantPair) {
    return next(createError('Invalid credentials', 401));
  }

  const { user: tenantUser, school: matchedSchool } = matchedTenantPair;
  const matchedLifecycle = computeTenantLifecycle(matchedSchool);

  if (matchedSchool.status === 'SUSPENDED') {
    return next(
      createError(
        `${matchedSchool.schoolName} subscription is currently suspended. Please contact your School Admin.`,
        403
      )
    );
  }
  if (matchedLifecycle.isExpired) {
    const expiredLabel = matchedSchool.status === 'TRIAL' ? '14-day free trial' : 'subscription';
    return next(
      createError(
        `Your ${expiredLabel} for ${matchedSchool.schoolName} has expired. Please renew your plan to continue.`,
        403
      )
    );
  }

  const activeTenant = formatTenantPayload(matchedSchool);
  await enforceTenantEntitlements(activeTenant, matchedSchool.dbName).catch(() => {});
  const tokenPayload = {
    id: tenantUser.id,
    email: tenantUser.email,
    role: tenantUser.role as Role,
    name: tenantUser.name,
    schoolId: matchedSchool.id,
    dbName: matchedSchool.dbName,
  };
  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken(tokenPayload);

  await runWithTenantDb(
    matchedSchool.dbName,
    async () => {
      await prisma.user.update({
        where: { id: tenantUser.id },
        data: {
          refreshToken,
          ...(isMobile ? { isAppInstalled: true, lastAppLoginAt: new Date() } : {}),
        },
      });
    },
    matchedSchool.id
  );

  const { password: _p, refreshToken: _rt, resetOtp: _o, resetOtpExp: _e, ...safeUser } = tenantUser as any;
  safeUser.tenant = activeTenant;
  successResponse(res, { accessToken, refreshToken, user: safeUser }, 'Login successful');
};

export const refreshToken = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { refreshToken: token } = req.body;
  if (!token) return next(createError('Refresh token required', 400));

  let decoded: { id: string; email: string; role: Role; name: string; schoolId?: string | null; dbName?: string | null };
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    return next(createError('Invalid refresh token', 401));
  }

  const user = await runWithTenantDb(
    decoded.dbName || null,
    () => prisma.user.findUnique({ where: { id: decoded.id } }),
    decoded.schoolId || null
  );
  if (!user || !user.isActive || user.refreshToken !== token) return next(createError('Invalid refresh token', 401));

  if (decoded.dbName || decoded.schoolId) {
    const access = await checkTenantAccess(decoded.schoolId || null, decoded.dbName || null);
    if (!access.allowed) {
      return next(createError(access.message || 'School subscription suspended or expired', 403));
    }
  }

  const accessToken = generateAccessToken({
    id: user.id,
    email: user.email,
    role: user.role as Role,
    name: user.name,
    schoolId: decoded.schoolId || null,
    dbName: decoded.dbName || null,
  });
  successResponse(res, { accessToken }, 'Token refreshed');
};

export const logout = async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.user?.id) {
    await prisma.user.update({ where: { id: req.user.id }, data: { refreshToken: null } }).catch(() => {});
  }
  successResponse(res, null, 'Logged out successfully');
};

async function resolveEmailTenantUser(
  rawEmail: string,
  rawSchoolCode?: string
): Promise<{ user: any; targetDbName: string | null; schoolCode: string } | null> {
  const cleanEmail = String(rawEmail || '').trim().toLowerCase();
  if (!cleanEmail) return null;

  const cleanCode = String(rawSchoolCode || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');

  const currentKey = getCurrentDbKey();
  let targetDbName: string | null = currentKey === 'MASTER' ? null : currentKey;
  let matchedCode = cleanCode;

  if (cleanCode) {
    const schRows = (await masterPrisma
      .$queryRawUnsafe(
        `SELECT "id", "schoolCode", "dbName", "isPrimary" FROM "SaasSchool" WHERE UPPER("schoolCode") = $1 LIMIT 1`,
        cleanCode
      )
      .catch(() => [])) as any[];
    const sch = schRows?.[0];
    if (!sch) return null;
    targetDbName = sch.isPrimary ? null : sch.dbName || null;
    matchedCode = sch.schoolCode;
  }

  const findByEmail = () =>
    prisma.user.findFirst({
      where: { email: { equals: cleanEmail, mode: 'insensitive' } },
    });

  // 1. Check active tenant context (or explicit schoolCode DB)
  let user = await runWithTenantDb(targetDbName, findByEmail).catch(() => null);
  if (user) {
    return { user, targetDbName, schoolCode: matchedCode };
  }

  if (cleanCode) {
    return null;
  }

  // 2. Fallback scan: Master DB first (if current context was not MASTER), then all isolated client DBs
  if (targetDbName !== null) {
    user = await runWithTenantDb(null, findByEmail).catch(() => null);
    if (user) {
      return { user, targetDbName: null, schoolCode: '' };
    }
  }

  await ensureSaasTables().catch(() => {});
  const tenantSchools = (await masterPrisma
    .$queryRawUnsafe(
      `SELECT "id", "schoolCode", "dbName" FROM "SaasSchool" WHERE "isPrimary" = false AND "dbName" IS NOT NULL AND "dbName" <> ''`
    )
    .catch(() => [])) as any[];

  for (const sch of tenantSchools) {
    if (sch.dbName === targetDbName) continue;
    const found = await runWithTenantDb(sch.dbName, findByEmail).catch(() => null);
    if (found) {
      return { user: found, targetDbName: sch.dbName, schoolCode: sch.schoolCode || '' };
    }
  }

  return null;
}

export const forgotPassword = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { email } = req.body;
  const rawCode = String(req.body?.schoolCode || req.headers['x-tenant-code'] || '');
  const resolved = await resolveEmailTenantUser(email, rawCode);

  if (!resolved?.user) return next(createError('No user found with this email', 404));

  const { user, targetDbName, schoolCode: resolvedCode } = resolved;
  const token = crypto.randomBytes(32).toString('hex');
  const resetOtpExp = new Date(Date.now() + 10 * 60 * 1000);

  await runWithTenantDb(targetDbName, async () => {
    await prisma.user.update({ where: { id: user.id }, data: { resetOtp: token, resetOtpExp } });
  });

  const clientUrl = String(req.headers.origin || process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const schoolSuffix = resolvedCode ? `&schoolCode=${encodeURIComponent(resolvedCode)}` : '';
  const resetLink = `${clientUrl}/reset-password?token=${token}&email=${encodeURIComponent(user.email)}${schoolSuffix}`;

  try {
    await sendResetLinkEmail(user.email, resetLink, user.name);
  } catch (e) {
    console.error('Reset link email failed:', e);
  }

  successResponse(res, null, 'Reset link sent to your email');
};

export const resetPassword = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { email, token, newPassword } = req.body;
  const rawCode = String(req.body?.schoolCode || req.headers['x-tenant-code'] || '');
  const resolved = await resolveEmailTenantUser(email, rawCode);

  const user = resolved?.user;
  if (!user || !user.resetOtp || !user.resetOtpExp) return next(createError('Invalid password reset request', 400));

  if (user.resetOtp !== token) return next(createError('Invalid or expired token', 400));
  if (user.resetOtpExp < new Date()) return next(createError('Token has expired', 400));

  const hashedPassword = await bcrypt.hash(newPassword, 12);
  await runWithTenantDb(resolved.targetDbName, async () => {
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword, plainPassword: null, resetOtp: null, resetOtpExp: null },
    });
  });

  successResponse(res, null, 'Password reset successful');
};

export const getMe = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    include: {
      student: { include: { class: true } },
      teacher: { include: { homeRoomClass: true } },
    },
  });
  if (!user) return next(createError('User not found', 404));

  const { password: _p, refreshToken: _rt, resetOtp: _o, resetOtpExp: _e, ...safeUser } = user as any;
  const { tenant } = await resolveUserTenant(user.id, req.user?.schoolId);
  if (tenant) {
    safeUser.tenant = tenant;
    await enforceTenantEntitlements(tenant, req.user?.dbName || null).catch(() => {});
  }
  successResponse(res, safeUser, 'Profile fetched');
};

export const changePassword = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { oldPassword, newPassword } = req.body;

  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) return next(createError('User not found', 404));

  const isMatch = await bcrypt.compare(oldPassword, user.password);
  if (!isMatch) return next(createError('Old password is incorrect', 400));

  const hashedPassword = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({ where: { id: user.id }, data: { password: hashedPassword } });

  successResponse(res, null, 'Password changed successfully');
};

export const updateProfile = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { photoUrl, email, name, phone, qualification, joiningDate } = req.body;

  if (Object.keys(req.body).length === 0) return next(createError('Nothing to update', 400));

  const updateData: any = {};
  if (photoUrl !== undefined) updateData.photoUrl = photoUrl;
  if (email !== undefined && String(email).trim()) updateData.email = String(email).trim();
  if (name !== undefined && String(name).trim()) updateData.name = String(name).trim();
  if (phone !== undefined) updateData.phone = phone ? String(phone).trim() : null;

  const currentUser = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!currentUser) return next(createError('User not found', 404));

  if (currentUser.role === 'TEACHER' && (qualification !== undefined || joiningDate !== undefined)) {
    const teacherUpdate: any = {};
    if (qualification !== undefined) teacherUpdate.qualification = qualification;
    if (joiningDate !== undefined) teacherUpdate.joiningDate = joiningDate ? new Date(joiningDate) : null;

    await prisma.teacher.update({
      where: { userId: currentUser.id },
      data: teacherUpdate,
    });
  }

  const user = await prisma.user.update({
    where: { id: req.user!.id },
    data: updateData,
    include: {
      student: { include: { class: true } },
      teacher: { include: { homeRoomClass: true } },
    },
  });

  const { password: _p, refreshToken: _rt, resetOtp: _o, resetOtpExp: _e, ...safeUser } = user as any;
  successResponse(res, safeUser, 'Profile updated successfully');
};
