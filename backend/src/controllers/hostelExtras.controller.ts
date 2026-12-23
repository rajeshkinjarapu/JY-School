import crypto from 'crypto';
import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { prisma } from '../utils/prisma';
import { ensureHostelTables } from '../utils/ensureHostelTables';
import { createSystemNotification } from './notifications.controller';

const DAYS_OF_WEEK = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
] as const;

const MEAL_TYPES = ['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'] as const;

const COMPLAINT_CATEGORIES = [
  'FOOD',
  'ROOM',
  'WATER',
  'ELECTRICITY',
  'CLEANING',
  'SECURITY',
  'OTHER',
] as const;

const COMPLAINT_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
const COMPLAINT_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'] as const;

const getIstDayOfWeek = (): string => {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  // getUTCDay(): 0 = Sun, 1 = Mon, ... 6 = Sat
  const map = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  return map[ist.getUTCDay()] || 'MONDAY';
};

const isAdminOrAnyWarden = async (req: AuthRequest): Promise<boolean> => {
  const user = req.user;
  if (!user) return false;
  const role = String(user.role || '').toUpperCase();
  if (role === 'SUPER_ADMIN' || role === 'ADMIN') return true;
  if (role === 'TEACHER' && user.id) {
    const hostel = await prisma.hostel.findFirst({
      where: { warden: { userId: user.id } },
      select: { id: true },
    });
    return Boolean(hostel);
  }
  return false;
};

const canManageHostelComplaint = async (req: AuthRequest, hostelId: string): Promise<boolean> => {
  const user = req.user;
  if (!user) return false;
  const role = String(user.role || '').toUpperCase();
  if (role === 'SUPER_ADMIN' || role === 'ADMIN') return true;
  if (role === 'TEACHER' && user.id && hostelId) {
    const hostel = await prisma.hostel.findFirst({
      where: { id: hostelId, warden: { userId: user.id } },
      select: { id: true },
    });
    return Boolean(hostel);
  }
  return false;
};

// ════════════════════════════════════════════════════════════════
// WEEKLY MESS MENU
// ════════════════════════════════════════════════════════════════

export const getWeeklyMessMenu = async (_req: AuthRequest, res: Response) => {
  try {
    await ensureHostelTables();
    const rows = (await prisma.$queryRawUnsafe(
      `SELECT "id", "dayOfWeek", "mealType", "items", "specialNotes", "updatedAt"
       FROM "MessWeeklyMenu"`,
    )) as any[];

    const lookup = new Map<string, any>();
    for (const r of rows) {
      lookup.set(`${String(r.dayOfWeek).toUpperCase()}__${String(r.mealType).toUpperCase()}`, r);
    }

    const menu: any[] = [];
    for (const day of DAYS_OF_WEEK) {
      for (const meal of MEAL_TYPES) {
        const hit = lookup.get(`${day}__${meal}`);
        menu.push({
          id: hit?.id || null,
          dayOfWeek: day,
          mealType: meal,
          items: hit?.items || '',
          specialNotes: hit?.specialNotes || '',
          updatedAt: hit?.updatedAt || null,
        });
      }
    }

    res.json({
      success: true,
      data: {
        today: getIstDayOfWeek(),
        days: DAYS_OF_WEEK,
        meals: MEAL_TYPES,
        menu,
      },
    });
  } catch (err: any) {
    console.error('Error fetching weekly mess menu:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to load weekly mess menu' });
  }
};

export const upsertWeeklyMessMenu = async (req: AuthRequest, res: Response) => {
  try {
    await ensureHostelTables();
    const allowed = await isAdminOrAnyWarden(req);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Only admins or hostel wardens can update the weekly mess menu',
      });
    }

    const rawEntries = Array.isArray(req.body?.entries)
      ? req.body.entries
      : req.body?.dayOfWeek && req.body?.mealType
        ? [req.body]
        : [];

    if (rawEntries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one menu entry (dayOfWeek, mealType, items)',
      });
    }

    const updatedBy = req.user?.id || null;
    let savedCount = 0;

    for (const entry of rawEntries) {
      const day = String(entry.dayOfWeek || '').trim().toUpperCase();
      const meal = String(entry.mealType || '').trim().toUpperCase();
      if (!DAYS_OF_WEEK.includes(day as any) || !MEAL_TYPES.includes(meal as any)) continue;

      const items = String(entry.items ?? '').trim();
      const specialNotes = entry.specialNotes ? String(entry.specialNotes).trim() : null;
      const id = crypto.randomUUID();

      await prisma.$executeRawUnsafe(
        `INSERT INTO "MessWeeklyMenu" ("id", "dayOfWeek", "mealType", "items", "specialNotes", "updatedBy", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
         ON CONFLICT ("dayOfWeek", "mealType")
         DO UPDATE SET "items" = EXCLUDED."items",
                       "specialNotes" = EXCLUDED."specialNotes",
                       "updatedBy" = EXCLUDED."updatedBy",
                       "updatedAt" = CURRENT_TIMESTAMP`,
        id,
        day,
        meal,
        items,
        specialNotes,
        updatedBy,
      );
      savedCount++;
    }

    res.json({
      success: true,
      message: `Weekly mess menu saved (${savedCount} slot${savedCount === 1 ? '' : 's'})`,
    });
  } catch (err: any) {
    console.error('Error saving weekly mess menu:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to save weekly mess menu' });
  }
};

// ════════════════════════════════════════════════════════════════
// HOSTEL COMPLAINTS & MAINTENANCE REQUESTS
// ════════════════════════════════════════════════════════════════

export const getHostelComplaints = async (req: AuthRequest, res: Response) => {
  try {
    await ensureHostelTables();
    const { status, hostelId, category, priority, studentId } = req.query;
    const role = String(req.user?.role || '').toUpperCase();

    const conditions: string[] = [];
    const params: any[] = [];

    // Students may only view their own complaints
    let effectiveStudentId = studentId ? String(studentId) : '';
    if (role === 'STUDENT' && req.user?.id) {
      const st = await prisma.student.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      });
      if (!st) return res.json({ success: true, data: [] });
      effectiveStudentId = st.id;
    }

    if (effectiveStudentId) {
      params.push(effectiveStudentId);
      conditions.push(`c."studentId" = $${params.length}`);
    }
    if (status && String(status).toUpperCase() !== 'ALL') {
      params.push(String(status).toUpperCase());
      conditions.push(`c."status" = $${params.length}`);
    }
    if (hostelId) {
      params.push(String(hostelId));
      conditions.push(`c."hostelId" = $${params.length}`);
    }
    if (category && String(category).toUpperCase() !== 'ALL') {
      params.push(String(category).toUpperCase());
      conditions.push(`c."category" = $${params.length}`);
    }
    if (priority && String(priority).toUpperCase() !== 'ALL') {
      params.push(String(priority).toUpperCase());
      conditions.push(`c."priority" = $${params.length}`);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = (await prisma.$queryRawUnsafe(
      `SELECT c."id", c."studentId", c."hostelId", c."roomId",
              c."category", c."priority", c."subject", c."description",
              c."status", c."assignedTo", c."resolvedAt", c."resolution",
              c."rejectionReason", c."createdAt", c."updatedAt",
              u."name" AS "studentName", u."phone" AS "studentPhone",
              s."rollNo",
              cl."name" AS "className", cl."section" AS "classSection",
              h."name" AS "hostelName",
              r."roomNumber"
       FROM "HostelComplaint" c
       LEFT JOIN "Student" s ON s."id" = c."studentId"
       LEFT JOIN "User" u ON u."id" = s."userId"
       LEFT JOIN "Class" cl ON cl."id" = s."classId"
       LEFT JOIN "Hostel" h ON h."id" = c."hostelId"
       LEFT JOIN "HostelRoom" r ON r."id" = c."roomId"
       ${whereSql}
       ORDER BY
         CASE c."status" WHEN 'OPEN' THEN 0 WHEN 'IN_PROGRESS' THEN 1 ELSE 2 END,
         c."createdAt" DESC`,
      ...params,
    )) as any[];

    const data = rows.map((row) => ({
      id: row.id,
      studentId: row.studentId,
      hostelId: row.hostelId,
      roomId: row.roomId,
      category: row.category,
      priority: row.priority,
      subject: row.subject,
      description: row.description,
      status: row.status,
      assignedTo: row.assignedTo,
      resolvedAt: row.resolvedAt,
      resolution: row.resolution,
      rejectionReason: row.rejectionReason,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      studentName: row.studentName || 'Student',
      studentPhone: row.studentPhone || '',
      rollNo: row.rollNo || '-',
      className: row.className ? `${row.className}-${row.classSection || ''}` : '-',
      hostelName: row.hostelName || 'Hostel',
      roomNumber: row.roomNumber || null,
    }));

    res.json({ success: true, data });
  } catch (err: any) {
    console.error('Error fetching hostel complaints:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to load complaints' });
  }
};

export const createHostelComplaint = async (req: AuthRequest, res: Response) => {
  try {
    await ensureHostelTables();
    const role = String(req.user?.role || '').toUpperCase();
    let studentId = req.body?.studentId ? String(req.body.studentId) : '';

    if (role === 'STUDENT' && req.user?.id) {
      const st = await prisma.student.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      });
      if (!st) {
        return res.status(404).json({ success: false, message: 'Student profile not found' });
      }
      studentId = st.id;
    }

    if (!studentId) {
      return res.status(400).json({ success: false, message: 'studentId is required' });
    }

    const subject = String(req.body?.subject || '').trim();
    const description = String(req.body?.description || '').trim();
    const rawCat = String(req.body?.category || 'OTHER').trim().toUpperCase();
    const rawPri = String(req.body?.priority || 'MEDIUM').trim().toUpperCase();
    const category = COMPLAINT_CATEGORIES.includes(rawCat as any) ? rawCat : 'OTHER';
    const priority = COMPLAINT_PRIORITIES.includes(rawPri as any) ? rawPri : 'MEDIUM';

    if (!subject || !description) {
      return res.status(400).json({ success: false, message: 'Subject and description are required' });
    }

    // Resolve hostelId & roomId automatically from active allocation if omitted
    let hostelId = req.body?.hostelId ? String(req.body.hostelId) : '';
    let roomId = req.body?.roomId ? String(req.body.roomId) : null;

    if (!hostelId) {
      const alloc = await prisma.hostelAllocation.findFirst({
        where: { studentId, status: 'ACTIVE' },
        select: { hostelId: true, roomId: true },
      });
      if (!alloc) {
        return res.status(400).json({
          success: false,
          message: 'Active hostel allocation not found for this student',
        });
      }
      hostelId = alloc.hostelId;
      roomId = alloc.roomId;
    }

    const id = crypto.randomUUID();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "HostelComplaint"
       ("id", "studentId", "hostelId", "roomId", "category", "priority", "subject", "description", "status", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'OPEN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      id,
      studentId,
      hostelId,
      roomId,
      category,
      priority,
      subject,
      description,
    );

    // Notify Admins & assigned Warden asynchronously
    Promise.resolve().then(async () => {
      const [student, hostel] = await Promise.all([
        prisma.student.findUnique({
          where: { id: studentId },
          select: { user: { select: { name: true } } },
        }),
        prisma.hostel.findUnique({
          where: { id: hostelId },
          select: { name: true, warden: { select: { userId: true } } },
        }),
      ]);
      const studentName = student?.user?.name || 'A student';
      const title = `New Hostel Complaint (${category})`;
      const message = `${studentName} submitted: "${subject}" [${priority}]${hostel?.name ? ` • ${hostel.name}` : ''}`;

      await createSystemNotification({
        role: 'ADMIN',
        title,
        message,
        type: 'WARNING',
        link: '/hostel/complaints',
      });
      const wardenUid = hostel?.warden?.userId;
      if (wardenUid) {
        await createSystemNotification({
          userId: wardenUid,
          title,
          message,
          type: 'WARNING',
          link: '/hostel/complaints',
        });
      }
    }).catch(() => {});

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      data: { id, status: 'OPEN' },
    });
  } catch (err: any) {
    console.error('Error creating hostel complaint:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to submit complaint' });
  }
};

export const updateHostelComplaintStatus = async (req: AuthRequest, res: Response) => {
  try {
    await ensureHostelTables();
    const { id } = req.params;
    const status = String(req.body?.status || '').trim().toUpperCase();
    const resolution = req.body?.resolution ? String(req.body.resolution).trim() : null;
    const rejectionReason = req.body?.rejectionReason ? String(req.body.rejectionReason).trim() : null;

    if (!COMPLAINT_STATUSES.includes(status as any)) {
      return res.status(400).json({ success: false, message: 'Invalid complaint status' });
    }

    const existingRows = (await prisma.$queryRawUnsafe(
      `SELECT "id", "studentId", "hostelId", "subject", "category"
       FROM "HostelComplaint" WHERE "id" = $1 LIMIT 1`,
      id,
    )) as any[];

    if (!existingRows.length) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }
    const existing = existingRows[0];

    const allowed = await canManageHostelComplaint(req, existing.hostelId);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Only admins or the assigned hostel warden can update complaints',
      });
    }

    if (status === 'REJECTED' && !rejectionReason) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required' });
    }

    const assignedTo = req.user?.id || null;
    const resolvedAtSql = status === 'RESOLVED' ? 'CURRENT_TIMESTAMP' : 'NULL';

    await prisma.$executeRawUnsafe(
      `UPDATE "HostelComplaint"
       SET "status" = $1,
           "resolution" = $2,
           "rejectionReason" = $3,
           "assignedTo" = $4,
           "resolvedAt" = ${resolvedAtSql},
           "updatedAt" = CURRENT_TIMESTAMP
       WHERE "id" = $5`,
      status,
      resolution,
      rejectionReason,
      assignedTo,
      id,
    );

    // Notify student/parent asynchronously
    Promise.resolve().then(async () => {
      const student = await prisma.student.findUnique({
        where: { id: existing.studentId },
        select: { userId: true },
      });
      if (!student?.userId) return;

      const label =
        status === 'RESOLVED'
          ? 'Resolved'
          : status === 'REJECTED'
            ? 'Rejected'
            : status === 'IN_PROGRESS'
              ? 'In Progress'
              : 'Updated';

      const detail =
        status === 'RESOLVED' && resolution
          ? ` — ${resolution}`
          : status === 'REJECTED' && rejectionReason
            ? ` — Reason: ${rejectionReason}`
            : '';

      await createSystemNotification({
        userId: student.userId,
        title: `Hostel Complaint ${label}`,
        message: `Your complaint "${existing.subject}" is now ${label}${detail}.`,
        type: 'ANNOUNCEMENT',
        link: '/hostel',
      });
    }).catch(() => {});

    res.json({ success: true, message: `Complaint marked as ${status.replace('_', ' ')}` });
  } catch (err: any) {
    console.error('Error updating hostel complaint:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to update complaint' });
  }
};
