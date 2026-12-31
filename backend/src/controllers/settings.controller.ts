import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { masterPrisma, prisma, tenantStorage } from '../utils/prisma';
import { invalidateTenantRoutingCache } from '../middlewares/tenantContext';
import { successResponse } from '../utils/response';
import { SCHOOL_NAME } from '../config/branding';

export const getSettings = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    let settings: any = await prisma.schoolSettings.findFirst();
    if (!settings) {
      let resolvedName = SCHOOL_NAME;
      let resolvedAddress: string | null = null;
      let resolvedPhone: string | null = null;
      let resolvedEmail: string | null = null;
      let resolvedLogo: string | null = null;
      const schoolId = req.user?.schoolId || tenantStorage.getStore()?.schoolId;
      if (schoolId) {
        const sRows = (await masterPrisma.$queryRawUnsafe(
          `SELECT "schoolName", "city", "state", "contactPhone", "contactEmail", "logoUrl" FROM "SaasSchool" WHERE "id" = $1 LIMIT 1`,
          schoolId
        ).catch(() => [])) as any[];
        if (sRows?.[0]) {
          resolvedName = sRows[0].schoolName || resolvedName;
          resolvedAddress = [sRows[0].city, sRows[0].state].filter(Boolean).join(', ') || null;
          resolvedPhone = sRows[0].contactPhone || null;
          resolvedEmail = sRows[0].contactEmail || null;
          resolvedLogo = sRows[0].logoUrl || null;
        }
      }
      settings = await prisma.schoolSettings.create({
        data: {
          schoolName: resolvedName,
          address: resolvedAddress,
          phone: resolvedPhone,
          email: resolvedEmail,
          logoUrl: resolvedLogo,
          currentYear: '2026-2027'
        }
      });
    }

    // Safely parse extra exam settings if stored as JSON in website
    let extraExamConfig = {};
    if (settings.website && typeof settings.website === 'string' && settings.website.startsWith('{')) {
      try {
        extraExamConfig = JSON.parse(settings.website);
      } catch (e) {}
    }

    const merged = {
      ...settings,
      schoolSubtitle: (extraExamConfig as any).schoolSubtitle || '(IIT-JEE / NEET Foundation – Olympiads)',
      examPassMarks: (extraExamConfig as any).examPassMarks ?? 35,
      examGraceMarks: (extraExamConfig as any).examGraceMarks ?? 5,
      examShowRank: (extraExamConfig as any).examShowRank ?? true,
      examStrictModeration: (extraExamConfig as any).examStrictModeration ?? false,
      examDefaultTiming: (extraExamConfig as any).examDefaultTiming || '09:30 AM - 12:30 PM',
      examShowStudentPhoto: (extraExamConfig as any).examShowStudentPhoto ?? true,
      realWebsite: (extraExamConfig as any).realWebsite || ''
    };

    successResponse(res, merged, 'School settings fetched successfully');
  } catch (error) {
    next(error);
  }
};

export const updateSettings = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { 
      schoolName, address, phone, email, website, logoUrl, principalSignatureUrl, teacherSignatureUrl, currentYear, 
      examGradingSystem, examAutoPublish, examSendSms, examShowGradesOnAdmitCard, examAdmitCardInstructions, 
      bankName, bankAccountNumber, bankIfsc, upiId,
      // Extra Exam Settings
      schoolSubtitle, examPassMarks, examGraceMarks, examShowRank, examStrictModeration, examDefaultTiming, examShowStudentPhoto
    } = req.body;
    
    let settings = await prisma.schoolSettings.findFirst();

    let qrCodeUrl = settings?.qrCodeUrl;
    if (req.file) {
      qrCodeUrl = `/uploads/${req.file.filename}`;
    }

    const parseBool = (val: any, defaultVal: boolean) => {
      if (val === 'true' || val === true) return true;
      if (val === 'false' || val === false) return false;
      return defaultVal;
    };

    // Pack extra exam settings safely into JSON stored in website column
    let prevConfig: any = {};
    if (settings?.website && typeof settings.website === 'string' && settings.website.startsWith('{')) {
      try {
        prevConfig = JSON.parse(settings.website);
      } catch (e) {}
    }

    const extraConfig = {
      schoolSubtitle: schoolSubtitle !== undefined ? schoolSubtitle : (prevConfig.schoolSubtitle || '(IIT-JEE / NEET Foundation – Olympiads)'),
      examPassMarks: examPassMarks !== undefined ? Number(examPassMarks) : (prevConfig.examPassMarks ?? 35),
      examGraceMarks: examGraceMarks !== undefined ? Number(examGraceMarks) : (prevConfig.examGraceMarks ?? 5),
      examShowRank: examShowRank !== undefined ? parseBool(examShowRank, true) : (prevConfig.examShowRank ?? true),
      examStrictModeration: examStrictModeration !== undefined ? parseBool(examStrictModeration, false) : (prevConfig.examStrictModeration ?? false),
      examDefaultTiming: examDefaultTiming !== undefined ? examDefaultTiming : (prevConfig.examDefaultTiming || '09:30 AM - 12:30 PM'),
      examShowStudentPhoto: examShowStudentPhoto !== undefined ? parseBool(examShowStudentPhoto, true) : (prevConfig.examShowStudentPhoto ?? true),
      realWebsite: (website && !website.startsWith('{')) ? website : (prevConfig.realWebsite || '')
    };

    const dataPayload = { 
      schoolName: schoolName !== undefined ? schoolName : settings?.schoolName, 
      address: address !== undefined ? address : settings?.address, 
      phone: phone !== undefined ? phone : settings?.phone, 
      email: email !== undefined ? email : settings?.email, 
      website: JSON.stringify(extraConfig), 
      logoUrl: logoUrl !== undefined ? logoUrl : settings?.logoUrl, 
      principalSignatureUrl: principalSignatureUrl !== undefined ? principalSignatureUrl : settings?.principalSignatureUrl, 
      teacherSignatureUrl: teacherSignatureUrl !== undefined ? teacherSignatureUrl : settings?.teacherSignatureUrl, 
      currentYear: currentYear !== undefined ? currentYear : settings?.currentYear, 
      examGradingSystem: examGradingSystem !== undefined ? examGradingSystem : settings?.examGradingSystem, 
      examAutoPublish: examAutoPublish !== undefined ? parseBool(examAutoPublish, settings?.examAutoPublish ?? false) : settings?.examAutoPublish, 
      examSendSms: examSendSms !== undefined ? parseBool(examSendSms, settings?.examSendSms ?? true) : settings?.examSendSms, 
      examShowGradesOnAdmitCard: examShowGradesOnAdmitCard !== undefined ? parseBool(examShowGradesOnAdmitCard, settings?.examShowGradesOnAdmitCard ?? false) : settings?.examShowGradesOnAdmitCard, 
      examAdmitCardInstructions: examAdmitCardInstructions !== undefined ? examAdmitCardInstructions : settings?.examAdmitCardInstructions,
      bankName: bankName !== undefined ? bankName : settings?.bankName, 
      bankAccountNumber: bankAccountNumber !== undefined ? bankAccountNumber : settings?.bankAccountNumber, 
      bankIfsc: bankIfsc !== undefined ? bankIfsc : settings?.bankIfsc, 
      upiId: upiId !== undefined ? upiId : settings?.upiId, 
      qrCodeUrl
    };

    let updatedSettings: any;
    if (!settings) {
      updatedSettings = await prisma.schoolSettings.create({
        data: dataPayload
      });
    } else {
      updatedSettings = await prisma.schoolSettings.update({
        where: { id: settings.id },
        data: dataPayload
      });
    }

    if (req.user?.schoolId && logoUrl !== undefined) {
      await masterPrisma
        .$executeRawUnsafe(
          `UPDATE "SaasSchool" SET "logoUrl" = $1, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $2`,
          String(logoUrl || '').trim(),
          req.user.schoolId
        )
        .catch(() => {});
      invalidateTenantRoutingCache();
    }

    const responseData = {
      ...updatedSettings,
      ...extraConfig
    };

    successResponse(res, responseData, 'School settings updated successfully');
  } catch (error) {
    next(error);
  }
};

export const getAcademicYears = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const classes = await prisma.class.findMany({
      select: { academicYear: true },
      distinct: ['academicYear']
    });
    const years = classes.map(c => c.academicYear);
    if (years.length === 0) {
      years.push('2026-2027');
    }
    successResponse(res, years, 'Academic years fetched successfully');
  } catch (error) {
    next(error);
  }
};

async function ensureDashboardConfigTable(): Promise<void> {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "DashboardModuleConfig" (
      "id" TEXT PRIMARY KEY DEFAULT 'default',
      "modulesJson" JSONB NOT NULL DEFAULT '[]'::jsonb,
      "updatedBy" TEXT,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

export const getDashboardModules = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureDashboardConfigTable();
    const rows = (await prisma.$queryRawUnsafe(
      `SELECT "modulesJson", "updatedAt" FROM "DashboardModuleConfig" WHERE "id" = 'default' LIMIT 1`
    )) as Array<{ modulesJson: any; updatedAt: Date }>;

    const modules = rows?.[0]?.modulesJson ?? null;
    successResponse(
      res,
      { modules: Array.isArray(modules) && modules.length > 0 ? modules : null },
      'Dashboard modules fetched successfully'
    );
  } catch (error) {
    next(error);
  }
};

export const updateDashboardModules = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawModules = req.body?.modules;
    if (!Array.isArray(rawModules) || rawModules.length === 0) {
      res.status(400).json({ success: false, message: 'At least one dashboard module must be selected' });
      return;
    }

    const sanitized = rawModules
      .filter((m: any) => m && typeof m.slug === 'string' && typeof m.label === 'string' && typeof m.link === 'string')
      .map((m: any) => ({
        slug: String(m.slug).trim().slice(0, 80),
        label: String(m.label).trim().slice(0, 60),
        link: String(m.link).trim().slice(0, 200),
        image: typeof m.image === 'string' ? m.image.trim().slice(0, 300) : '',
        customIconUrl: typeof m.customIconUrl === 'string' ? m.customIconUrl.trim().slice(0, 100000) : '',
        bg: typeof m.bg === 'string' ? m.bg.trim().slice(0, 200) : '',
        category: typeof m.category === 'string' ? m.category.trim().slice(0, 60) : 'Custom',
        isSubModule: Boolean(m.isSubModule),
      }));

    if (sanitized.length === 0) {
      res.status(400).json({ success: false, message: 'Invalid dashboard module list' });
      return;
    }

    await ensureDashboardConfigTable();
    const updatedBy = req.user?.email || req.user?.id || 'ADMIN';
    await prisma.$executeRawUnsafe(
      `INSERT INTO "DashboardModuleConfig" ("id", "modulesJson", "updatedBy", "updatedAt")
       VALUES ('default', $1::jsonb, $2, CURRENT_TIMESTAMP)
       ON CONFLICT ("id")
       DO UPDATE SET "modulesJson" = EXCLUDED."modulesJson", "updatedBy" = EXCLUDED."updatedBy", "updatedAt" = CURRENT_TIMESTAMP`,
      JSON.stringify(sanitized),
      String(updatedBy)
    );

    successResponse(res, { modules: sanitized }, 'Dashboard modules saved successfully');
  } catch (error) {
    next(error);
  }
};

export const resetDashboardModules = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureDashboardConfigTable();
    await prisma.$executeRawUnsafe(`DELETE FROM "DashboardModuleConfig" WHERE "id" = 'default'`);
    successResponse(res, { modules: null }, 'Dashboard modules reset to default');
  } catch (error) {
    next(error);
  }
};

/* =========================================================================
   APP MODULE ICONS (Mobile app home tiles — per role/scope)
   Scope ids: student | teacher | admin | super_admin | security | front_office | accountant
   ========================================================================= */
const APP_MODULE_SCOPES = [
  'student',
  'teacher',
  'admin',
  'super_admin',
  'security',
  'front_office',
  'accountant',
];

async function ensureAppModuleConfigTable(): Promise<void> {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "AppModuleConfig" (
      "id" TEXT PRIMARY KEY,
      "modulesJson" JSONB NOT NULL DEFAULT '[]'::jsonb,
      "updatedBy" TEXT,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

function normalizeAppScope(raw: unknown): string {
  const scope = String(raw ?? 'student').trim().toLowerCase();
  return APP_MODULE_SCOPES.includes(scope) ? scope : 'student';
}

export const getAppModules = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const scope = normalizeAppScope(req.query?.scope);
    await ensureAppModuleConfigTable();
    const rows = (await prisma.$queryRawUnsafe(
      `SELECT "modulesJson", "updatedAt" FROM "AppModuleConfig" WHERE "id" = $1 LIMIT 1`,
      scope
    )) as Array<{ modulesJson: any; updatedAt: Date }>;

    const modules = rows?.[0]?.modulesJson ?? null;
    successResponse(
      res,
      { scope, modules: Array.isArray(modules) && modules.length > 0 ? modules : null },
      'App modules fetched successfully'
    );
  } catch (error) {
    next(error);
  }
};

export const updateAppModules = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const scope = normalizeAppScope(req.body?.scope ?? req.query?.scope);
    const rawModules = req.body?.modules;
    if (!Array.isArray(rawModules) || rawModules.length === 0) {
      res.status(400).json({ success: false, message: 'At least one app module must be selected' });
      return;
    }

    const sanitized = rawModules
      .filter((m: any) => m && typeof m.slug === 'string' && typeof m.label === 'string')
      .map((m: any) => ({
        slug: String(m.slug).trim().slice(0, 80),
        label: String(m.label).trim().slice(0, 60),
        subtitle: typeof m.subtitle === 'string' ? m.subtitle.trim().slice(0, 80) : '',
        link: typeof m.link === 'string' ? m.link.trim().slice(0, 200) : '',
        image: typeof m.image === 'string' ? m.image.trim().slice(0, 300) : '',
        customIconUrl: typeof m.customIconUrl === 'string' ? m.customIconUrl.trim().slice(0, 100000) : '',
        bg: typeof m.bg === 'string' ? m.bg.trim().slice(0, 200) : '',
        category: typeof m.category === 'string' ? m.category.trim().slice(0, 60) : 'Custom',
      }));

    if (sanitized.length === 0) {
      res.status(400).json({ success: false, message: 'Invalid app module list' });
      return;
    }

    await ensureAppModuleConfigTable();
    const updatedBy = req.user?.email || req.user?.id || 'ADMIN';
    await prisma.$executeRawUnsafe(
      `INSERT INTO "AppModuleConfig" ("id", "modulesJson", "updatedBy", "updatedAt")
       VALUES ($1, $2::jsonb, $3, CURRENT_TIMESTAMP)
       ON CONFLICT ("id")
       DO UPDATE SET "modulesJson" = EXCLUDED."modulesJson", "updatedBy" = EXCLUDED."updatedBy", "updatedAt" = CURRENT_TIMESTAMP`,
      scope,
      JSON.stringify(sanitized),
      String(updatedBy)
    );

    successResponse(res, { scope, modules: sanitized }, 'App modules saved successfully');
  } catch (error) {
    next(error);
  }
};

export const resetAppModules = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const scope = normalizeAppScope(req.query?.scope ?? req.body?.scope);
    await ensureAppModuleConfigTable();
    await prisma.$executeRawUnsafe(`DELETE FROM "AppModuleConfig" WHERE "id" = $1`, scope);
    successResponse(res, { scope, modules: null }, 'App modules reset to default');
  } catch (error) {
    next(error);
  }
};

async function ensureExamCardsConfigTable(): Promise<void> {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "ExamHubCardConfig" (
      "id" TEXT PRIMARY KEY DEFAULT 'default',
      "cardsJson" JSONB NOT NULL DEFAULT '[]'::jsonb,
      "updatedBy" TEXT,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

export const getExamHubCards = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureExamCardsConfigTable();
    const rows = (await prisma.$queryRawUnsafe(
      `SELECT "cardsJson", "updatedAt" FROM "ExamHubCardConfig" WHERE "id" = 'default' LIMIT 1`
    )) as Array<{ cardsJson: any; updatedAt: Date }>;

    const cards = rows?.[0]?.cardsJson ?? null;
    successResponse(
      res,
      { cards: Array.isArray(cards) ? cards : null },
      'Exam Hub card customizations fetched successfully'
    );
  } catch (error) {
    next(error);
  }
};

export const updateExamHubCards = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawCards = req.body?.cards;
    if (!Array.isArray(rawCards)) {
      res.status(400).json({ success: false, message: 'Invalid cards payload' });
      return;
    }

    const sanitized = rawCards
      .filter((c: any) => c && typeof c.key === 'string')
      .map((c: any) => ({
        key: String(c.key).trim().slice(0, 80),
        customImageUrl: typeof c.customImageUrl === 'string' ? c.customImageUrl.trim().slice(0, 100000) : '',
        showBadge: Boolean(c.showBadge),
      }));

    await ensureExamCardsConfigTable();
    const updatedBy = req.user?.email || req.user?.id || 'ADMIN';
    await prisma.$executeRawUnsafe(
      `INSERT INTO "ExamHubCardConfig" ("id", "cardsJson", "updatedBy", "updatedAt")
       VALUES ('default', $1::jsonb, $2, CURRENT_TIMESTAMP)
       ON CONFLICT ("id")
       DO UPDATE SET "cardsJson" = EXCLUDED."cardsJson", "updatedBy" = EXCLUDED."updatedBy", "updatedAt" = CURRENT_TIMESTAMP`,
      JSON.stringify(sanitized),
      String(updatedBy)
    );

    successResponse(res, { cards: sanitized }, 'Exam Hub card designs saved successfully');
  } catch (error) {
    next(error);
  }
};

export const resetExamHubCards = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureExamCardsConfigTable();
    await prisma.$executeRawUnsafe(`DELETE FROM "ExamHubCardConfig" WHERE "id" = 'default'`);
    successResponse(res, { cards: null }, 'Exam Hub cards reset to default');
  } catch (error) {
    next(error);
  }
};

const VALID_VISUAL_SCOPES = new Set([
  'sidebar',
  'finance-hub',
  'question-bank',
  'online-exams',
  'office-tools',
  'transport',
  'hostel',
  'hr-hub',
  'reports-hub',
  'teacher-dashboard',
  'student-dashboard',
]);

async function ensureModuleVisualsTable(): Promise<void> {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "GlobalModuleVisualConfig" (
      "scope" TEXT PRIMARY KEY,
      "itemsJson" JSONB NOT NULL DEFAULT '[]'::jsonb,
      "updatedBy" TEXT,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

export const getGlobalVisuals = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureModuleVisualsTable();
    const scopeParam = typeof req.query?.scope === 'string' ? req.query.scope.trim().toLowerCase() : '';
    if (scopeParam) {
      if (!VALID_VISUAL_SCOPES.has(scopeParam)) {
        res.status(400).json({ success: false, message: 'Invalid visual scope' });
        return;
      }
      const rows = (await prisma.$queryRawUnsafe(
        `SELECT "itemsJson" FROM "GlobalModuleVisualConfig" WHERE "scope" = $1 LIMIT 1`,
        scopeParam
      )) as Array<{ itemsJson: any }>;
      const items = rows?.[0]?.itemsJson ?? [];
      successResponse(
        res,
        { scope: scopeParam, items: Array.isArray(items) ? items : [] },
        'Module visuals fetched successfully'
      );
      return;
    }

    const rows = (await prisma.$queryRawUnsafe(
      `SELECT "scope", "itemsJson" FROM "GlobalModuleVisualConfig"`
    )) as Array<{ scope: string; itemsJson: any }>;

    const visuals: Record<string, any[]> = {};
    for (const row of rows || []) {
      if (row?.scope && Array.isArray(row.itemsJson)) {
        visuals[row.scope] = row.itemsJson;
      }
    }

    successResponse(res, { visuals }, 'Global module visuals fetched successfully');
  } catch (error) {
    next(error);
  }
};

export const updateGlobalVisuals = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const scope = String(req.params.scope || '').trim().toLowerCase().slice(0, 60);
    if (!VALID_VISUAL_SCOPES.has(scope)) {
      res.status(400).json({ success: false, message: 'Invalid visual scope' });
      return;
    }

    const rawItems = req.body?.items;
    if (!Array.isArray(rawItems)) {
      res.status(400).json({ success: false, message: 'Invalid visuals items payload' });
      return;
    }

    const sanitized = rawItems
      .filter((item: any) => item && typeof item.key === 'string' && item.key.trim() !== '')
      .map((item: any) => ({
        key: String(item.key).trim().slice(0, 80),
        customImageUrl:
          typeof item.customImageUrl === 'string' ? item.customImageUrl.trim().slice(0, 100000) : '',
        showBadge: Boolean(item.showBadge),
        displayMode: item.displayMode === 'icon-only' ? 'icon-only' : 'full-card',
      }))
      .filter((item) => item.customImageUrl !== '');

    await ensureModuleVisualsTable();
    const updatedBy = req.user?.email || req.user?.id || 'ADMIN';
    await prisma.$executeRawUnsafe(
      `INSERT INTO "GlobalModuleVisualConfig" ("scope", "itemsJson", "updatedBy", "updatedAt")
       VALUES ($1, $2::jsonb, $3, CURRENT_TIMESTAMP)
       ON CONFLICT ("scope")
       DO UPDATE SET "itemsJson" = EXCLUDED."itemsJson", "updatedBy" = EXCLUDED."updatedBy", "updatedAt" = CURRENT_TIMESTAMP`,
      scope,
      JSON.stringify(sanitized),
      String(updatedBy)
    );

    successResponse(res, { scope, items: sanitized }, 'Module visuals saved successfully');
  } catch (error) {
    next(error);
  }
};

export const resetGlobalVisuals = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const scope = String(req.params.scope || '').trim().toLowerCase().slice(0, 60);
    if (!VALID_VISUAL_SCOPES.has(scope)) {
      res.status(400).json({ success: false, message: 'Invalid visual scope' });
      return;
    }
    await ensureModuleVisualsTable();
    await prisma.$executeRawUnsafe(`DELETE FROM "GlobalModuleVisualConfig" WHERE "scope" = $1`, scope);
    successResponse(res, { scope, items: [] }, 'Module visuals reset to default');
  } catch (error) {
    next(error);
  }
};
