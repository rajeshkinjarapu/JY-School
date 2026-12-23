import { Response } from 'express';
import crypto from 'crypto';
import { AuthRequest } from '../middlewares/auth';
import { prisma } from '../utils/prisma';
import { ensureHostelTables } from '../utils/ensureHostelTables';

const VALID_PLAN_TYPES = new Set(['FULL_BOARD', 'LUNCH_ONLY', 'NONE']);
const VALID_MEAL_TYPES = new Set(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER']);

const DEFAULT_SESSIONS = [
  { id: 'mess_sess_breakfast', mealType: 'BREAKFAST', label: 'Breakfast', startTime: '07:00', endTime: '09:30', sortOrder: 1 },
  { id: 'mess_sess_lunch', mealType: 'LUNCH', label: 'Lunch', startTime: '12:00', endTime: '14:30', sortOrder: 2 },
  { id: 'mess_sess_snacks', mealType: 'SNACKS', label: 'Evening Snacks', startTime: '16:00', endTime: '17:30', sortOrder: 3 },
  { id: 'mess_sess_dinner', mealType: 'DINNER', label: 'Dinner', startTime: '19:00', endTime: '21:30', sortOrder: 4 },
];

const ensureMessReady = async () => {
  await ensureHostelTables();
  for (const s of DEFAULT_SESSIONS) {
    await prisma.$executeRawUnsafe(
      `INSERT INTO "MessSession" ("id", "mealType", "label", "startTime", "endTime", "isActive", "sortOrder")
       VALUES ($1, $2, $3, $4, $5, true, $6)
       ON CONFLICT ("mealType") DO NOTHING`,
      s.id,
      s.mealType,
      s.label,
      s.startTime,
      s.endTime,
      s.sortOrder,
    ).catch(() => {});
  }
};

const todayIstDateStr = (): string => {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
};

const nowIstTimeHHMM = (): string => {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(11, 16);
};

const buildQrToken = (rollNo?: string | null): string => {
  const cleanRoll = String(rollNo || '')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase()
    .slice(-6);
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return cleanRoll ? `JY-MESS-${cleanRoll}-${rand}` : `JY-MESS-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
};

const detectActiveMeal = async (): Promise<string | null> => {
  const sessions = await prisma.$queryRawUnsafe<Array<{ mealType: string; startTime: string; endTime: string; isActive: boolean }>>(
    `SELECT "mealType", "startTime", "endTime", "isActive" FROM "MessSession" ORDER BY "sortOrder" ASC`,
  );
  const cur = nowIstTimeHHMM();
  const match = sessions.find((s) => s.isActive && cur >= s.startTime && cur <= s.endTime);
  if (match) return match.mealType;
  return null;
};

const isPlanAllowedForMeal = (planType: string, mealType: string): boolean => {
  if (planType === 'FULL_BOARD') return true;
  if (planType === 'LUNCH_ONLY') return mealType === 'LUNCH';
  return false;
};

const getStudentCard = async (studentId: string) => {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: {
      id: true,
      rollNo: true,
      user: { select: { name: true, phone: true, photoUrl: true } },
      class: { select: { name: true, section: true } },
    },
  });
  return student;
};

// ── GET /api/hostel/mess/sessions ──
export const getMessSessions = async (_req: AuthRequest, res: Response) => {
  await ensureMessReady();
  const rows = await prisma.$queryRawUnsafe<any[]>(
    `SELECT * FROM "MessSession" ORDER BY "sortOrder" ASC`,
  );
  const activeMeal = await detectActiveMeal();
  res.json({ success: true, data: rows, activeMeal, currentTimeIst: nowIstTimeHHMM() });
};

// ── PUT /api/hostel/mess/sessions/:id ──
export const updateMessSession = async (req: AuthRequest, res: Response) => {
  await ensureMessReady();
  const { id } = req.params;
  const { label, startTime, endTime, isActive } = req.body;

  if (!startTime || !endTime) {
    return res.status(400).json({ success: false, message: 'startTime and endTime are required (HH:mm)' });
  }

  await prisma.$executeRawUnsafe(
    `UPDATE "MessSession"
     SET "label" = COALESCE($1, "label"),
         "startTime" = $2,
         "endTime" = $3,
         "isActive" = COALESCE($4, "isActive"),
         "updatedAt" = CURRENT_TIMESTAMP
     WHERE "id" = $5`,
    label ?? null,
    String(startTime).slice(0, 5),
    String(endTime).slice(0, 5),
    typeof isActive === 'boolean' ? isActive : null,
    id,
  );

  const updated = await prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "MessSession" WHERE "id" = $1`, id);
  res.json({ success: true, data: updated[0] || null, message: 'Meal timing updated' });
};

// ── GET /api/hostel/mess/plans ──
export const getMessPlans = async (req: AuthRequest, res: Response) => {
  try {
    await ensureMessReady();
    const search = String(req.query.search || '').trim().toLowerCase();
    const classId = String(req.query.classId || '').trim();
    const planFilter = String(req.query.planType || '').trim().toUpperCase();

    const where: any = {};
    if (classId) where.classId = classId;

    const [students, plans, activeAllocs] = await Promise.all([
      prisma.student.findMany({
        where,
        select: {
          id: true,
          rollNo: true,
          user: { select: { name: true, phone: true } },
          class: { select: { id: true, name: true, section: true } },
        },
        orderBy: [{ rollNo: 'asc' }],
        take: 1500,
      }),
      prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "MessPlan"`).catch(() => []),
      prisma.hostelAllocation
        .findMany({
          where: { status: 'ACTIVE' },
          select: { studentId: true, hostel: { select: { name: true } }, room: { select: { roomNumber: true } } },
        })
        .catch(() => []),
    ]);

    const planMap = new Map<string, any>();
    for (const p of plans as any[]) {
      if (p?.studentId) planMap.set(String(p.studentId), p);
    }
    const allocMap = new Map<string, any>();
    for (const a of activeAllocs as any[]) {
      if (a?.studentId) allocMap.set(String(a.studentId), a);
    }

    let rows = students.map((st) => {
      const plan = planMap.get(String(st.id)) || null;
      const alloc = allocMap.get(String(st.id)) || null;
      return {
        studentId: st.id,
        rollNo: st.rollNo,
        name: st.user?.name || 'Student',
        phone: st.user?.phone || '',
        classId: st.class?.id || '',
        className: st.class ? `${st.class.name}-${st.class.section}` : 'Unassigned',
        isHosteler: Boolean(alloc),
        hostelName: alloc?.hostel?.name || null,
        roomNumber: alloc?.room?.roomNumber || null,
        planId: plan?.id || null,
        planType: plan?.planType || 'NONE',
        qrToken: plan?.qrToken || null,
        isActive: plan ? Boolean(plan.isActive) : false,
        notes: plan?.notes || '',
      };
    });

    if (search) {
      rows = rows.filter(
        (r) =>
          r.name.toLowerCase().includes(search) ||
          String(r.rollNo || '').toLowerCase().includes(search) ||
          String(r.qrToken || '').toLowerCase().includes(search),
      );
    }
    if (planFilter && VALID_PLAN_TYPES.has(planFilter)) {
      rows = rows.filter((r) => r.planType === planFilter);
    }

    res.json({ success: true, data: rows });
  } catch (err: any) {
    console.error('Error in getMessPlans:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to load mess plans' });
  }
};

// ── PUT /api/hostel/mess/plans/:studentId ──
export const upsertMessPlan = async (req: AuthRequest, res: Response) => {
  await ensureMessReady();
  const { studentId } = req.params;
  const planType = String(req.body?.planType || 'FULL_BOARD').toUpperCase();
  const isActive = typeof req.body?.isActive === 'boolean' ? req.body.isActive : planType !== 'NONE';
  const notes = req.body?.notes !== undefined ? String(req.body.notes) : null;
  const regenerateQr = Boolean(req.body?.regenerateQr);

  if (!VALID_PLAN_TYPES.has(planType)) {
    return res.status(400).json({ success: false, message: 'Invalid planType. Use FULL_BOARD, LUNCH_ONLY, or NONE.' });
  }

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { id: true, rollNo: true },
  });
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }

  const existingRows = await prisma.$queryRawUnsafe<any[]>(
    `SELECT * FROM "MessPlan" WHERE "studentId" = $1`,
    studentId,
  );
  const existing = existingRows[0];
  const qrToken = !existing || regenerateQr ? buildQrToken(student.rollNo) : existing.qrToken;
  const id = existing?.id || crypto.randomUUID();

  await prisma.$executeRawUnsafe(
    `INSERT INTO "MessPlan" ("id", "studentId", "planType", "qrToken", "isActive", "notes", "updatedAt")
     VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
     ON CONFLICT ("studentId") DO UPDATE SET
       "planType" = EXCLUDED."planType",
       "qrToken" = EXCLUDED."qrToken",
       "isActive" = EXCLUDED."isActive",
       "notes" = COALESCE(EXCLUDED."notes", "MessPlan"."notes"),
       "updatedAt" = CURRENT_TIMESTAMP`,
    id,
    studentId,
    planType,
    qrToken,
    isActive,
    notes,
  );

  const saved = await prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "MessPlan" WHERE "studentId" = $1`, studentId);
  res.json({ success: true, data: saved[0], message: regenerateQr ? 'New QR token generated!' : 'Mess plan saved' });
};

// ── POST /api/hostel/mess/plans/bulk-hostelers ──
export const bulkAssignHostelers = async (_req: AuthRequest, res: Response) => {
  await ensureMessReady();
  const activeAllocs = await prisma.hostelAllocation.findMany({
    where: { status: 'ACTIVE' },
    include: { student: { select: { id: true, rollNo: true } } },
  });

  let assignedCount = 0;
  for (const alloc of activeAllocs) {
    if (!alloc.student) continue;
    const existing = await prisma.$queryRawUnsafe<any[]>(
      `SELECT "id" FROM "MessPlan" WHERE "studentId" = $1`,
      alloc.student.id,
    );
    if (existing.length > 0) continue;

    await prisma.$executeRawUnsafe(
      `INSERT INTO "MessPlan" ("id", "studentId", "planType", "qrToken", "isActive")
       VALUES ($1, $2, 'FULL_BOARD', $3, true)
       ON CONFLICT ("studentId") DO NOTHING`,
      crypto.randomUUID(),
      alloc.student.id,
      buildQrToken(alloc.student.rollNo),
    );
    assignedCount += 1;
  }

  res.json({
    success: true,
    assignedCount,
    totalHostelers: activeAllocs.length,
    message: `Assigned FULL_BOARD mess plans with QR tokens to ${assignedCount} hostel students.`,
  });
};

// ── POST /api/hostel/mess/scan ──
export const scanMessEntry = async (req: AuthRequest, res: Response) => {
  await ensureMessReady();
  const rawQr = String(req.body?.qrToken || '').trim();
  const rawStudentId = String(req.body?.studentId || '').trim();
  const requestedMeal = String(req.body?.mealType || '').trim().toUpperCase();
  const source = req.body?.manual ? 'MANUAL' : 'QR';
  const scannedBy = req.user?.id || null;

  if (!rawQr && !rawStudentId) {
    return res.status(400).json({ status: 'NOT_ALLOWED', success: false, message: 'QR token or studentId is required.' });
  }

  // Locate plan by QR token or studentId
  let planRows: any[] = [];
  if (rawQr) {
    planRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "MessPlan" WHERE UPPER("qrToken") = UPPER($1)`,
      rawQr,
    );
  } else {
    planRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "MessPlan" WHERE "studentId" = $1`,
      rawStudentId,
    );
  }

  const plan = planRows[0];
  if (!plan) {
    // Try resolving student just for helpful message if manual
    const fallbackSt = rawStudentId ? await getStudentCard(rawStudentId) : null;
    return res.status(404).json({
      success: false,
      status: 'NOT_ALLOWED',
      reason: rawQr ? 'Invalid or unregistered QR code.' : 'Student has no Mess Plan assigned.',
      student: fallbackSt
        ? {
            id: fallbackSt.id,
            name: fallbackSt.user?.name || 'Student',
            rollNo: fallbackSt.rollNo,
            className: fallbackSt.class ? `${fallbackSt.class.name}-${fallbackSt.class.section}` : '',
            photoUrl: fallbackSt.user?.photoUrl || '',
          }
        : null,
    });
  }

  const student = await getStudentCard(plan.studentId);
  const studentPayload = {
    id: student?.id || plan.studentId,
    name: student?.user?.name || 'Student',
    rollNo: student?.rollNo || '',
    className: student?.class ? `${student.class.name}-${student.class.section}` : '',
    photoUrl: student?.user?.photoUrl || '',
    planType: plan.planType,
    qrToken: plan.qrToken,
  };

  if (!plan.isActive || plan.planType === 'NONE') {
    return res.json({
      success: false,
      status: 'NOT_ALLOWED',
      reason: !plan.isActive ? 'Mess card is blocked / inactive.' : 'No active Mess Plan assigned.',
      student: studentPayload,
    });
  }

  // Determine meal session
  let mealType = VALID_MEAL_TYPES.has(requestedMeal) ? requestedMeal : (await detectActiveMeal()) || '';
  if (!mealType) {
    return res.json({
      success: false,
      status: 'NOT_ALLOWED',
      reason: 'Outside mess serving hours. Please select a meal manually.',
      student: studentPayload,
    });
  }

  // Plan eligibility check
  if (!isPlanAllowedForMeal(plan.planType, mealType)) {
    return res.json({
      success: false,
      status: 'NOT_ALLOWED',
      mealType,
      reason: `${plan.planType.replace('_', ' ')} plan is not allowed for ${mealType}.`,
      student: studentPayload,
    });
  }

  const today = todayIstDateStr();

  // Duplicate check
  const dupRows = await prisma.$queryRawUnsafe<any[]>(
    `SELECT * FROM "MessEntry" WHERE "studentId" = $1 AND "date" = $2 AND "mealType" = $3`,
    plan.studentId,
    today,
    mealType,
  );
  if (dupRows.length > 0) {
    return res.json({
      success: false,
      status: 'ALREADY_TAKEN',
      mealType,
      scannedAt: dupRows[0].scannedAt,
      reason: `Already taken ${mealType} today.`,
      student: studentPayload,
    });
  }

  // Insert meal entry
  const entryId = crypto.randomUUID();
  await prisma.$executeRawUnsafe(
    `INSERT INTO "MessEntry" ("id", "studentId", "date", "mealType", "planType", "source", "scannedBy")
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    entryId,
    plan.studentId,
    today,
    mealType,
    plan.planType,
    source,
    scannedBy,
  );

  res.json({
    success: true,
    status: 'ALLOWED',
    mealType,
    entryId,
    scannedAt: new Date().toISOString(),
    message: `Allowed — ${mealType} recorded!`,
    student: studentPayload,
  });
};

// ── GET /api/hostel/mess/stats/today ──
export const getTodayMessStats = async (_req: AuthRequest, res: Response) => {
  await ensureMessReady();
  const today = todayIstDateStr();
  const activeMeal = await detectActiveMeal();

  const [entries, eligibleRows, sessions] = await Promise.all([
    prisma.$queryRawUnsafe<Array<{ mealType: string; cnt: number }>>(
      `SELECT "mealType", COUNT(*)::int AS cnt FROM "MessEntry" WHERE "date" = $1 GROUP BY "mealType"`,
      today,
    ),
    prisma.$queryRawUnsafe<Array<{ planType: string; cnt: number }>>(
      `SELECT "planType", COUNT(*)::int AS cnt FROM "MessPlan" WHERE "isActive" = true AND "planType" <> 'NONE' GROUP BY "planType"`,
    ),
    prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "MessSession" ORDER BY "sortOrder" ASC`),
  ]);

  const counts: Record<string, number> = { BREAKFAST: 0, LUNCH: 0, SNACKS: 0, DINNER: 0 };
  for (const row of entries) counts[row.mealType] = Number(row.cnt || 0);

  let fullBoard = 0;
  let lunchOnly = 0;
  for (const row of eligibleRows) {
    if (row.planType === 'FULL_BOARD') fullBoard = Number(row.cnt || 0);
    if (row.planType === 'LUNCH_ONLY') lunchOnly = Number(row.cnt || 0);
  }

  res.json({
    success: true,
    data: {
      date: today,
      activeMeal,
      counts,
      totalServedToday: counts.BREAKFAST + counts.LUNCH + counts.SNACKS + counts.DINNER,
      eligible: {
        BREAKFAST: fullBoard,
        LUNCH: fullBoard + lunchOnly,
        SNACKS: fullBoard,
        DINNER: fullBoard,
        fullBoard,
        lunchOnly,
        totalActivePlans: fullBoard + lunchOnly,
      },
      sessions,
    },
  });
};

// ── GET /api/hostel/mess/entries ──
export const getMessEntries = async (req: AuthRequest, res: Response) => {
  await ensureMessReady();
  const date = String(req.query.date || todayIstDateStr()).slice(0, 10);
  const mealType = String(req.query.mealType || '').trim().toUpperCase();

  const entries = VALID_MEAL_TYPES.has(mealType)
    ? await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "MessEntry" WHERE "date" = $1 AND "mealType" = $2 ORDER BY "scannedAt" DESC LIMIT 500`,
        date,
        mealType,
      )
    : await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "MessEntry" WHERE "date" = $1 ORDER BY "scannedAt" DESC LIMIT 500`,
        date,
      );

  const studentIds = [...new Set(entries.map((e) => e.studentId))];
  const students = studentIds.length
    ? await prisma.student.findMany({
        where: { id: { in: studentIds } },
        select: {
          id: true,
          rollNo: true,
          user: { select: { name: true } },
          class: { select: { name: true, section: true } },
        },
      })
    : [];
  const studentMap = new Map(students.map((s) => [s.id, s]));

  const data = entries.map((e) => {
    const st = studentMap.get(e.studentId);
    return {
      ...e,
      studentName: st?.user?.name || 'Student',
      rollNo: st?.rollNo || '',
      className: st?.class ? `${st.class.name}-${st.class.section}` : '',
    };
  });

  res.json({ success: true, data, date });
};

// ── GET /api/hostel/mess/my-card/:studentId ──
export const getStudentMessCard = async (req: AuthRequest, res: Response) => {
  await ensureMessReady();
  const { studentId } = req.params;
  const [planRows, entries] = await Promise.all([
    prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "MessPlan" WHERE "studentId" = $1`, studentId),
    prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "MessEntry" WHERE "studentId" = $1 ORDER BY "scannedAt" DESC LIMIT 30`,
      studentId,
    ),
  ]);
  res.json({
    success: true,
    data: {
      plan: planRows[0] || null,
      recentEntries: entries,
    },
  });
};
