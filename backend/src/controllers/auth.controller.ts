import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { AuthRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { prisma } from '../utils/prisma';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { sendOtpEmail, sendWelcomeEmail, sendResetLinkEmail } from '../utils/email';
import crypto from 'crypto';
import { successResponse } from '../utils/response';
import { generateRollNo, generateEmployeeId, generateOtp } from '../utils/helpers';
import { Role } from '../types/enums';
import { sendSMS } from '../utils/sms';
import { ensureSaasTables, computeTenantLifecycle } from '../utils/ensureSaasTables';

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
    trialEndsAt: string | null;
    subscriptionEndsAt: string | null;
    daysRemaining: number | null;
    isExpired: boolean;
    isExpiringSoon: boolean;
    expiryDate: string | null;
  } | null;
}

function formatTenantPayload(row: any): ResolvedTenantResult['tenant'] {
  if (!row || !row.id) return null;
  const lifecycle = computeTenantLifecycle(row);
  return {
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
    trialEndsAt: row.trialEndsAt ? new Date(row.trialEndsAt).toISOString() : null,
    subscriptionEndsAt: row.subscriptionEndsAt ? new Date(row.subscriptionEndsAt).toISOString() : null,
    ...lifecycle,
  };
}

async function resolveUserTenant(userId: string): Promise<ResolvedTenantResult> {
  try {
    await ensureSaasTables();
    const rows = (await prisma.$queryRawUnsafe(
      `SELECT u."schoolId" AS "userSchoolId",
              s."id", s."schoolCode", s."schoolName", s."tagline", s."boardType",
              s."city", s."state", s."logoUrl", s."customDomain", s."status", s."planCode", s."isPrimary",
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

  const tokenPayload = { id: user.id, email: user.email, role: user.role as Role, name: user.name };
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

  if (!emailOrId || !password) return next(createError('Email / mobile / Student ID and password are required', 400));

  const searchTerm = emailOrId;
  let user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: searchTerm },
        { student: { rollNo: searchTerm } },
        { teacher: { employeeId: searchTerm } },
      ],
    },
    include: {
      student: { include: { class: true } },
      teacher: { include: { homeRoomClass: true } },
    },
  });

  // If not found by email or ID, try phone, prioritizing TEACHER/ADMIN over STUDENT
  if (!user) {
    user = await prisma.user.findFirst({
      where: { phone: searchTerm, role: { not: 'STUDENT' } },
      include: {
        student: { include: { class: true } },
        teacher: { include: { homeRoomClass: true } },
      },
    });
  }

  // Fallback to any user with that phone
  if (!user) {
    user = await prisma.user.findFirst({
      where: { phone: searchTerm },
      include: {
        student: { include: { class: true } },
        teacher: { include: { homeRoomClass: true } },
      },
    });
  }

  if (!user || !user.isActive) return next(createError('Invalid credentials', 401));

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return next(createError('Invalid credentials', 401));

  // SaaS Phase 2 + Dedicated SaaS Owner Portal verification
  const portalMode = req.body.portalMode === 'saas' ? 'saas' : 'school';
  const rawSchoolCode =
    typeof req.body.schoolCode === 'string'
      ? req.body.schoolCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
      : '';

  const { userSchoolId, tenant: linkedTenant } = await resolveUserTenant(user.id);
  let activeTenant = linkedTenant;

  if (portalMode === 'saas') {
    const roleUpper = String(user.role || '').toUpperCase();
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
  }

  if (rawSchoolCode) {
    await ensureSaasTables().catch(() => {});
    const schoolRows = (await prisma.$queryRawUnsafe(
      `SELECT "id", "schoolCode", "schoolName", "tagline", "boardType", "city", "state", "logoUrl", "status", "planCode", "isPrimary", "trialEndsAt", "subscriptionEndsAt"
       FROM "SaasSchool"
       WHERE UPPER("schoolCode") = $1
       LIMIT 1`,
      rawSchoolCode
    )) as any[];

    if (!schoolRows || schoolRows.length === 0) {
      return next(createError(`Invalid School Code "${rawSchoolCode}". Please check with your administrator.`, 404));
    }

    const requestedSchool = schoolRows[0];
    const requestedLifecycle = computeTenantLifecycle(requestedSchool);

    if (requestedSchool.status === 'SUSPENDED' && !requestedSchool.isPrimary) {
      return next(
        createError(
          `${requestedSchool.schoolName} subscription is currently suspended. Please contact your School Admin.`,
          403
        )
      );
    }

    if (requestedLifecycle.isExpired && !requestedSchool.isPrimary) {
      const expiredLabel = requestedSchool.status === 'TRIAL' ? '14-day free trial' : 'subscription';
      return next(
        createError(
          `Your ${expiredLabel} for ${requestedSchool.schoolName} has expired. Please renew your plan to continue.`,
          403
        )
      );
    }

    const roleUpper = String(user.role || '').toUpperCase();
    const isGlobalPlatformOwner = (roleUpper === 'SUPER_ADMIN' || roleUpper === 'GROUP_CHAIRMAN') && !userSchoolId;

    if (requestedSchool.isPrimary) {
      if (userSchoolId && userSchoolId !== requestedSchool.id) {
        return next(createError(`This account does not belong to ${requestedSchool.schoolName}.`, 403));
      }
    } else if (!isGlobalPlatformOwner && userSchoolId !== requestedSchool.id) {
      return next(
        createError(
          `This account does not belong to ${requestedSchool.schoolName} (${requestedSchool.schoolCode}).`,
          403
        )
      );
    }

    activeTenant = formatTenantPayload(requestedSchool);
  } else if (linkedTenant && !linkedTenant.isPrimary) {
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

  // OTP section for SUPER_ADMIN is removed based on request

  const tokenPayload = { id: user.id, email: user.email, role: user.role as Role, name: user.name };
  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken(tokenPayload);

  // Check if login is from mobile app
  const client = req.body.client;
  const isMobile = client === 'mobile';

  await prisma.user.update({
    where: { id: user.id },
    data: {
      refreshToken,
      ...(isMobile ? { isAppInstalled: true, lastAppLoginAt: new Date() } : {})
    },
  });

  const { password: _p, refreshToken: _rt, resetOtp: _o, resetOtpExp: _e, ...safeUser } = user as any;
  if (activeTenant) {
    safeUser.tenant = activeTenant;
  }
  successResponse(res, { accessToken, refreshToken, user: safeUser }, 'Login successful');
};



export const refreshToken = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { refreshToken: token } = req.body;
  if (!token) return next(createError('Refresh token required', 400));

  let decoded: { id: string; email: string; role: Role; name: string };
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    return next(createError('Invalid refresh token', 401));
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.id } });
  if (!user || user.refreshToken !== token) return next(createError('Invalid refresh token', 401));

  const accessToken = generateAccessToken({ id: user.id, email: user.email, role: user.role as Role, name: user.name });
  successResponse(res, { accessToken }, 'Token refreshed');
};

export const logout = async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.user?.id) {
    await prisma.user.update({ where: { id: req.user.id }, data: { refreshToken: null } });
  }
  successResponse(res, null, 'Logged out successfully');
};

export const forgotPassword = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { email } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return next(createError('No user found with this email', 404));

  const token = crypto.randomBytes(32).toString('hex');
  const resetOtpExp = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.user.update({ where: { id: user.id }, data: { resetOtp: token, resetOtpExp } });

  const clientUrl = process.env.CLIENT_URL || req.headers.origin || 'http://localhost:5173';
  const resetLink = `${clientUrl}/reset-password?token=${token}&email=${encodeURIComponent(email)}`;

  try {
    await sendResetLinkEmail(email, resetLink, user.name);
  } catch (e) {
    console.error('Reset link email failed:', e);
  }

  successResponse(res, null, 'Reset link sent to your email');
};

export const resetPassword = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { email, token, newPassword } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.resetOtp || !user.resetOtpExp) return next(createError('Invalid password reset request', 400));

  if (user.resetOtp !== token) return next(createError('Invalid or expired token', 400));
  if (user.resetOtpExp < new Date()) return next(createError('Token has expired', 400));

  const hashedPassword = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { password: hashedPassword, resetOtp: null, resetOtpExp: null },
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
  const { tenant } = await resolveUserTenant(user.id);
  if (tenant) {
    safeUser.tenant = tenant;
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
