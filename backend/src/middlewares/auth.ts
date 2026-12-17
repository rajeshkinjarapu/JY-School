import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { createError } from './errorHandler';
import { Role } from '../types/enums';
import { getRbacMatrix, resolveModuleFromBaseUrl, RbacRole } from '../utils/rbac';
import { masterPrisma, tenantStorage } from '../utils/prisma';
import { checkTenantAccess, isPrimarySchoolId } from './tenantContext';
import { ensureSaasTables } from '../utils/ensureSaasTables';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: Role;
    name: string;
    schoolId?: string | null;
    dbName?: string | null;
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  let token = '';
  const authHeader = req.headers.authorization;
  
  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.query.token && typeof req.query.token === 'string') {
    token = req.query.token;
  }

  if (!token) {
    return next(createError('No token provided', 401));
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'RajeshSecretKey_12345!@#') as {
      id: string;
      email: string;
      role: Role;
      name: string;
      schoolId?: string | null;
      dbName?: string | null;
    };

    const resolvedDbName = decoded.dbName || null;
    const resolvedSchoolId = decoded.schoolId || null;

    // Enforce live tenant suspension / trial or subscription expiry on active client tokens
    const requestUrl = req.originalUrl || req.url || '';
    if (
      (resolvedDbName || resolvedSchoolId) &&
      !requestUrl.startsWith('/api/auth/logout') &&
      !requestUrl.startsWith('/api/saas')
    ) {
      const access = await checkTenantAccess(resolvedSchoolId, resolvedDbName);
      if (!access.allowed) {
        res.status(403).json({
          success: false,
          message: access.message,
          code: access.code,
          schoolCode: access.schoolCode,
        });
        return;
      }
    }

    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      name: decoded.name,
      schoolId: resolvedSchoolId,
      dbName: resolvedDbName,
    };

    const activeStore = tenantStorage.getStore();
    if (activeStore) {
      activeStore.dbName = resolvedDbName;
      activeStore.schoolId = resolvedSchoolId;
      next();
    } else {
      tenantStorage.run({ dbName: resolvedDbName, schoolId: resolvedSchoolId }, () => next());
    }
  } catch {
    return next(createError('Invalid or expired token', 401));
  }
};

const MANAGED_STAFF_ROLES: RbacRole[] = ['ADMIN', 'ACCOUNTANT', 'TEACHER', 'TRANSPORT_MANAGER', 'SECURITY', 'FRONT_OFFICE'];

export const requirePlatformOwner = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  if (!req.user) {
    return next(createError('Unauthorized', 401));
  }

  const roleUpper = String(req.user.role || '').toUpperCase();
  if (roleUpper !== 'SUPER_ADMIN' && roleUpper !== 'GROUP_CHAIRMAN') {
    return next(createError('Access denied. Only authorized SaaS Platform Owners can access the SaaS Control Plane.', 403));
  }

  // Reject client-school users even if their tenant token has SUPER_ADMIN/GROUP_CHAIRMAN role
  if (req.user.dbName) {
    return next(createError('Access denied. Client school accounts cannot access the SaaS Control Plane.', 403));
  }

  try {
    await ensureSaasTables();

    if (req.user.schoolId && !(await isPrimarySchoolId(req.user.schoolId))) {
      return next(createError('Access denied. Client school accounts cannot access the SaaS Control Plane.', 403));
    }

    const rows = (await masterPrisma.$queryRawUnsafe(
      `SELECT id, role, "isActive", "schoolId" FROM "User" WHERE id = $1 LIMIT 1`,
      req.user.id
    )) as Array<{ id: string; role: string; isActive: boolean; schoolId?: string | null }>;
    const masterUser = rows[0];
    const masterRole = String(masterUser?.role || '').toUpperCase();
    const isMasterPrimary =
      Boolean(masterUser && masterUser.isActive) &&
      (masterRole === 'SUPER_ADMIN' || masterRole === 'GROUP_CHAIRMAN') &&
      (!masterUser?.schoolId || (await isPrimarySchoolId(masterUser.schoolId)));

    if (!isMasterPrimary) {
      return next(createError('Access denied. Only authorized SaaS Platform Owners can access the SaaS Control Plane.', 403));
    }

    next();
  } catch (err) {
    console.error('requirePlatformOwner error:', err);
    return next(createError('Failed to verify SaaS Platform Owner permissions', 403));
  }
};

export const authorize = (...roles: Role[]) => {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(createError('You do not have permission to perform this action', 403));
    }

    const userRole = req.user.role;
    if (userRole === 'SUPER_ADMIN') {
      next();
      return;
    }

    // Enforce route-level role requirement BEFORE RBAC module checks so TEACHER/staff
    // cannot bypass ADMIN-only endpoints (e.g., DELETE students, export credentials, exams CRUD).
    if (roles.length > 0 && !roles.includes(userRole)) {
      return next(createError('You do not have permission to perform this action', 403));
    }

    const moduleKey = resolveModuleFromBaseUrl(req.baseUrl);
    if (moduleKey && MANAGED_STAFF_ROLES.includes(userRole as RbacRole)) {
      getRbacMatrix()
        .then((matrix) => {
          const level = matrix[moduleKey]?.[userRole as RbacRole];
          if (level === 'None') {
            return next(createError('Access to this module has been disabled for your role', 403));
          }
          if (level === 'View') {
            if (req.method === 'GET' || req.method === 'HEAD') {
              next();
              return;
            }
            return next(createError(`Read-only permission configured for ${userRole} in this module`, 403));
          }
          next();
        })
        .catch(() => {
          next();
        });
      return;
    }

    next();
  };
};
