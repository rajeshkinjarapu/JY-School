import { Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { AuthRequest } from '../middlewares/auth';
import { prisma, getCurrentDbKey } from '../utils/prisma';
import { successResponse } from '../utils/response';
import { createError } from '../middlewares/errorHandler';

const ensuredPayrollDbs = new Set<string>();

async function ensurePayrollSchema(): Promise<void> {
  const dbKey = getCurrentDbKey();
  if (ensuredPayrollDbs.has(dbKey)) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS "StaffSalaryProfile" (
      "id" TEXT PRIMARY KEY,
      "teacherId" TEXT UNIQUE NOT NULL,
      "designation" TEXT DEFAULT 'Teacher',
      "department" TEXT,
      "basicSalary" DOUBLE PRECISION NOT NULL DEFAULT 25000,
      "hra" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "da" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "ta" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "specialAllowance" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "pfDeduction" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "ptDeduction" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "paidLeavesPerMonth" DOUBLE PRECISION NOT NULL DEFAULT 1,
      "bankName" TEXT,
      "accountNumber" TEXT,
      "ifscCode" TEXT,
      "upiId" TEXT,
      "panNumber" TEXT,
      "isConfigured" BOOLEAN NOT NULL DEFAULT true,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "hra" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "da" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "ta" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "specialAllowance" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "bonus" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "pfDeduction" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "ptDeduction" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "advanceDeduction" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "workingDays" DOUBLE PRECISION DEFAULT 30`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "presentDays" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "halfDays" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "approvedLeaveDays" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "absentDays" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "lopDays" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "lopAmount" DOUBLE PRECISION DEFAULT 0`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "paymentMode" TEXT`,
    `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "transactionRef" TEXT`,
  ];
  for (const sql of statements) {
    await prisma.$executeRawUnsafe(sql).catch(() => {});
  }
  ensuredPayrollDbs.add(dbKey);
}

const num = (v: any, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const toIstYmd = (dateVal: Date): string => {
  const iso = dateVal.toISOString();
  return iso.includes('T00:00:00')
    ? iso.split('T')[0]
    : new Date(dateVal.getTime() + 5.5 * 60 * 60 * 1000).toISOString().split('T')[0];
};

async function getProfileMap(): Promise<Record<string, any>> {
  await ensurePayrollSchema();
  const rows: any[] = await prisma
    .$queryRawUnsafe<any[]>(`SELECT * FROM "StaffSalaryProfile"`)
    .catch(() => [] as any[]);
  const map: Record<string, any> = {};
  for (const r of rows || []) {
    map[r.teacherId] = r;
  }
  return map;
}

async function getSalaryExtendedMap(salaryIds: string[]): Promise<Record<string, any>> {
  if (!salaryIds.length) return {};
  await ensurePayrollSchema();
  const rows: any[] = await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT "id", "hra", "da", "ta", "specialAllowance", "bonus", "pfDeduction", "ptDeduction", "advanceDeduction", "workingDays", "presentDays", "halfDays", "approvedLeaveDays", "absentDays", "lopDays", "lopAmount", "paymentMode", "transactionRef" FROM "Salary" WHERE "id" = ANY($1::text[])`,
      salaryIds
    )
    .catch(() => [] as any[]);
  const map: Record<string, any> = {};
  for (const r of rows || []) {
    map[r.id] = r;
  }
  return map;
}

async function saveSalaryExtendedColumns(
  salaryId: string,
  ext: {
    hra?: number;
    da?: number;
    ta?: number;
    specialAllowance?: number;
    bonus?: number;
    pfDeduction?: number;
    ptDeduction?: number;
    advanceDeduction?: number;
    workingDays?: number;
    presentDays?: number;
    halfDays?: number;
    approvedLeaveDays?: number;
    absentDays?: number;
    lopDays?: number;
    lopAmount?: number;
    paymentMode?: string | null;
    transactionRef?: string | null;
  }
): Promise<void> {
  await ensurePayrollSchema();
  await prisma
    .$executeRawUnsafe(
      `UPDATE "Salary" SET
        "hra" = COALESCE($2, "hra", 0),
        "da" = COALESCE($3, "da", 0),
        "ta" = COALESCE($4, "ta", 0),
        "specialAllowance" = COALESCE($5, "specialAllowance", 0),
        "bonus" = COALESCE($6, "bonus", 0),
        "pfDeduction" = COALESCE($7, "pfDeduction", 0),
        "ptDeduction" = COALESCE($8, "ptDeduction", 0),
        "advanceDeduction" = COALESCE($9, "advanceDeduction", 0),
        "workingDays" = COALESCE($10, "workingDays", 30),
        "presentDays" = COALESCE($11, "presentDays", 0),
        "halfDays" = COALESCE($12, "halfDays", 0),
        "approvedLeaveDays" = COALESCE($13, "approvedLeaveDays", 0),
        "absentDays" = COALESCE($14, "absentDays", 0),
        "lopDays" = COALESCE($15, "lopDays", 0),
        "lopAmount" = COALESCE($16, "lopAmount", 0),
        "paymentMode" = CASE WHEN $17::text IS NOT NULL THEN $17::text ELSE "paymentMode" END,
        "transactionRef" = CASE WHEN $18::text IS NOT NULL THEN $18::text ELSE "transactionRef" END
       WHERE "id" = $1`,
      salaryId,
      ext.hra ?? null,
      ext.da ?? null,
      ext.ta ?? null,
      ext.specialAllowance ?? null,
      ext.bonus ?? null,
      ext.pfDeduction ?? null,
      ext.ptDeduction ?? null,
      ext.advanceDeduction ?? null,
      ext.workingDays ?? null,
      ext.presentDays ?? null,
      ext.halfDays ?? null,
      ext.approvedLeaveDays ?? null,
      ext.absentDays ?? null,
      ext.lopDays ?? null,
      ext.lopAmount ?? null,
      ext.paymentMode !== undefined ? ext.paymentMode : null,
      ext.transactionRef !== undefined ? ext.transactionRef : null
    )
    .catch(() => {});
}

async function computeMonthlyPreviewRows(month: number, year: number) {
  await ensurePayrollSchema();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;
  const rangeStart = new Date(Date.UTC(year, month - 1, 1) - 12 * 60 * 60 * 1000);
  const rangeEnd = new Date(Date.UTC(year, month, 1) + 12 * 60 * 60 * 1000);
  const monthStartDay = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
  const monthEndDay = new Date(Date.UTC(year, month - 1, daysInMonth, 23, 59, 59));

  const [teachers, profileMap, attendances, approvedLeaves, existingSalaries] = await Promise.all([
    prisma.teacher.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, photoUrl: true, phone: true } },
      },
      orderBy: { employeeId: 'asc' },
    }),
    getProfileMap(),
    prisma.teacherAttendance.findMany({
      where: { date: { gte: rangeStart, lt: rangeEnd } },
    }),
    prisma.leaveRequest.findMany({
      where: {
        status: 'APPROVED',
        startDate: { lte: monthEndDay },
      },
    }),
    prisma.salary.findMany({
      where: { month, year },
    }),
  ]);

  const existingByTeacher: Record<string, any> = {};
  existingSalaries.forEach((s) => {
    existingByTeacher[s.teacherId] = s;
  });

  // Group attendance per teacher safely in IST YYYY-MM
  const attByTeacher: Record<string, Record<string, string>> = {};
  for (const rec of attendances) {
    const ymd = toIstYmd(rec.date);
    if (!ymd.startsWith(monthPrefix)) continue;
    if (!attByTeacher[rec.teacherId]) attByTeacher[rec.teacherId] = {};
    attByTeacher[rec.teacherId][ymd] = (rec.status || 'PRESENT').toUpperCase();
  }

  // Group approved leave days overlapping this month per userId
  const leaveDaysByUser: Record<string, number> = {};
  for (const lv of approvedLeaves) {
    const lvStart = lv.startDate;
    const lvEnd = lv.endDate || lv.startDate;
    if (lvEnd < monthStartDay || lvStart > monthEndDay) continue;
    const effStart = lvStart > monthStartDay ? lvStart : monthStartDay;
    const effEnd = lvEnd < monthEndDay ? lvEnd : monthEndDay;
    const startUtc = Date.UTC(effStart.getUTCFullYear(), effStart.getUTCMonth(), effStart.getUTCDate());
    const endUtc = Date.UTC(effEnd.getUTCFullYear(), effEnd.getUTCMonth(), effEnd.getUTCDate());
    const diffDays = Math.max(1, Math.floor((endUtc - startUtc) / (24 * 60 * 60 * 1000)) + 1);
    leaveDaysByUser[lv.userId] = (leaveDaysByUser[lv.userId] || 0) + diffDays;
  }

  const rows = teachers.map((t) => {
    const prof = profileMap[t.id];
    const hasProfile = Boolean(prof);
    const basicSalary = prof ? num(prof.basicSalary) : 0;
    const hra = prof ? num(prof.hra) : 0;
    const da = prof ? num(prof.da) : 0;
    const ta = prof ? num(prof.ta) : 0;
    const specialAllowance = prof ? num(prof.specialAllowance) : 0;
    const pfDeduction = prof ? num(prof.pfDeduction) : 0;
    const ptDeduction = prof ? num(prof.ptDeduction) : 0;
    const paidLeavesPerMonth = prof ? num(prof.paidLeavesPerMonth, 1) : 1;

    const dayMap = attByTeacher[t.id] || {};
    const statuses = Object.values(dayMap);
    const presentDays = statuses.filter((s) => s === 'PRESENT' || s === 'LATE').length;
    const halfDays = statuses.filter((s) => s === 'HALF_DAY').length;
    const absentDays = statuses.filter((s) => s === 'ABSENT').length;
    const approvedLeaveDays = leaveDaysByUser[t.userId] || 0;

    // Raw absence burden minus approved leaves & monthly paid leave allowance
    const rawAbsenceUnits = absentDays + halfDays * 0.5;
    const lopDays = Number(Math.max(0, rawAbsenceUnits - approvedLeaveDays - paidLeavesPerMonth).toFixed(1));

    const fixedMonthlyGross = basicSalary + hra + da + ta + specialAllowance;
    const perDayRate = daysInMonth > 0 ? fixedMonthlyGross / daysInMonth : 0;
    const lopAmount = hasProfile ? Math.round(lopDays * perDayRate) : 0;

    const totalAllowances = hra + da + ta + specialAllowance;
    const totalDeductions = pfDeduction + ptDeduction + lopAmount;
    const netSalary = hasProfile ? Math.max(0, Math.round(fixedMonthlyGross - totalDeductions)) : 0;

    const existing = existingByTeacher[t.id];

    return {
      teacherId: t.id,
      employeeId: t.employeeId,
      name: t.user.name,
      email: t.user.email,
      photoUrl: t.user.photoUrl,
      department: prof?.department || t.specialization || 'Teaching Staff',
      designation: prof?.designation || 'Teacher',
      hasProfile,
      basicSalary,
      hra,
      da,
      ta,
      specialAllowance,
      bonus: 0,
      pfDeduction,
      ptDeduction,
      advanceDeduction: 0,
      paidLeavesPerMonth,
      workingDays: daysInMonth,
      recordedDays: statuses.length,
      presentDays,
      halfDays,
      absentDays,
      approvedLeaveDays,
      lopDays,
      lopAmount,
      totalAllowances,
      totalDeductions,
      netSalary,
      bankConfigured: Boolean(prof?.accountNumber || prof?.upiId),
      accountLast4: prof?.accountNumber ? String(prof.accountNumber).slice(-4) : null,
      existingSalaryId: existing?.id || null,
      existingStatus: existing?.status || null,
    };
  });

  return { daysInMonth, rows };
}

/* ── GET salary records (Admin/HR gets all + bank/extended; Teacher gets own slips) ── */
export const getSalaries = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensurePayrollSchema();
    const { month, year, teacherId, status } = req.query;
    const role = req.user!.role;
    let where: any = {};

    if (role === 'TEACHER') {
      const teacher = await prisma.teacher.findUnique({ where: { userId: req.user!.id } });
      if (!teacher) return next(createError('Teacher not found', 404));
      where.teacherId = teacher.id;
    } else if (teacherId) {
      where.teacherId = teacherId as string;
    }

    if (month && String(month).toUpperCase() !== 'ALL') where.month = parseInt(month as string, 10);
    if (year) where.year = parseInt(year as string, 10);
    if (status && String(status).toUpperCase() !== 'ALL') where.status = status as string;

    const salaries = await prisma.salary.findMany({
      where,
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      include: {
        teacher: {
          include: { user: { select: { id: true, name: true, email: true, photoUrl: true, phone: true } } },
        },
      },
    });

    const [extMap, profileMap] = await Promise.all([
      getSalaryExtendedMap(salaries.map((s) => s.id)),
      getProfileMap(),
    ]);

    const enriched = salaries.map((s) => {
      const ext = extMap[s.id] || {};
      const prof = profileMap[s.teacherId] || null;
      return {
        ...s,
        hra: num(ext.hra),
        da: num(ext.da),
        ta: num(ext.ta),
        specialAllowance: num(ext.specialAllowance),
        bonus: num(ext.bonus),
        pfDeduction: num(ext.pfDeduction),
        ptDeduction: num(ext.ptDeduction),
        advanceDeduction: num(ext.advanceDeduction),
        workingDays: num(ext.workingDays, 30),
        presentDays: num(ext.presentDays),
        halfDays: num(ext.halfDays),
        approvedLeaveDays: num(ext.approvedLeaveDays),
        absentDays: num(ext.absentDays),
        lopDays: num(ext.lopDays),
        lopAmount: num(ext.lopAmount),
        paymentMode: ext.paymentMode || null,
        transactionRef: ext.transactionRef || null,
        profile: prof
          ? {
              designation: prof.designation || 'Teacher',
              department: prof.department || s.teacher.specialization || 'Teaching Staff',
              bankName: prof.bankName || '',
              accountNumber: prof.accountNumber || '',
              accountLast4: prof.accountNumber ? String(prof.accountNumber).slice(-4) : '',
              ifscCode: prof.ifscCode || '',
              upiId: prof.upiId || '',
              panNumber: prof.panNumber || '',
            }
          : null,
      };
    });

    successResponse(res, enriched, 'Salaries fetched');
  } catch (e) { next(e); }
};

/* ── GET single salary ── */
export const getSalaryById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensurePayrollSchema();
    const salary = await prisma.salary.findUnique({
      where: { id: req.params.id },
      include: {
        teacher: { include: { user: { select: { name: true, email: true, photoUrl: true, phone: true } } } },
      },
    });
    if (!salary) return next(createError('Salary record not found', 404));

    if (req.user!.role === 'TEACHER') {
      const teacher = await prisma.teacher.findUnique({ where: { userId: req.user!.id } });
      if (!teacher || teacher.id !== salary.teacherId) {
        return next(createError('Access denied', 403));
      }
    }

    const [extMap, profileMap] = await Promise.all([
      getSalaryExtendedMap([salary.id]),
      getProfileMap(),
    ]);
    const ext = extMap[salary.id] || {};
    const prof = profileMap[salary.teacherId] || null;

    successResponse(
      res,
      {
        ...salary,
        ...ext,
        profile: prof,
      },
      'Salary fetched'
    );
  } catch (e) { next(e); }
};

/* ── GET Staff Salary Profiles (All Teachers + Saved Pay Structure) ── */
export const getStaffSalaryProfiles = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensurePayrollSchema();
    const [teachers, profileMap] = await Promise.all([
      prisma.teacher.findMany({
        include: { user: { select: { id: true, name: true, email: true, photoUrl: true, phone: true } } },
        orderBy: { employeeId: 'asc' },
      }),
      getProfileMap(),
    ]);

    const result = teachers.map((t) => {
      const p = profileMap[t.id];
      const basicSalary = p ? num(p.basicSalary) : 0;
      const hra = p ? num(p.hra) : 0;
      const da = p ? num(p.da) : 0;
      const ta = p ? num(p.ta) : 0;
      const specialAllowance = p ? num(p.specialAllowance) : 0;
      const pfDeduction = p ? num(p.pfDeduction) : 0;
      const ptDeduction = p ? num(p.ptDeduction) : 0;
      const grossPay = basicSalary + hra + da + ta + specialAllowance;
      const estimatedNetPay = Math.max(0, grossPay - pfDeduction - ptDeduction);

      return {
        teacherId: t.id,
        employeeId: t.employeeId,
        name: t.user.name,
        email: t.user.email,
        phone: t.user.phone || '',
        photoUrl: t.user.photoUrl,
        joiningDate: t.joiningDate,
        specialization: t.specialization || '',
        isConfigured: Boolean(p),
        designation: p?.designation || 'Teacher',
        department: p?.department || t.specialization || 'Teaching Staff',
        basicSalary,
        hra,
        da,
        ta,
        specialAllowance,
        pfDeduction,
        ptDeduction,
        paidLeavesPerMonth: p ? num(p.paidLeavesPerMonth, 1) : 1,
        bankName: p?.bankName || '',
        accountNumber: p?.accountNumber || '',
        ifscCode: p?.ifscCode || '',
        upiId: p?.upiId || '',
        panNumber: p?.panNumber || '',
        grossPay,
        estimatedNetPay,
      };
    });

    successResponse(res, result, 'Staff salary profiles fetched');
  } catch (e) { next(e); }
};

/* ── UPSERT Single Staff Salary Profile ── */
export const upsertStaffSalaryProfile = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensurePayrollSchema();
    const { teacherId } = req.params;
    const teacher = await prisma.teacher.findUnique({ where: { id: teacherId } });
    if (!teacher) return next(createError('Teacher not found', 404));

    const {
      designation = 'Teacher',
      department,
      basicSalary = 0,
      hra = 0,
      da = 0,
      ta = 0,
      specialAllowance = 0,
      pfDeduction = 0,
      ptDeduction = 0,
      paidLeavesPerMonth = 1,
      bankName = '',
      accountNumber = '',
      ifscCode = '',
      upiId = '',
      panNumber = '',
    } = req.body;

    const id = randomUUID();
    const deptVal = (department ?? teacher.specialization ?? 'Teaching Staff').toString().trim() || 'Teaching Staff';

    await prisma.$executeRawUnsafe(
      `INSERT INTO "StaffSalaryProfile" (
        "id", "teacherId", "designation", "department", "basicSalary", "hra", "da", "ta", "specialAllowance",
        "pfDeduction", "ptDeduction", "paidLeavesPerMonth", "bankName", "accountNumber", "ifscCode", "upiId", "panNumber", "isConfigured", "updatedAt"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, true, CURRENT_TIMESTAMP)
      ON CONFLICT ("teacherId") DO UPDATE SET
        "designation" = EXCLUDED."designation",
        "department" = EXCLUDED."department",
        "basicSalary" = EXCLUDED."basicSalary",
        "hra" = EXCLUDED."hra",
        "da" = EXCLUDED."da",
        "ta" = EXCLUDED."ta",
        "specialAllowance" = EXCLUDED."specialAllowance",
        "pfDeduction" = EXCLUDED."pfDeduction",
        "ptDeduction" = EXCLUDED."ptDeduction",
        "paidLeavesPerMonth" = EXCLUDED."paidLeavesPerMonth",
        "bankName" = EXCLUDED."bankName",
        "accountNumber" = EXCLUDED."accountNumber",
        "ifscCode" = EXCLUDED."ifscCode",
        "upiId" = EXCLUDED."upiId",
        "panNumber" = EXCLUDED."panNumber",
        "isConfigured" = true,
        "updatedAt" = CURRENT_TIMESTAMP`,
      id,
      teacherId,
      String(designation || 'Teacher').trim(),
      deptVal,
      Math.max(0, num(basicSalary)),
      Math.max(0, num(hra)),
      Math.max(0, num(da)),
      Math.max(0, num(ta)),
      Math.max(0, num(specialAllowance)),
      Math.max(0, num(pfDeduction)),
      Math.max(0, num(ptDeduction)),
      Math.max(0, num(paidLeavesPerMonth, 1)),
      String(bankName || '').trim(),
      String(accountNumber || '').trim(),
      String(ifscCode || '').trim().toUpperCase(),
      String(upiId || '').trim(),
      String(panNumber || '').trim().toUpperCase()
    );

    successResponse(res, { teacherId }, 'Employee salary profile saved');
  } catch (e) { next(e); }
};

/* ── CREATE single salary record (Admin/HR) ── */
export const createSalary = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensurePayrollSchema();
    const {
      teacherId, month, year, basicSalary,
      hra = 0, da = 0, ta = 0, specialAllowance = 0, bonus = 0,
      pfDeduction = 0, ptDeduction = 0, advanceDeduction = 0, lopAmount = 0, lopDays = 0,
      allowances, deductions, remarks, paymentMode, transactionRef,
    } = req.body;

    if (!teacherId || !month || !year || basicSalary === undefined) {
      return next(createError('teacherId, month, year, basicSalary are required', 400));
    }

    const baseNum = Math.max(0, num(basicSalary));
    const hraNum = Math.max(0, num(hra));
    const daNum = Math.max(0, num(da));
    const taNum = Math.max(0, num(ta));
    const specNum = Math.max(0, num(specialAllowance));
    const bonusNum = Math.max(0, num(bonus));
    const componentAllowances = hraNum + daNum + taNum + specNum + bonusNum;
    const allowancesNum = allowances !== undefined && allowances !== '' ? Math.max(0, num(allowances)) : componentAllowances;

    const pfNum = Math.max(0, num(pfDeduction));
    const ptNum = Math.max(0, num(ptDeduction));
    const advNum = Math.max(0, num(advanceDeduction));
    const lopNum = Math.max(0, num(lopAmount));
    const componentDeductions = pfNum + ptNum + advNum + lopNum;
    const deductionsNum = deductions !== undefined && deductions !== '' ? Math.max(0, num(deductions)) : componentDeductions;

    const netSalary = Math.max(0, Math.round(baseNum + allowancesNum - deductionsNum));

    const salary = await prisma.salary.create({
      data: {
        teacherId,
        month: parseInt(month, 10),
        year: parseInt(year, 10),
        basicSalary: baseNum,
        allowances: allowancesNum,
        deductions: deductionsNum,
        netSalary,
        remarks: remarks || 'Manual Salary Entry',
      },
      include: {
        teacher: { include: { user: { select: { name: true } } } },
      },
    });

    await saveSalaryExtendedColumns(salary.id, {
      hra: hraNum > 0 || allowances === undefined ? hraNum : allowancesNum,
      da: daNum,
      ta: taNum,
      specialAllowance: specNum,
      bonus: bonusNum,
      pfDeduction: pfNum,
      ptDeduction: ptNum,
      advanceDeduction: advNum,
      lopDays: num(lopDays),
      lopAmount: lopNum,
      paymentMode: paymentMode || null,
      transactionRef: transactionRef || null,
    });

    successResponse(res, salary, 'Salary record created', 201);
  } catch (e: any) {
    if (e.code === 'P2002') return next(createError('Salary record already exists for this employee, month & year', 409));
    next(e);
  }
};

/* ── UPDATE salary record ── */
export const updateSalary = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensurePayrollSchema();
    const existing = await prisma.salary.findUnique({ where: { id: req.params.id } });
    if (!existing) return next(createError('Salary record not found', 404));

    const {
      basicSalary, hra, da, ta, specialAllowance, bonus,
      pfDeduction, ptDeduction, advanceDeduction, lopDays, lopAmount,
      allowances, deductions, status, remarks, paymentMode, transactionRef,
    } = req.body;

    const extMap = await getSalaryExtendedMap([existing.id]);
    const prevExt = extMap[existing.id] || {};

    const basic = basicSalary !== undefined ? Math.max(0, num(basicSalary)) : existing.basicSalary;
    const hraN = hra !== undefined ? Math.max(0, num(hra)) : num(prevExt.hra);
    const daN = da !== undefined ? Math.max(0, num(da)) : num(prevExt.da);
    const taN = ta !== undefined ? Math.max(0, num(ta)) : num(prevExt.ta);
    const specN = specialAllowance !== undefined ? Math.max(0, num(specialAllowance)) : num(prevExt.specialAllowance);
    const bonusN = bonus !== undefined ? Math.max(0, num(bonus)) : num(prevExt.bonus);
    const pfN = pfDeduction !== undefined ? Math.max(0, num(pfDeduction)) : num(prevExt.pfDeduction);
    const ptN = ptDeduction !== undefined ? Math.max(0, num(ptDeduction)) : num(prevExt.ptDeduction);
    const advN = advanceDeduction !== undefined ? Math.max(0, num(advanceDeduction)) : num(prevExt.advanceDeduction);
    const lopD = lopDays !== undefined ? Math.max(0, num(lopDays)) : num(prevExt.lopDays);
    const lopAmt = lopAmount !== undefined ? Math.max(0, num(lopAmount)) : num(prevExt.lopAmount);

    const hasComponentAllowanceEdit = [hra, da, ta, specialAllowance, bonus].some((v) => v !== undefined);
    const allow = hasComponentAllowanceEdit
      ? hraN + daN + taN + specN + bonusN
      : (allowances !== undefined ? Math.max(0, num(allowances)) : existing.allowances);

    const hasComponentDeductEdit = [pfDeduction, ptDeduction, advanceDeduction, lopAmount].some((v) => v !== undefined);
    const deduct = hasComponentDeductEdit
      ? pfN + ptN + advN + lopAmt
      : (deductions !== undefined ? Math.max(0, num(deductions)) : existing.deductions);

    const net = Math.max(0, Math.round(basic + allow - deduct));

    const updated = await prisma.salary.update({
      where: { id: req.params.id },
      data: {
        basicSalary: basic,
        allowances: allow,
        deductions: deduct,
        netSalary: net,
        ...(status && { status }),
        ...(status === 'PAID' && !existing.paidOn && { paidOn: new Date() }),
        ...(status === 'PENDING' && { paidOn: null }),
        ...(remarks !== undefined && { remarks }),
      },
      include: {
        teacher: { include: { user: { select: { name: true } } } },
      },
    });

    await saveSalaryExtendedColumns(existing.id, {
      hra: hraN,
      da: daN,
      ta: taN,
      specialAllowance: specN,
      bonus: bonusN,
      pfDeduction: pfN,
      ptDeduction: ptN,
      advanceDeduction: advN,
      lopDays: lopD,
      lopAmount: lopAmt,
      paymentMode: paymentMode !== undefined ? paymentMode : prevExt.paymentMode,
      transactionRef: transactionRef !== undefined ? transactionRef : prevExt.transactionRef,
    });

    successResponse(res, updated, 'Salary updated successfully');
  } catch (e) { next(e); }
};

/* ── Mark single salary as PAID (with Payment Mode & Transaction Ref/UTR) ── */
export const markSalaryPaid = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensurePayrollSchema();
    const existing = await prisma.salary.findUnique({ where: { id: req.params.id } });
    if (!existing) return next(createError('Salary record not found', 404));

    const { paymentMode = 'BANK_TRANSFER', transactionRef = '', remarks, paidOn } = req.body || {};

    const updated = await prisma.salary.update({
      where: { id: req.params.id },
      data: {
        status: 'PAID',
        paidOn: paidOn ? new Date(paidOn) : new Date(),
        ...(remarks ? { remarks: String(remarks) } : {}),
      },
      include: {
        teacher: { include: { user: { select: { name: true } } } },
      },
    });

    await saveSalaryExtendedColumns(existing.id, {
      paymentMode: String(paymentMode || 'BANK_TRANSFER').trim(),
      transactionRef: transactionRef ? String(transactionRef).trim() : null,
    });

    successResponse(res, updated, 'Salary marked as paid');
  } catch (e) { next(e); }
};

/* ── DELETE salary ── */
export const deleteSalary = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const existing = await prisma.salary.findUnique({ where: { id: req.params.id } });
    if (!existing) return next(createError('Salary record not found', 404));
    await prisma.salary.delete({ where: { id: req.params.id } });
    successResponse(res, null, 'Salary deleted');
  } catch (e) { next(e); }
};

/* ── GET salary summary for current month ── */
export const getSalarySummary = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month as string, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year as string, 10) || now.getFullYear();

    const [paid, pending, totalTeachers, totalPaid] = await Promise.all([
      prisma.salary.count({ where: { month, year, status: 'PAID' } }),
      prisma.salary.count({ where: { month, year, status: 'PENDING' } }),
      prisma.teacher.count(),
      prisma.salary.aggregate({
        where: { month, year, status: 'PAID' },
        _sum: { netSalary: true },
      }),
    ]);

    successResponse(res, {
      month,
      year,
      paid,
      pending,
      totalTeachers,
      totalPaidAmount: totalPaid._sum.netSalary || 0,
    }, 'Summary fetched');
  } catch (e) { next(e); }
};

/* ── GET 100% REAL Salary Analytics & KPIs (Zero fake/hardcoded numbers) ── */
export const getSalaryAnalytics = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensurePayrollSchema();
    const now = new Date();
    const month = parseInt(req.query.month as string, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year as string, 10) || now.getFullYear();

    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;

    const [currentSalaries, prevSalaries, totalTeachers, profileMap] = await Promise.all([
      prisma.salary.findMany({
        where: { month, year },
        include: { teacher: { include: { user: { select: { name: true } } } } },
      }),
      prisma.salary.findMany({
        where: { month: prevMonth, year: prevYear },
        select: { netSalary: true },
      }),
      prisma.teacher.count(),
      getProfileMap(),
    ]);

    const totalCost = currentSalaries.reduce((sum, s) => sum + s.netSalary, 0);
    const prevCost = prevSalaries.reduce((sum, s) => sum + s.netSalary, 0);
    const hasCurrentRecords = currentSalaries.length > 0;
    const trendPercent =
      hasCurrentRecords && prevCost > 0
        ? parseFloat((((totalCost - prevCost) / prevCost) * 100).toFixed(1))
        : null;

    const avgSalary = hasCurrentRecords ? Math.round(totalCost / currentSalaries.length) : 0;
    const pendingCount = currentSalaries.filter((s) => s.status === 'PENDING').length;
    const paidCount = currentSalaries.filter((s) => s.status === 'PAID').length;
    const paidAmount = currentSalaries
      .filter((s) => s.status === 'PAID')
      .reduce((sum, s) => sum + s.netSalary, 0);
    const pendingAmount = currentSalaries
      .filter((s) => s.status === 'PENDING')
      .reduce((sum, s) => sum + s.netSalary, 0);

    const totalBasic = currentSalaries.reduce((sum, s) => sum + s.basicSalary, 0);
    const totalAllowances = currentSalaries.reduce((sum, s) => sum + s.allowances, 0);
    const totalDeductions = currentSalaries.reduce((sum, s) => sum + s.deductions, 0);
    const totalGross = totalBasic + totalAllowances;

    // Real Configured Pay Scale Baseline (ONLY from genuinely saved StaffSalaryProfile rows)
    const profilesList = Object.values(profileMap);
    const configuredMonthlyGross = profilesList.reduce(
      (sum: number, p: any) => sum + num(p.basicSalary) + num(p.hra) + num(p.da) + num(p.ta) + num(p.specialAllowance),
      0
    );
    const configuredMonthlyNet = profilesList.reduce((sum: number, p: any) => {
      const g = num(p.basicSalary) + num(p.hra) + num(p.da) + num(p.ta) + num(p.specialAllowance);
      return sum + Math.max(0, g - num(p.pfDeduction) - num(p.ptDeduction));
    }, 0);

    // Monthly Trend (Last 6 Months — 100% genuine DB sums)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyTrend = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(year, month - 1 - i, 1);
      const m = d.getMonth() + 1;
      const y = d.getFullYear();
      const monthSalaries = await prisma.salary.findMany({
        where: { month: m, year: y },
        select: { netSalary: true, basicSalary: true, allowances: true },
      });
      const net = monthSalaries.reduce((acc, s) => acc + s.netSalary, 0);
      const gross = monthSalaries.reduce((acc, s) => acc + (s.basicSalary + s.allowances), 0);
      monthlyTrend.push({
        month: m,
        year: y,
        name: `${monthNames[m - 1]} ${y.toString().slice(-2)}`,
        netPayroll: net,
        grossPayroll: gross,
        recordCount: monthSalaries.length,
      });
    }

    // Department Distribution (100% real generated salaries ONLY — empty array if 0 generated)
    const deptMap: Record<string, { value: number; count: number }> = {};
    for (const s of currentSalaries) {
      const prof = profileMap[s.teacherId];
      const dept = prof?.department || s.teacher.specialization || 'Teaching Staff';
      if (!deptMap[dept]) deptMap[dept] = { value: 0, count: 0 };
      deptMap[dept].value += s.netSalary;
      deptMap[dept].count += 1;
    }

    const departmentDistribution = Object.keys(deptMap).map((name) => ({
      name,
      value: deptMap[name].value,
      count: deptMap[name].count,
    }));

    successResponse(res, {
      kpi: {
        totalPayrollCost: totalCost,
        previousMonthCost: prevCost,
        trendPercent,
        totalEmployees: totalTeachers,
        generatedCount: currentSalaries.length,
        configuredProfilesCount: profilesList.length,
        configuredMonthlyGross,
        configuredMonthlyNet,
        averageSalary: avgSalary,
        pendingApprovals: pendingCount,
        paidCount,
        paidAmount,
        pendingAmount,
      },
      breakdown: {
        totalBasic,
        totalAllowances,
        totalDeductions,
        totalGross,
        totalNet: totalCost,
      },
      monthlyTrend,
      departmentDistribution,
    }, 'Analytics fetched');
  } catch (e) { next(e); }
};

/* ── GET Dry-Run Monthly Payroll Preview (Real Attendance + Approved Leaves + Saved Profiles) ── */
export const previewMonthlyPayroll = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month as string, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year as string, 10) || now.getFullYear();

    const { daysInMonth, rows } = await computeMonthlyPreviewRows(month, year);
    const unconfiguredCount = rows.filter((r) => !r.hasProfile).length;

    successResponse(res, {
      month,
      year,
      daysInMonth,
      unconfiguredCount,
      rows,
    }, 'Payroll preview generated');
  } catch (e) { next(e); }
};

/* ── Process Monthly Payroll (Uses saved StaffSalaryProfiles & Dry-Run overrides; protects PAID slips) ── */
export const processPayroll = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensurePayrollSchema();
    const { month, year, items } = req.body;
    if (!month || !year) return next(createError('Month and year are required', 400));

    const m = parseInt(month, 10);
    const y = parseInt(year, 10);

    const { daysInMonth, rows } = await computeMonthlyPreviewRows(m, y);
    const overrideByTeacher = new Map<string, any>(
      Array.isArray(items) ? items.map((it: any) => [String(it.teacherId), it]) : []
    );

    let processedCount = 0;
    let skippedPaidCount = 0;
    let skippedUnconfiguredCount = 0;

    for (const row of rows) {
      const ov = overrideByTeacher.get(row.teacherId);
      if (ov && ov.include === false) continue;

      // Skip already PAID records so manual/disbursed history is never overwritten
      if (row.existingStatus === 'PAID') {
        skippedPaidCount++;
        continue;
      }

      const basicSalary = ov?.basicSalary !== undefined ? Math.max(0, num(ov.basicSalary)) : row.basicSalary;
      const hra = ov?.hra !== undefined ? Math.max(0, num(ov.hra)) : row.hra;
      const da = ov?.da !== undefined ? Math.max(0, num(ov.da)) : row.da;
      const ta = ov?.ta !== undefined ? Math.max(0, num(ov.ta)) : row.ta;
      const specialAllowance = ov?.specialAllowance !== undefined ? Math.max(0, num(ov.specialAllowance)) : row.specialAllowance;
      const bonus = ov?.bonus !== undefined ? Math.max(0, num(ov.bonus)) : 0;

      if (basicSalary <= 0 && !row.hasProfile && ov?.basicSalary === undefined) {
        skippedUnconfiguredCount++;
        continue;
      }

      const pfDeduction = ov?.pfDeduction !== undefined ? Math.max(0, num(ov.pfDeduction)) : row.pfDeduction;
      const ptDeduction = ov?.ptDeduction !== undefined ? Math.max(0, num(ov.ptDeduction)) : row.ptDeduction;
      const advanceDeduction = ov?.advanceDeduction !== undefined ? Math.max(0, num(ov.advanceDeduction)) : 0;

      const fixedGross = basicSalary + hra + da + ta + specialAllowance;
      const lopDays = ov?.lopDays !== undefined ? Math.max(0, num(ov.lopDays)) : row.lopDays;
      const lopAmount =
        ov?.lopAmount !== undefined
          ? Math.max(0, num(ov.lopAmount))
          : Math.round(lopDays * (daysInMonth > 0 ? fixedGross / daysInMonth : 0));

      const totalAllowances = hra + da + ta + specialAllowance + bonus;
      const totalDeductions = pfDeduction + ptDeduction + advanceDeduction + lopAmount;
      const netSalary = Math.max(0, Math.round(basicSalary + totalAllowances - totalDeductions));

      const remarks =
        (ov?.remarks && String(ov.remarks).trim()) ||
        (lopDays > 0
          ? `Includes Loss of Pay (${lopDays} day${lopDays === 1 ? '' : 's'})`
          : 'Regular Monthly Payroll');

      const saved = await prisma.salary.upsert({
        where: {
          teacherId_month_year: {
            teacherId: row.teacherId,
            month: m,
            year: y,
          },
        },
        create: {
          teacherId: row.teacherId,
          month: m,
          year: y,
          basicSalary,
          allowances: totalAllowances,
          deductions: totalDeductions,
          netSalary,
          status: 'PENDING',
          remarks,
        },
        update: {
          basicSalary,
          allowances: totalAllowances,
          deductions: totalDeductions,
          netSalary,
          remarks,
        },
      });

      await saveSalaryExtendedColumns(saved.id, {
        hra,
        da,
        ta,
        specialAllowance,
        bonus,
        pfDeduction,
        ptDeduction,
        advanceDeduction,
        workingDays: daysInMonth,
        presentDays: row.presentDays,
        halfDays: row.halfDays,
        approvedLeaveDays: row.approvedLeaveDays,
        absentDays: row.absentDays,
        lopDays,
        lopAmount,
      });

      processedCount++;
    }

    if (processedCount === 0 && skippedUnconfiguredCount > 0 && skippedPaidCount === 0) {
      return next(
        createError(
          'No staff salary profiles configured yet. Please set Basic Pay for employees in the Staff Pay Structures tab first.',
          400
        )
      );
    }

    successResponse(
      res,
      { processedCount, skippedPaidCount, skippedUnconfiguredCount },
      `Payroll generated for ${processedCount} employee(s)${skippedPaidCount > 0 ? ` (${skippedPaidCount} already paid skipped)` : ''}${skippedUnconfiguredCount > 0 ? ` (${skippedUnconfiguredCount} unconfigured skipped)` : ''}`
    );
  } catch (e) { next(e); }
};

/* ── Bulk Mark Paid (with Payment Mode & Transaction Reference) ── */
export const bulkMarkPaid = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensurePayrollSchema();
    const { month, year, ids, paymentMode = 'BANK_TRANSFER', transactionRef = '' } = req.body;
    const where: any = { status: 'PENDING' };

    if (Array.isArray(ids) && ids.length > 0) {
      where.id = { in: ids };
    } else if (month && year) {
      where.month = parseInt(month, 10);
      where.year = parseInt(year, 10);
    } else {
      return next(createError('Please provide either record IDs or Month and Year', 400));
    }

    const targets = await prisma.salary.findMany({ where, select: { id: true } });
    const targetIds = targets.map((t) => t.id);

    const updated = await prisma.salary.updateMany({
      where: { id: { in: targetIds } },
      data: {
        status: 'PAID',
        paidOn: new Date(),
      },
    });

    if (targetIds.length > 0) {
      await prisma
        .$executeRawUnsafe(
          `UPDATE "Salary" SET "paymentMode" = $2, "transactionRef" = CASE WHEN $3 <> '' THEN $3 ELSE "transactionRef" END WHERE "id" = ANY($1::text[])`,
          targetIds,
          String(paymentMode || 'BANK_TRANSFER').trim(),
          String(transactionRef || '').trim()
        )
        .catch(() => {});
    }

    successResponse(res, { count: updated.count }, `${updated.count} salary record(s) marked as PAID`);
  } catch (e) { next(e); }
};
