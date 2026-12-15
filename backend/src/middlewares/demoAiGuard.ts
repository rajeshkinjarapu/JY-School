import { NextFunction, Response } from 'express';
import { AuthRequest } from './auth';
import { masterPrisma, tenantStorage } from '../utils/prisma';

/**
 * Blocks AI generation/extraction endpoints when the active tenant is the Live Demo Sandbox (DEMO)
 * so public demo visitors cannot consume paid LLM API credits.
 */
export async function blockAiForDemoTenant(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const schoolId = req.user?.schoolId || tenantStorage.getStore()?.schoolId || null;
    const dbName = req.user?.dbName || tenantStorage.getStore()?.dbName || null;

    if (
      schoolId === 'sch-demo-showcase' ||
      (typeof dbName === 'string' && dbName.toLowerCase().includes('demo'))
    ) {
      return res.status(403).json({
        success: false,
        code: 'DEMO_AI_DISABLED',
        message: 'AI Question Paper features are disabled in the Live Demo Sandbox. Contact us for a full school license.',
      });
    }

    if (schoolId) {
      const rows = (await masterPrisma.$queryRawUnsafe(
        `SELECT "schoolCode" FROM "SaasSchool" WHERE "id" = $1 LIMIT 1`,
        schoolId
      )) as Array<{ schoolCode?: string }>;
      if (String(rows?.[0]?.schoolCode || '').toUpperCase() === 'DEMO') {
        return res.status(403).json({
          success: false,
          code: 'DEMO_AI_DISABLED',
          message: 'AI Question Paper features are disabled in the Live Demo Sandbox. Contact us for a full school license.',
        });
      }
    }

    return next();
  } catch {
    return next();
  }
}
