import { Response } from 'express';
import { randomUUID } from 'crypto';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middlewares/auth';
import { ensureHRTables } from '../utils/ensureHRTables';

function getTodayUtcBounds() {
  const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const y = istNow.getUTCFullYear();
  const m = istNow.getUTCMonth();
  const d = istNow.getUTCDate();
  const start = new Date(Date.UTC(y, m, d) - 12 * 60 * 60 * 1000);
  const end = new Date(Date.UTC(y, m, d + 1) + 12 * 60 * 60 * 1000);
  const ymd = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return { start, end, ymd, month: m + 1, year: y };
}

function toIstYmd(dt: Date): string {
  const ist = new Date(dt.getTime() + 5.5 * 60 * 60 * 1000);
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}-${String(
    ist.getUTCDate()
  ).padStart(2, '0')}`;
}

// 1. HR Hub Overview KPIs
export const getHROverview = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const { start, end, ymd, month, year } = getTodayUtcBounds();

    const [
      teachers,
      nonTeachingRows,
      todayAttRows,
      pendingLeavesCount,
      monthSalaries,
      deptCountRows,
      desigCountRows,
      docCountRows,
    ] = await Promise.all([
      prisma.teacher.findMany({
        where: { user: { isActive: true } },
        select: { id: true },
      }),
      prisma.$queryRawUnsafe(
        `SELECT COUNT(*)::int AS cnt FROM "HrStaffMember" WHERE "status" = 'ACTIVE';`
      ) as Promise<any[]>,
      prisma.teacherAttendance.findMany({
        where: { date: { gte: start, lt: end } },
      }),
      prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
      prisma.salary.findMany({
        where: { month, year },
        select: { status: true, netSalary: true },
      }),
      prisma.$queryRawUnsafe(`SELECT COUNT(*)::int AS cnt FROM "HrDepartment" WHERE "isActive" = true;`) as Promise<any[]>,
      prisma.$queryRawUnsafe(`SELECT COUNT(*)::int AS cnt FROM "HrDesignation" WHERE "isActive" = true;`) as Promise<any[]>,
      prisma.$queryRawUnsafe(`SELECT COUNT(*)::int AS cnt FROM "HrStaffDocument";`) as Promise<any[]>,
    ]);

    const teachingCount = teachers.length;
    const nonTeachingCount = Number(nonTeachingRows?.[0]?.cnt ?? 0);
    const totalStaff = teachingCount + nonTeachingCount;

    const todayFiltered = todayAttRows.filter((a) => toIstYmd(a.date) === ymd);
    const presentToday = todayFiltered.filter(
      (a) => String(a.status || '').toUpperCase() === 'PRESENT'
    ).length;

    const totalPayroll = monthSalaries.reduce((acc, s) => acc + Number(s.netSalary || 0), 0);
    const paidSlips = monthSalaries.filter((s) => String(s.status || '').toUpperCase() === 'PAID').length;

    res.json({
      success: true,
      data: {
        totalStaff,
        teachingCount,
        nonTeachingCount,
        presentToday,
        attendanceMarkedToday: todayFiltered.length,
        pendingLeaves: pendingLeavesCount,
        currentMonth: month,
        currentYear: year,
        totalPayroll,
        paidSlips,
        totalSlips: monthSalaries.length,
        departmentsCount: Number(deptCountRows?.[0]?.cnt ?? 0),
        designationsCount: Number(desigCountRows?.[0]?.cnt ?? 0),
        documentsCount: Number(docCountRows?.[0]?.cnt ?? 0),
      },
    });
  } catch (err: any) {
    console.error('getHROverview error:', err);
    res.status(500).json({ success: false, message: 'Failed to load HR overview' });
  }
};

// 2. Departments CRUD
export const getDepartments = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrDepartment" ORDER BY "name" ASC;`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('getDepartments error:', err);
    res.status(500).json({ success: false, message: 'Failed to load departments' });
  }
};

export const createDepartment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const name = String(req.body.name || '').trim();
    const code = String(req.body.code || '').trim().toUpperCase();
    const headName = String(req.body.headName || '').trim();
    const description = String(req.body.description || '').trim();

    if (!name) {
      res.status(400).json({ success: false, message: 'Department name is required' });
      return;
    }

    const id = randomUUID();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "HrDepartment" ("id", "name", "code", "headName", "description", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP);`,
      id,
      name,
      code,
      headName,
      description
    );
    const created: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrDepartment" WHERE "id" = $1 LIMIT 1;`,
      id
    );
    res.status(201).json({ success: true, data: created[0], message: 'Department created' });
  } catch (err: any) {
    if (String(err?.message || '').toLowerCase().includes('unique')) {
      res.status(409).json({ success: false, message: 'Department with this name already exists' });
      return;
    }
    res.status(500).json({ success: false, message: 'Failed to create department' });
  }
};

export const updateDepartment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const { id } = req.params;
    const name = String(req.body.name || '').trim();
    const code = String(req.body.code || '').trim().toUpperCase();
    const headName = String(req.body.headName || '').trim();
    const description = String(req.body.description || '').trim();
    const isActive = req.body.isActive !== false;

    await prisma.$executeRawUnsafe(
      `UPDATE "HrDepartment"
       SET "name" = $1, "code" = $2, "headName" = $3, "description" = $4, "isActive" = $5, "updatedAt" = CURRENT_TIMESTAMP
       WHERE "id" = $6;`,
      name,
      code,
      headName,
      description,
      isActive,
      id
    );
    res.json({ success: true, message: 'Department updated' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update department' });
  }
};

export const deleteDepartment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    await prisma.$executeRawUnsafe(`DELETE FROM "HrDepartment" WHERE "id" = $1;`, req.params.id);
    res.json({ success: true, message: 'Department deleted' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete department' });
  }
};

// 3. Designations CRUD
export const getDesignations = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrDesignation" ORDER BY "levelOrder" ASC, "name" ASC;`
    );
    res.json({ success: true, data: rows });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to load designations' });
  }
};

export const createDesignation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const name = String(req.body.name || '').trim();
    const category = String(req.body.category || 'TEACHING').trim().toUpperCase();
    const levelOrder = Math.max(1, parseInt(String(req.body.levelOrder || '10'), 10) || 10);

    if (!name) {
      res.status(400).json({ success: false, message: 'Designation name is required' });
      return;
    }

    const id = randomUUID();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "HrDesignation" ("id", "name", "category", "levelOrder", "updatedAt")
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP);`,
      id,
      name,
      category,
      levelOrder
    );
    const created: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrDesignation" WHERE "id" = $1 LIMIT 1;`,
      id
    );
    res.status(201).json({ success: true, data: created[0], message: 'Designation created' });
  } catch (err: any) {
    if (String(err?.message || '').toLowerCase().includes('unique')) {
      res.status(409).json({ success: false, message: 'Designation already exists' });
      return;
    }
    res.status(500).json({ success: false, message: 'Failed to create designation' });
  }
};

export const deleteDesignation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    await prisma.$executeRawUnsafe(`DELETE FROM "HrDesignation" WHERE "id" = $1;`, req.params.id);
    res.json({ success: true, message: 'Designation deleted' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete designation' });
  }
};

// 4. Unified Staff Directory (Teaching from Teacher table + Non-Teaching/Support from HrStaffMember)
export const getUnifiedStaff = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const [teachers, nonTeachingRows, rawTeacherExtras, docCountRows] = await Promise.all([
      prisma.teacher.findMany({
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              photoUrl: true,
              isActive: true,
            },
          },
        },
        orderBy: { employeeId: 'asc' },
      }),
      prisma.$queryRawUnsafe(
        `SELECT * FROM "HrStaffMember" ORDER BY "employeeCode" ASC;`
      ) as Promise<any[]>,
      prisma.$queryRawUnsafe(
        `SELECT "id", "designation", "gender", "address", "aadhaarNo" FROM "Teacher";`
      ).catch(() => []) as Promise<any[]>,
      prisma.$queryRawUnsafe(
        `SELECT "staffType", "staffId", COUNT(*)::int AS cnt FROM "HrStaffDocument" GROUP BY "staffType", "staffId";`
      ) as Promise<any[]>,
    ]);

    const extraMap = new Map<string, any>();
    (rawTeacherExtras || []).forEach((r) => extraMap.set(r.id, r));

    const docCountMap = new Map<string, number>();
    (docCountRows || []).forEach((r) => {
      docCountMap.set(`${r.staffType}__${r.staffId}`, Number(r.cnt || 0));
    });

    const teachingList = teachers.map((t: any) => {
      const ex = extraMap.get(t.id) || {};
      return {
        id: t.id,
        staffType: 'TEACHER' as const,
        employeeCode: t.employeeId,
        fullName: t.user?.name || 'Teacher',
        phone: t.user?.phone || '',
        email: t.user?.email || '',
        category: 'TEACHING',
        departmentName: t.specialization || 'Academic Wing',
        designationName: ex.designation || 'Teacher',
        qualification: t.qualification || '',
        gender: ex.gender || 'MALE',
        joiningDate: t.joiningDate ? new Date(t.joiningDate).toISOString().slice(0, 10) : '',
        status: t.user?.isActive === false ? 'INACTIVE' : 'ACTIVE',
        photoUrl: t.user?.photoUrl || null,
        address: ex.address || '',
        docsCount: docCountMap.get(`TEACHER__${t.id}`) || 0,
      };
    });

    const nonTeachingList = (nonTeachingRows || []).map((s: any) => ({
      id: s.id,
      staffType: 'STAFF' as const,
      employeeCode: s.employeeCode,
      fullName: s.fullName,
      phone: s.phone || '',
      email: s.email || '',
      category: s.category || 'NON_TEACHING',
      departmentId: s.departmentId || '',
      departmentName: s.departmentName || 'Administration & Accounts',
      designationId: s.designationId || '',
      designationName: s.designationName || 'Staff',
      qualification: '',
      gender: s.gender || 'MALE',
      joiningDate: s.joiningDate || '',
      basicSalary: Number(s.basicSalary || 0),
      status: s.status || 'ACTIVE',
      photoUrl: s.photoUrl || null,
      address: s.address || '',
      notes: s.notes || '',
      docsCount: docCountMap.get(`STAFF__${s.id}`) || 0,
    }));

    res.json({
      success: true,
      data: [...teachingList, ...nonTeachingList],
    });
  } catch (err) {
    console.error('getUnifiedStaff error:', err);
    res.status(500).json({ success: false, message: 'Failed to load staff directory' });
  }
};

export const createNonTeachingStaff = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const fullName = String(req.body.fullName || '').trim();
    if (!fullName) {
      res.status(400).json({ success: false, message: 'Full name is required' });
      return;
    }

    let employeeCode = String(req.body.employeeCode || '').trim().toUpperCase();
    if (!employeeCode) {
      const cntRows: any[] = await prisma.$queryRawUnsafe(
        `SELECT COUNT(*)::int AS cnt FROM "HrStaffMember";`
      );
      const nextNum = Number(cntRows?.[0]?.cnt ?? 0) + 1;
      employeeCode = `STF-${String(nextNum).padStart(3, '0')}`;
    }

    const id = randomUUID();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "HrStaffMember" (
        "id", "employeeCode", "fullName", "phone", "email", "category",
        "departmentId", "departmentName", "designationId", "designationName",
        "gender", "joiningDate", "basicSalary", "status", "address", "photoUrl", "notes", "updatedAt"
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10,
        $11, $12, $13, $14, $15, $16, $17, CURRENT_TIMESTAMP
      );`,
      id,
      employeeCode,
      fullName,
      String(req.body.phone || '').trim(),
      String(req.body.email || '').trim(),
      String(req.body.category || 'NON_TEACHING').trim().toUpperCase(),
      req.body.departmentId ? String(req.body.departmentId) : null,
      String(req.body.departmentName || '').trim(),
      req.body.designationId ? String(req.body.designationId) : null,
      String(req.body.designationName || '').trim(),
      String(req.body.gender || 'MALE').trim().toUpperCase(),
      String(req.body.joiningDate || new Date().toISOString().slice(0, 10)).trim(),
      Number(req.body.basicSalary || 0) || 0,
      String(req.body.status || 'ACTIVE').trim().toUpperCase(),
      String(req.body.address || '').trim(),
      req.body.photoUrl ? String(req.body.photoUrl).trim() : null,
      String(req.body.notes || '').trim()
    );

    const created: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrStaffMember" WHERE "id" = $1 LIMIT 1;`,
      id
    );
    res.status(201).json({ success: true, data: created[0], message: 'Staff member added successfully' });
  } catch (err: any) {
    if (String(err?.message || '').toLowerCase().includes('unique')) {
      res.status(409).json({ success: false, message: 'Employee code already exists' });
      return;
    }
    console.error('createNonTeachingStaff error:', err);
    res.status(500).json({ success: false, message: 'Failed to add staff member' });
  }
};

export const updateNonTeachingStaff = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const { id } = req.params;
    await prisma.$executeRawUnsafe(
      `UPDATE "HrStaffMember"
       SET "fullName" = $1, "phone" = $2, "email" = $3, "category" = $4,
           "departmentName" = $5, "designationName" = $6, "gender" = $7,
           "joiningDate" = $8, "basicSalary" = $9, "status" = $10,
           "address" = $11, "notes" = $12, "updatedAt" = CURRENT_TIMESTAMP
       WHERE "id" = $13;`,
      String(req.body.fullName || '').trim(),
      String(req.body.phone || '').trim(),
      String(req.body.email || '').trim(),
      String(req.body.category || 'NON_TEACHING').trim().toUpperCase(),
      String(req.body.departmentName || '').trim(),
      String(req.body.designationName || '').trim(),
      String(req.body.gender || 'MALE').trim().toUpperCase(),
      String(req.body.joiningDate || '').trim(),
      Number(req.body.basicSalary || 0) || 0,
      String(req.body.status || 'ACTIVE').trim().toUpperCase(),
      String(req.body.address || '').trim(),
      String(req.body.notes || '').trim(),
      id
    );
    res.json({ success: true, message: 'Staff member updated' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update staff member' });
  }
};

export const deleteNonTeachingStaff = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    await prisma.$executeRawUnsafe(`DELETE FROM "HrStaffMember" WHERE "id" = $1;`, req.params.id);
    res.json({ success: true, message: 'Staff member deleted' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete staff member' });
  }
};

// 5. Staff Documents Management
export const getStaffDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const staffId = String(req.query.staffId || '').trim();
    const rows: any[] = staffId
      ? await prisma.$queryRawUnsafe(
          `SELECT * FROM "HrStaffDocument" WHERE "staffId" = $1 ORDER BY "uploadedAt" DESC;`,
          staffId
        )
      : await prisma.$queryRawUnsafe(
          `SELECT * FROM "HrStaffDocument" ORDER BY "uploadedAt" DESC;`
        );
    res.json({ success: true, data: rows });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to load staff documents' });
  }
};

export const createStaffDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const staffId = String(req.body.staffId || '').trim();
    const staffName = String(req.body.staffName || '').trim();
    const fileUrl = String(req.body.fileUrl || '').trim();
    if (!staffId || !staffName || !fileUrl) {
      res.status(400).json({ success: false, message: 'Staff member and document file/URL are required' });
      return;
    }

    const id = randomUUID();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "HrStaffDocument" (
        "id", "staffType", "staffId", "staffName", "docType", "docTitle", "docNumber", "fileUrl", "isVerified", "remarks"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10);`,
      id,
      String(req.body.staffType || 'TEACHER').toUpperCase(),
      staffId,
      staffName,
      String(req.body.docType || 'OTHER').toUpperCase(),
      String(req.body.docTitle || req.body.docType || 'Document').trim(),
      String(req.body.docNumber || '').trim(),
      fileUrl,
      Boolean(req.body.isVerified),
      String(req.body.remarks || '').trim()
    );
    const created: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrStaffDocument" WHERE "id" = $1 LIMIT 1;`,
      id
    );
    res.status(201).json({ success: true, data: created[0], message: 'Document saved to staff vault' });
  } catch (err) {
    console.error('createStaffDocument error:', err);
    res.status(500).json({ success: false, message: 'Failed to save document' });
  }
};

export const verifyStaffDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const isVerified = req.body.isVerified !== false;
    const verifier = String((req as any).user?.name || 'Admin').trim();
    await prisma.$executeRawUnsafe(
      `UPDATE "HrStaffDocument" SET "isVerified" = $1, "verifiedBy" = $2 WHERE "id" = $3;`,
      isVerified,
      isVerified ? verifier : '',
      req.params.id
    );
    res.json({ success: true, message: isVerified ? 'Document verified' : 'Verification removed' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update verification' });
  }
};

export const deleteStaffDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    await prisma.$executeRawUnsafe(`DELETE FROM "HrStaffDocument" WHERE "id" = $1;`, req.params.id);
    res.json({ success: true, message: 'Document deleted' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete document' });
  }
};

// 6. Centralized 6-in-1 HR Reports API
export const getHRReports = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const reportType = String(req.query.type || 'STAFF_DETAILS').toUpperCase();
    const now = getTodayUtcBounds();
    const month = parseInt(String(req.query.month || now.month), 10) || now.month;
    const year = parseInt(String(req.query.year || now.year), 10) || now.year;

    if (reportType === 'ATTENDANCE') {
      const rangeStart = new Date(Date.UTC(year, month - 1, 1) - 12 * 60 * 60 * 1000);
      const rangeEnd = new Date(Date.UTC(year, month, 1) + 12 * 60 * 60 * 1000);
      const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;
      const [teachers, records] = await Promise.all([
        prisma.teacher.findMany({
          where: { user: { isActive: true } },
          include: { user: { select: { name: true, phone: true } } },
          orderBy: { employeeId: 'asc' },
        }),
        prisma.teacherAttendance.findMany({
          where: { date: { gte: rangeStart, lt: rangeEnd } },
        }),
      ]);
      const rows = teachers.map((t) => {
        const myRecs = records.filter(
          (r) => r.teacherId === t.id && toIstYmd(r.date).startsWith(monthPrefix)
        );
        const present = myRecs.filter((r) => r.status === 'PRESENT').length;
        const absent = myRecs.filter((r) => r.status === 'ABSENT').length;
        const leave = myRecs.filter((r) => r.status === 'LEAVE').length;
        const halfDay = myRecs.filter((r) => r.status === 'HALF_DAY').length;
        return {
          employeeCode: t.employeeId,
          name: t.user?.name || '-',
          department: t.specialization || 'Academic',
          present,
          absent,
          leave,
          halfDay,
          totalMarked: myRecs.length,
        };
      });
      res.json({ success: true, data: { reportType, month, year, rows } });
      return;
    }

    if (reportType === 'SALARY') {
      const salaries = await prisma.salary.findMany({
        where: { month, year },
        include: {
          teacher: {
            include: { user: { select: { name: true } } },
          },
        },
        orderBy: { teacher: { employeeId: 'asc' } },
      });
      const rows = salaries.map((s) => ({
        employeeCode: s.teacher?.employeeId || '-',
        name: s.teacher?.user?.name || '-',
        basicSalary: s.basicSalary,
        allowances: s.allowances,
        deductions: s.deductions,
        netSalary: s.netSalary,
        status: s.status,
        paidDate: (s as any).paymentDate
          ? new Date((s as any).paymentDate).toISOString().slice(0, 10)
          : s.createdAt
            ? new Date(s.createdAt).toISOString().slice(0, 10)
            : '-',
      }));
      res.json({ success: true, data: { reportType, month, year, rows } });
      return;
    }

    if (reportType === 'LEAVE') {
      const leaves = await prisma.leaveRequest.findMany({
        orderBy: { createdAt: 'desc' },
        take: 300,
      });
      const userIds = Array.from(new Set(leaves.map((l) => l.userId).filter(Boolean)));
      const leaveUsers = userIds.length
        ? await prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, name: true, role: true },
          })
        : [];
      const userMap = new Map(leaveUsers.map((u) => [u.id, u]));
      const rows = leaves.map((l) => {
        const u = userMap.get(l.userId);
        return {
          name: u?.name || '-',
          role: u?.role || '-',
          type: l.type,
          startDate: l.startDate ? new Date(l.startDate).toISOString().slice(0, 10) : '-',
          endDate: l.endDate ? new Date(l.endDate).toISOString().slice(0, 10) : '-',
          reason: l.reason,
          status: l.status,
        };
      });
      res.json({ success: true, data: { reportType, month, year, rows } });
      return;
    }

    // STAFF_DETAILS, DEPARTMENT_WISE, JOINING_RESIGNATION
    const [teachers, nonTeachingRows] = await Promise.all([
      prisma.teacher.findMany({
        include: { user: { select: { name: true, phone: true, email: true, isActive: true } } },
        orderBy: { employeeId: 'asc' },
      }),
      prisma.$queryRawUnsafe(`SELECT * FROM "HrStaffMember" ORDER BY "employeeCode" ASC;`) as Promise<any[]>,
    ]);

    const combined = [
      ...teachers.map((t) => ({
        employeeCode: t.employeeId,
        name: t.user?.name || '-',
        category: 'TEACHING',
        department: t.specialization || 'Academic Wing',
        designation: t.qualification || 'Teacher',
        phone: t.user?.phone || '-',
        joiningDate: t.joiningDate ? new Date(t.joiningDate).toISOString().slice(0, 10) : '-',
        status: t.user?.isActive === false ? 'RESIGNED / INACTIVE' : 'ACTIVE',
      })),
      ...(nonTeachingRows || []).map((s) => ({
        employeeCode: s.employeeCode,
        name: s.fullName,
        category: s.category || 'NON_TEACHING',
        department: s.departmentName || 'Administration',
        designation: s.designationName || 'Staff',
        phone: s.phone || '-',
        joiningDate: s.joiningDate || '-',
        status: s.status || 'ACTIVE',
      })),
    ];

    if (reportType === 'DEPARTMENT_WISE') {
      const grouped = new Map<string, { department: string; total: number; teaching: number; nonTeaching: number; active: number }>();
      for (const r of combined) {
        const dept = r.department || 'General';
        const cur = grouped.get(dept) || { department: dept, total: 0, teaching: 0, nonTeaching: 0, active: 0 };
        cur.total += 1;
        if (r.category === 'TEACHING') cur.teaching += 1;
        else cur.nonTeaching += 1;
        if (r.status === 'ACTIVE') cur.active += 1;
        grouped.set(dept, cur);
      }
      res.json({ success: true, data: { reportType, month, year, rows: Array.from(grouped.values()) } });
      return;
    }

    res.json({ success: true, data: { reportType, month, year, rows: combined } });
  } catch (err) {
    console.error('getHRReports error:', err);
    res.status(500).json({ success: false, message: 'Failed to generate HR report' });
  }
};

// ═════════════════════════════════════════════════════════════════════════════
// PHASE 2: BIOMETRIC / LATE ENTRY + PF / ESI STATUTORY + RESIGNATION & CERT
// ═════════════════════════════════════════════════════════════════════════════

function parseTimeToMinutes(hhmm?: string | null): number | null {
  const m = String(hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

export const getStatutoryConfig = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrStatutoryConfig" WHERE "id" = '1' LIMIT 1;`
    );
    res.json({ success: true, data: rows?.[0] || null });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to load statutory config' });
  }
};

export const updateStatutoryConfig = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const {
      pfEnabled = true,
      pfEmployeePercent = 12,
      pfEmployerPercent = 12,
      esiEnabled = true,
      esiEmployeePercent = 0.75,
      esiEmployerPercent = 3.25,
      esiWageCeiling = 21000,
      shiftStartTime = '09:00',
      graceMinutes = 15,
      shiftEndTime = '16:00',
    } = req.body;

    await prisma.$executeRawUnsafe(
      `UPDATE "HrStatutoryConfig"
       SET "pfEnabled" = $1, "pfEmployeePercent" = $2, "pfEmployerPercent" = $3,
           "esiEnabled" = $4, "esiEmployeePercent" = $5, "esiEmployerPercent" = $6,
           "esiWageCeiling" = $7, "shiftStartTime" = $8, "graceMinutes" = $9,
           "shiftEndTime" = $10, "updatedAt" = CURRENT_TIMESTAMP
       WHERE "id" = '1';`,
      Boolean(pfEnabled),
      Number(pfEmployeePercent) || 0,
      Number(pfEmployerPercent) || 0,
      Boolean(esiEnabled),
      Number(esiEmployeePercent) || 0,
      Number(esiEmployerPercent) || 0,
      Number(esiWageCeiling) || 21000,
      String(shiftStartTime || '09:00').trim(),
      Math.max(0, parseInt(String(graceMinutes || '15'), 10) || 0),
      String(shiftEndTime || '16:00').trim()
    );
    const updated: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrStatutoryConfig" WHERE "id" = '1' LIMIT 1;`
    );
    res.json({ success: true, data: updated[0], message: 'HR rules & statutory config saved' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update statutory config' });
  }
};

export const getBiometricLogs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const dateFilter = String(req.query.date || '').trim();
    const monthPrefix = String(req.query.monthPrefix || '').trim();

    let rows: any[] = [];
    if (dateFilter) {
      rows = await prisma.$queryRawUnsafe(
        `SELECT * FROM "HrAttendanceLog" WHERE "logDate" = $1 ORDER BY "isLate" DESC, "checkInTime" ASC;`,
        dateFilter
      );
    } else if (monthPrefix) {
      rows = await prisma.$queryRawUnsafe(
        `SELECT * FROM "HrAttendanceLog" WHERE "logDate" LIKE $1 ORDER BY "logDate" DESC, "checkInTime" ASC;`,
        `${monthPrefix}%`
      );
    } else {
      rows = await prisma.$queryRawUnsafe(
        `SELECT * FROM "HrAttendanceLog" ORDER BY "logDate" DESC, "createdAt" DESC LIMIT 250;`
      );
    }
    res.json({ success: true, data: rows });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to load biometric & punch logs' });
  }
};

export const saveBiometricLogs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const entries = Array.isArray(req.body.entries) ? req.body.entries : [req.body];
    if (entries.length === 0) {
      res.status(400).json({ success: false, message: 'No attendance punch entries provided' });
      return;
    }

    const cfgRows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrStatutoryConfig" WHERE "id" = '1' LIMIT 1;`
    );
    const cfg = cfgRows?.[0] || {
      shiftStartTime: '09:00',
      graceMinutes: 15,
      shiftEndTime: '16:00',
    };

    const startMins = (parseTimeToMinutes(cfg.shiftStartTime) ?? 540) + Number(cfg.graceMinutes ?? 15);
    const endMins = parseTimeToMinutes(cfg.shiftEndTime) ?? 960;

    let savedCount = 0;
    for (const item of entries) {
      const staffId = String(item.staffId || '').trim();
      const staffName = String(item.staffName || '').trim();
      const logDate = String(item.logDate || '').trim();
      if (!staffId || !staffName || !logDate) continue;

      const checkInTime = String(item.checkInTime || '').trim();
      const checkOutTime = String(item.checkOutTime || '').trim();
      const inMins = parseTimeToMinutes(checkInTime);
      const outMins = parseTimeToMinutes(checkOutTime);

      const isLate = inMins !== null && inMins > startMins;
      const lateMinutes = isLate && inMins !== null ? inMins - startMins : 0;
      const isEarlyExit = outMins !== null && outMins < endMins;
      const earlyMinutes = isEarlyExit && outMins !== null ? endMins - outMins : 0;

      await prisma.$executeRawUnsafe(
        `INSERT INTO "HrAttendanceLog" (
          "id", "staffType", "staffId", "employeeCode", "staffName", "logDate",
          "checkInTime", "checkOutTime", "source", "isLate", "lateMinutes",
          "isEarlyExit", "earlyMinutes", "remarks"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        ON CONFLICT ("staffId", "logDate") DO UPDATE SET
          "checkInTime" = EXCLUDED."checkInTime",
          "checkOutTime" = EXCLUDED."checkOutTime",
          "source" = EXCLUDED."source",
          "isLate" = EXCLUDED."isLate",
          "lateMinutes" = EXCLUDED."lateMinutes",
          "isEarlyExit" = EXCLUDED."isEarlyExit",
          "earlyMinutes" = EXCLUDED."earlyMinutes",
          "remarks" = EXCLUDED."remarks";`,
        randomUUID(),
        String(item.staffType || 'TEACHER').toUpperCase(),
        staffId,
        String(item.employeeCode || '').trim(),
        staffName,
        logDate,
        checkInTime,
        checkOutTime,
        String(item.source || 'BIOMETRIC').toUpperCase(),
        isLate,
        lateMinutes,
        isEarlyExit,
        earlyMinutes,
        String(item.remarks || '').trim()
      );
      savedCount++;
    }

    res.status(201).json({
      success: true,
      message: `${savedCount} biometric/punch record(s) processed`,
    });
  } catch (err) {
    console.error('saveBiometricLogs error:', err);
    res.status(500).json({ success: false, message: 'Failed to save biometric punch logs' });
  }
};

export const deleteBiometricLog = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    await prisma.$executeRawUnsafe(`DELETE FROM "HrAttendanceLog" WHERE "id" = $1;`, req.params.id);
    res.json({ success: true, message: 'Punch log deleted' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete punch log' });
  }
};

export const getPfEsiReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const now = getTodayUtcBounds();
    const month = parseInt(String(req.query.month || now.month), 10) || now.month;
    const year = parseInt(String(req.query.year || now.year), 10) || now.year;

    const [cfgRows, teachers, salaries] = await Promise.all([
      prisma.$queryRawUnsafe(`SELECT * FROM "HrStatutoryConfig" WHERE "id" = '1' LIMIT 1;`) as Promise<any[]>,
      prisma.teacher.findMany({
        where: { user: { isActive: true } },
        include: { user: { select: { name: true } } },
        orderBy: { employeeId: 'asc' },
      }),
      prisma.salary.findMany({
        where: { month, year },
      }),
    ]);

    const cfg = cfgRows?.[0] || {
      pfEnabled: true,
      pfEmployeePercent: 12,
      pfEmployerPercent: 12,
      esiEnabled: true,
      esiEmployeePercent: 0.75,
      esiEmployerPercent: 3.25,
      esiWageCeiling: 21000,
    };

    const salaryMap = new Map<string, any>();
    salaries.forEach((s) => salaryMap.set(s.teacherId, s));

    const profileRows = (await prisma
      .$queryRawUnsafe(`SELECT "teacherId", "basicSalary" FROM "StaffSalaryProfile";`)
      .catch(() => [])) as any[];
    const profileSalaryMap = new Map<string, number>();
    profileRows.forEach((p) => profileSalaryMap.set(String(p.teacherId), Number(p.basicSalary || 0)));

    const rows = teachers.map((t) => {
      const sal = salaryMap.get(t.id);
      const basic = Number(sal?.basicSalary ?? profileSalaryMap.get(t.id) ?? 0);
      const gross = basic + Number(sal?.allowances ?? 0);

      const pfEmployee = cfg.pfEnabled ? Math.round((basic * Number(cfg.pfEmployeePercent)) / 100) : 0;
      const pfEmployer = cfg.pfEnabled ? Math.round((basic * Number(cfg.pfEmployerPercent)) / 100) : 0;

      const esiEligible = cfg.esiEnabled && gross > 0 && gross <= Number(cfg.esiWageCeiling || 21000);
      const esiEmployee = esiEligible ? Math.round((gross * Number(cfg.esiEmployeePercent)) / 100) : 0;
      const esiEmployer = esiEligible ? Math.round((gross * Number(cfg.esiEmployerPercent)) / 100) : 0;

      return {
        teacherId: t.id,
        employeeCode: t.employeeId,
        name: t.user?.name || '-',
        basicSalary: basic,
        grossSalary: gross,
        pfEmployee,
        pfEmployer,
        totalPf: pfEmployee + pfEmployer,
        esiEligible,
        esiEmployee,
        esiEmployer,
        totalEsi: esiEmployee + esiEmployer,
        totalStatutory: pfEmployee + pfEmployer + esiEmployee + esiEmployer,
      };
    });

    res.json({ success: true, data: { config: cfg, month, year, rows } });
  } catch (err) {
    console.error('getPfEsiReport error:', err);
    res.status(500).json({ success: false, message: 'Failed to compute PF/ESI report' });
  }
};

export const getResignations = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrResignation" ORDER BY "createdAt" DESC;`
    );
    res.json({ success: true, data: rows });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to load resignation requests' });
  }
};

export const createResignation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const staffId = String(req.body.staffId || '').trim();
    const staffName = String(req.body.staffName || '').trim();
    const resignationDate = String(req.body.resignationDate || '').trim();
    const lastWorkingDay = String(req.body.lastWorkingDay || '').trim();

    if (!staffId || !staffName || !resignationDate || !lastWorkingDay) {
      res.status(400).json({
        success: false,
        message: 'Staff member, resignation date, and last working day are required',
      });
      return;
    }

    const id = randomUUID();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "HrResignation" (
        "id", "staffType", "staffId", "employeeCode", "staffName", "designation", "department",
        "joiningDate", "resignationDate", "lastWorkingDay", "reason", "noticePeriodDays", "status", "updatedAt"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'PENDING', CURRENT_TIMESTAMP);`,
      id,
      String(req.body.staffType || 'TEACHER').toUpperCase(),
      staffId,
      String(req.body.employeeCode || '').trim(),
      staffName,
      String(req.body.designation || '').trim(),
      String(req.body.department || '').trim(),
      String(req.body.joiningDate || '').trim(),
      resignationDate,
      lastWorkingDay,
      String(req.body.reason || '').trim(),
      Math.max(0, parseInt(String(req.body.noticePeriodDays || '30'), 10) || 30)
    );
    const created: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrResignation" WHERE "id" = $1 LIMIT 1;`,
      id
    );
    res.status(201).json({ success: true, data: created[0], message: 'Resignation request recorded' });
  } catch (err) {
    console.error('createResignation error:', err);
    res.status(500).json({ success: false, message: 'Failed to submit resignation request' });
  }
};

export const updateResignationStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const { id } = req.params;
    const status = String(req.body.status || 'APPROVED').toUpperCase();
    const exitClearanceNote = String(req.body.exitClearanceNote || '').trim();
    const approver = String((req as any).user?.name || 'Principal / Admin').trim();

    const existingRows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrResignation" WHERE "id" = $1 LIMIT 1;`,
      id
    );
    if (!existingRows[0]) {
      res.status(404).json({ success: false, message: 'Resignation record not found' });
      return;
    }

    let certificateNo = String(existingRows[0].certificateNo || '').trim();
    let issuedAt = String(existingRows[0].issuedAt || '').trim();
    if ((status === 'APPROVED' || status === 'COMPLETED') && !certificateNo) {
      const cntRows: any[] = await prisma.$queryRawUnsafe(
        `SELECT COUNT(*)::int AS cnt FROM "HrResignation" WHERE "certificateNo" <> '';`
      );
      const nextNum = Number(cntRows?.[0]?.cnt ?? 0) + 1;
      certificateNo = `EXP-${new Date().getFullYear()}-${String(nextNum).padStart(3, '0')}`;
      issuedAt = new Date().toISOString().slice(0, 10);
    }

    await prisma.$executeRawUnsafe(
      `UPDATE "HrResignation"
       SET "status" = $1, "exitClearanceNote" = $2, "certificateNo" = $3,
           "issuedAt" = $4, "approvedBy" = $5, "updatedAt" = CURRENT_TIMESTAMP
       WHERE "id" = $6;`,
      status,
      exitClearanceNote,
      certificateNo,
      issuedAt,
      approver,
      id
    );
    const updated: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrResignation" WHERE "id" = $1 LIMIT 1;`,
      id
    );
    res.json({ success: true, data: updated[0], message: `Resignation marked as ${status}` });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update resignation status' });
  }
};

export const deleteResignation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    await prisma.$executeRawUnsafe(`DELETE FROM "HrResignation" WHERE "id" = $1;`, req.params.id);
    res.json({ success: true, message: 'Resignation record deleted' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete resignation record' });
  }
};

// ═════════════════════════════════════════════════════════════════════════════
// PHASE 3: STAFF PERFORMANCE, WORK REPORTS, TRAINING, STAFF NOTICES & COMPLAINTS
// ═════════════════════════════════════════════════════════════════════════════

export const getPerformanceOverview = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const [reviews, workReports, trainings, teachers, teacherAtt, subjectAssignments] = await Promise.all([
      prisma.$queryRawUnsafe(`SELECT * FROM "HrPerformanceReview" ORDER BY "createdAt" DESC;`) as Promise<any[]>,
      prisma.$queryRawUnsafe(`SELECT * FROM "HrWorkReport" ORDER BY "reportDate" DESC, "createdAt" DESC LIMIT 200;`) as Promise<any[]>,
      prisma.$queryRawUnsafe(`SELECT * FROM "HrTrainingRecord" ORDER BY "trainingDate" DESC, "createdAt" DESC;`) as Promise<any[]>,
      prisma.teacher.findMany({
        where: { user: { isActive: true } },
        include: { user: { select: { name: true } } },
        orderBy: { employeeId: 'asc' },
      }),
      prisma.teacherAttendance.findMany({
        select: { teacherId: true, status: true },
      }),
      prisma.classSubjectTeacher.findMany({
        select: { teacherId: true, subjectId: true },
      }),
    ]);

    const attByTeacher = new Map<string, { present: number; total: number }>();
    for (const a of teacherAtt) {
      const cur = attByTeacher.get(a.teacherId) || { present: 0, total: 0 };
      cur.total += 1;
      if (String(a.status || '').toUpperCase() === 'PRESENT') cur.present += 1;
      attByTeacher.set(a.teacherId, cur);
    }

    const subjCountByTeacher = new Map<string, number>();
    for (const sa of subjectAssignments) {
      subjCountByTeacher.set(sa.teacherId, (subjCountByTeacher.get(sa.teacherId) || 0) + 1);
    }

    const teacherMetrics = teachers.map((t) => {
      const att = attByTeacher.get(t.id) || { present: 0, total: 0 };
      const attRate = att.total > 0 ? Math.round((att.present / att.total) * 100) : 100;
      const myReviews = (reviews || []).filter((r) => r.staffId === t.id);
      const avgReview =
        myReviews.length > 0
          ? Math.round(
              myReviews.reduce((acc, r) => acc + Number(r.overallScore || 0), 0) / myReviews.length
            )
          : null;
      const myTrainings = (trainings || []).filter((tr) => tr.staffId === t.id).length;
      return {
        teacherId: t.id,
        employeeCode: t.employeeId,
        name: t.user?.name || '-',
        specialization: t.specialization || 'Academic',
        subjectsAssigned: subjCountByTeacher.get(t.id) || 0,
        attendanceRate: attRate,
        markedDays: att.total,
        avgReviewScore: avgReview,
        trainingsCompleted: myTrainings,
      };
    });

    res.json({
      success: true,
      data: { reviews, workReports, trainings, teacherMetrics },
    });
  } catch (err) {
    console.error('getPerformanceOverview error:', err);
    res.status(500).json({ success: false, message: 'Failed to load performance overview' });
  }
};

export const createPerformanceReview = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const staffId = String(req.body.staffId || '').trim();
    const staffName = String(req.body.staffName || '').trim();
    const reviewPeriod = String(req.body.reviewPeriod || '').trim();
    if (!staffId || !staffName || !reviewPeriod) {
      res.status(400).json({ success: false, message: 'Staff member and review period are required' });
      return;
    }

    const pScore = Math.min(100, Math.max(0, Number(req.body.punctualityScore ?? 85)));
    const qScore = Math.min(100, Math.max(0, Number(req.body.qualityScore ?? 85)));
    const tScore = Math.min(100, Math.max(0, Number(req.body.teamworkScore ?? 85)));
    const overallScore = Math.round(((pScore + qScore + tScore) / 3) * 10) / 10;
    const rating =
      overallScore >= 90
        ? 'EXCELLENT'
        : overallScore >= 75
          ? 'GOOD'
          : overallScore >= 60
            ? 'SATISFACTORY'
            : 'NEEDS_IMPROVEMENT';

    const id = randomUUID();
    const reviewer = String((req as any).user?.name || 'Principal / Admin').trim();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "HrPerformanceReview" (
        "id", "staffType", "staffId", "employeeCode", "staffName", "reviewPeriod",
        "punctualityScore", "qualityScore", "teamworkScore", "overallScore",
        "rating", "appraisalPercent", "remarks", "reviewedBy"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14);`,
      id,
      String(req.body.staffType || 'TEACHER').toUpperCase(),
      staffId,
      String(req.body.employeeCode || '').trim(),
      staffName,
      reviewPeriod,
      pScore,
      qScore,
      tScore,
      overallScore,
      rating,
      Number(req.body.appraisalPercent || 0) || 0,
      String(req.body.remarks || '').trim(),
      reviewer
    );
    const created: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrPerformanceReview" WHERE "id" = $1 LIMIT 1;`,
      id
    );
    res.status(201).json({ success: true, data: created[0], message: 'Performance evaluation & appraisal saved' });
  } catch (err) {
    console.error('createPerformanceReview error:', err);
    res.status(500).json({ success: false, message: 'Failed to save performance evaluation' });
  }
};

export const deletePerformanceReview = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    await prisma.$executeRawUnsafe(`DELETE FROM "HrPerformanceReview" WHERE "id" = $1;`, req.params.id);
    res.json({ success: true, message: 'Evaluation deleted' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete evaluation' });
  }
};

export const createWorkReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const staffId = String(req.body.staffId || '').trim();
    const staffName = String(req.body.staffName || '').trim();
    const taskTitle = String(req.body.taskTitle || '').trim();
    if (!staffId || !staffName || !taskTitle) {
      res.status(400).json({ success: false, message: 'Staff member and task title are required' });
      return;
    }

    const id = randomUUID();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "HrWorkReport" (
        "id", "staffType", "staffId", "employeeCode", "staffName",
        "reportDate", "taskTitle", "summary", "hoursSpent", "status"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'SUBMITTED');`,
      id,
      String(req.body.staffType || 'TEACHER').toUpperCase(),
      staffId,
      String(req.body.employeeCode || '').trim(),
      staffName,
      String(req.body.reportDate || new Date().toISOString().slice(0, 10)).trim(),
      taskTitle,
      String(req.body.summary || '').trim(),
      Number(req.body.hoursSpent || 1) || 1
    );
    const created: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrWorkReport" WHERE "id" = $1 LIMIT 1;`,
      id
    );
    res.status(201).json({ success: true, data: created[0], message: 'Work report logged' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to save work report' });
  }
};

export const updateWorkReportStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const status = String(req.body.status || 'REVIEWED').toUpperCase();
    const reviewerNote = String(req.body.reviewerNote || '').trim();
    await prisma.$executeRawUnsafe(
      `UPDATE "HrWorkReport" SET "status" = $1, "reviewerNote" = $2 WHERE "id" = $3;`,
      status,
      reviewerNote,
      req.params.id
    );
    res.json({ success: true, message: `Work report marked ${status}` });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update work report' });
  }
};

export const deleteWorkReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    await prisma.$executeRawUnsafe(`DELETE FROM "HrWorkReport" WHERE "id" = $1;`, req.params.id);
    res.json({ success: true, message: 'Work report deleted' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete work report' });
  }
};

export const createTrainingRecord = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const staffId = String(req.body.staffId || '').trim();
    const staffName = String(req.body.staffName || '').trim();
    const programTitle = String(req.body.programTitle || '').trim();
    if (!staffId || !staffName || !programTitle) {
      res.status(400).json({ success: false, message: 'Staff member and training program title are required' });
      return;
    }

    const id = randomUUID();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "HrTrainingRecord" (
        "id", "staffType", "staffId", "employeeCode", "staffName",
        "programTitle", "organizer", "trainingDate", "hours", "certificateStatus", "remarks"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11);`,
      id,
      String(req.body.staffType || 'TEACHER').toUpperCase(),
      staffId,
      String(req.body.employeeCode || '').trim(),
      staffName,
      programTitle,
      String(req.body.organizer || '').trim(),
      String(req.body.trainingDate || new Date().toISOString().slice(0, 10)).trim(),
      Number(req.body.hours || 4) || 4,
      String(req.body.certificateStatus || 'COMPLETED').toUpperCase(),
      String(req.body.remarks || '').trim()
    );
    const created: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrTrainingRecord" WHERE "id" = $1 LIMIT 1;`,
      id
    );
    res.status(201).json({ success: true, data: created[0], message: 'Training record saved' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to save training record' });
  }
};

export const deleteTrainingRecord = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    await prisma.$executeRawUnsafe(`DELETE FROM "HrTrainingRecord" WHERE "id" = $1;`, req.params.id);
    res.json({ success: true, message: 'Training record deleted' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete training record' });
  }
};

export const getStaffNotices = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrStaffNotice" ORDER BY "createdAt" DESC;`
    );
    res.json({ success: true, data: rows });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to load staff notices' });
  }
};

export const createStaffNotice = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const title = String(req.body.title || '').trim();
    const content = String(req.body.content || '').trim();
    if (!title) {
      res.status(400).json({ success: false, message: 'Notice title is required' });
      return;
    }

    const id = randomUUID();
    const postedBy = String((req as any).user?.name || 'Principal / HR').trim();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "HrStaffNotice" (
        "id", "title", "content", "category", "priority", "targetCategory", "postedBy"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7);`,
      id,
      title,
      content,
      String(req.body.category || 'CIRCULAR').toUpperCase(),
      String(req.body.priority || 'NORMAL').toUpperCase(),
      String(req.body.targetCategory || 'ALL').toUpperCase(),
      postedBy
    );
    const created: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrStaffNotice" WHERE "id" = $1 LIMIT 1;`,
      id
    );
    res.status(201).json({ success: true, data: created[0], message: 'Staff notice published' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to publish staff notice' });
  }
};

export const deleteStaffNotice = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    await prisma.$executeRawUnsafe(`DELETE FROM "HrStaffNotice" WHERE "id" = $1;`, req.params.id);
    res.json({ success: true, message: 'Staff notice deleted' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete staff notice' });
  }
};

export const getStaffComplaints = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrStaffComplaint" ORDER BY "createdAt" DESC;`
    );
    res.json({ success: true, data: rows });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to load staff complaints' });
  }
};

export const createStaffComplaint = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const staffName = String(req.body.staffName || '').trim();
    const subject = String(req.body.subject || '').trim();
    if (!staffName || !subject) {
      res.status(400).json({ success: false, message: 'Staff name and complaint subject are required' });
      return;
    }

    const id = randomUUID();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "HrStaffComplaint" (
        "id", "staffType", "staffId", "staffName", "category", "subject", "description", "priority", "status"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'OPEN');`,
      id,
      String(req.body.staffType || 'TEACHER').toUpperCase(),
      String(req.body.staffId || '').trim(),
      staffName,
      String(req.body.category || 'WORKPLACE').toUpperCase(),
      subject,
      String(req.body.description || '').trim(),
      String(req.body.priority || 'MEDIUM').toUpperCase()
    );
    const created: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "HrStaffComplaint" WHERE "id" = $1 LIMIT 1;`,
      id
    );
    res.status(201).json({ success: true, data: created[0], message: 'Complaint logged to HR grievance desk' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to log complaint' });
  }
};

export const updateStaffComplaintStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    const status = String(req.body.status || 'RESOLVED').toUpperCase();
    const resolutionNote = String(req.body.resolutionNote || '').trim();
    const resolvedBy = String((req as any).user?.name || 'HR / Admin').trim();
    const resolvedAt = status === 'RESOLVED' ? new Date().toISOString().slice(0, 10) : '';
    await prisma.$executeRawUnsafe(
      `UPDATE "HrStaffComplaint"
       SET "status" = $1, "resolutionNote" = $2, "resolvedBy" = $3, "resolvedAt" = $4
       WHERE "id" = $5;`,
      status,
      resolutionNote,
      resolvedBy,
      resolvedAt,
      req.params.id
    );
    res.json({ success: true, message: `Complaint marked as ${status}` });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update complaint status' });
  }
};

export const deleteStaffComplaint = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureHRTables();
    await prisma.$executeRawUnsafe(`DELETE FROM "HrStaffComplaint" WHERE "id" = $1;`, req.params.id);
    res.json({ success: true, message: 'Complaint deleted' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete complaint' });
  }
};
