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
        paidDate: s.paidDate ? new Date(s.paidDate).toISOString().slice(0, 10) : '-',
      }));
      res.json({ success: true, data: { reportType, month, year, rows } });
      return;
    }

    if (reportType === 'LEAVE') {
      const leaves = await prisma.leaveRequest.findMany({
        include: { user: { select: { name: true, role: true, phone: true } } },
        orderBy: { createdAt: 'desc' },
        take: 300,
      });
      const rows = leaves.map((l) => ({
        name: l.user?.name || '-',
        role: l.user?.role || '-',
        type: l.type,
        startDate: l.startDate ? new Date(l.startDate).toISOString().slice(0, 10) : '-',
        endDate: l.endDate ? new Date(l.endDate).toISOString().slice(0, 10) : '-',
        reason: l.reason,
        status: l.status,
      }));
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
