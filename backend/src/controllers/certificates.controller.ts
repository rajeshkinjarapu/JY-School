import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { AuthRequest } from '../middlewares/auth';
import { prisma } from '../utils/prisma';
import { successResponse } from '../utils/response';
import { ensureCertificateTables } from '../utils/ensureCertificateTables';

const CERT_PREFIX: Record<string, string> = {
  STUDY: 'SC',
  STUDY_CONDUCT: 'SC',
  BONAFIDE: 'BF',
  TRANSFER: 'TC',
  RECORD_SHEET: 'RS',
  CONDUCT: 'CC',
  CHARACTER: 'CH',
  FEE: 'FC',
  CUSTOM: 'CT',
};

function shortYearCode(academicYear?: string | null): string {
  const raw = String(academicYear || '').trim();
  const m = raw.match(/^(\d{4})-(\d{4})$/);
  if (m) return `${m[1]}-${m[2].slice(-2)}`;
  if (/^\d{4}-\d{2}$/.test(raw)) return raw;
  const yr = new Date().getFullYear();
  return `${yr}-${String(yr + 1).slice(-2)}`;
}

async function allocateSerialNumber(certType: string, academicYear: string): Promise<string> {
  const prefix = CERT_PREFIX[certType] || 'CT';
  const yrCode = shortYearCode(academicYear);
  const key = `${prefix}:${yrCode}`;

  const rows = (await prisma.$queryRawUnsafe(
    `INSERT INTO "CertificateSequence" ("key", "prefix", "academicYear", "lastNumber", "updatedAt")
     VALUES ($1, $2, $3, 1, CURRENT_TIMESTAMP)
     ON CONFLICT ("key")
     DO UPDATE SET "lastNumber" = "CertificateSequence"."lastNumber" + 1, "updatedAt" = CURRENT_TIMESTAMP
     RETURNING "lastNumber"`,
    key,
    prefix,
    yrCode
  )) as Array<{ lastNumber: number | bigint }>;

  const num = Number(rows?.[0]?.lastNumber || 1);
  return `${prefix}/${yrCode}/${String(num).padStart(4, '0')}`;
}

/* ── Student Full Dossier for Certificates (incl. Fee & Attendance) ── */
export const getStudentDossier = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { studentId } = req.params;
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: {
        user: { select: { name: true, email: true, phone: true, photoUrl: true } },
        class: { select: { id: true, name: true, section: true, academicYear: true } },
        feeDiscounts: true,
        feePayments: {
          where: { status: { in: ['PAID', 'PARTIAL', 'VERIFIED'] } },
          include: { feeStructure: { select: { name: true, term: true, amount: true } } },
          orderBy: { paymentDate: 'asc' },
        },
      },
    });

    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }

    // Fee structures applicable to student directly or student's class
    const structures = await prisma.feeStructure.findMany({
      where: {
        OR: [
          { studentId: student.id },
          ...(student.classId ? [{ classId: student.classId, studentId: null }] : []),
        ],
      },
      orderBy: { dueDate: 'asc' },
    });

    const discountMap = new Map<string, number>();
    for (const d of student.feeDiscounts || []) {
      discountMap.set(d.feeStructureId, Number(d.amount || 0));
    }

    let totalAssigned = 0;
    let totalDiscount = 0;
    for (const st of structures) {
      totalAssigned += Number(st.amount || 0);
      totalDiscount += discountMap.get(st.id) || 0;
    }
    const netPayable = Math.max(0, totalAssigned - totalDiscount);
    const totalPaid = (student.feePayments || []).reduce((sum, p) => sum + Number(p.amountPaid || 0), 0);
    const totalDue = Math.max(0, netPayable - totalPaid);

    // Attendance summary
    const [totalDays, presentDays] = await Promise.all([
      prisma.attendance.count({ where: { studentId: student.id } }).catch(() => 0),
      prisma.attendance
        .count({ where: { studentId: student.id, status: { in: ['PRESENT', 'LATE'] } } })
        .catch(() => 0),
    ]);

    successResponse(
      res,
      {
        student: {
          id: student.id,
          name: student.user?.name || '',
          email: student.user?.email || '',
          phone: student.user?.phone || student.fatherPhone || '',
          photoUrl: student.user?.photoUrl || '',
          rollNo: student.rollNo,
          dob: student.dob,
          gender: student.gender,
          admissionDate: student.admissionDate,
          fatherName: student.fatherName,
          motherName: student.motherName,
          address: student.address,
          aadharNo: student.aadharNo,
          penNumber: student.penNumber,
          apaarId: student.apaarId,
          childId: student.childId,
          className: student.class ? `${student.class.name} - ${student.class.section}` : '',
          academicYear: student.class?.academicYear || '',
        },
        feeSummary: {
          totalAssigned,
          totalDiscount,
          netPayable,
          totalPaid,
          totalDue,
          payments: (student.feePayments || []).map((p) => ({
            id: p.id,
            receiptNo: p.receiptNo,
            headName: p.feeStructure?.name || 'School Fee',
            term: p.feeStructure?.term || '',
            amountPaid: Number(p.amountPaid || 0),
            method: p.method,
            paymentDate: p.paymentDate,
          })),
        },
        attendanceSummary: {
          totalDays,
          presentDays,
          percentage: totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0,
        },
      },
      'Student certificate dossier fetched'
    );
  } catch (error) {
    next(error);
  }
};

/* ── Issue Certificate (Atomic Serial + Frozen Snapshot + QR Token) ── */
export const issueCertificate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureCertificateTables();
    const certType = String(req.body?.certType || 'STUDY').trim().toUpperCase();
    const studentName = String(req.body?.studentName || '').trim();
    if (!studentName) {
      res.status(400).json({ success: false, message: 'Student name is required' });
      return;
    }

    const settings = await prisma.schoolSettings.findFirst({ select: { currentYear: true } });
    const academicYear = String(req.body?.academicYear || settings?.currentYear || '2026-2027').trim();
    const serialNo = await allocateSerialNumber(certType, academicYear);
    const verifyToken = crypto.randomUUID();
    const id = `cert_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const snapshot = req.body?.snapshot && typeof req.body.snapshot === 'object' ? req.body.snapshot : {};
    const status = req.body?.status === 'DUPLICATE' ? 'DUPLICATE' : 'ACTIVE';
    const issuedBy = req.user?.email || req.user?.id || 'ADMIN';

    await prisma.$executeRawUnsafe(
      `INSERT INTO "IssuedCertificate"
       ("id", "verifyToken", "serialNo", "certType", "studentId", "studentName", "rollNo", "className", "academicYear", "status", "snapshotJson", "remarks", "issuedBy")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13)`,
      id,
      verifyToken,
      serialNo,
      certType,
      req.body?.studentId || null,
      studentName,
      req.body?.rollNo || null,
      req.body?.className || null,
      academicYear,
      status,
      JSON.stringify(snapshot),
      req.body?.remarks ? String(req.body.remarks).slice(0, 500) : null,
      String(issuedBy)
    );

    successResponse(
      res,
      { id, serialNo, verifyToken, certType, academicYear, status, issuedAt: new Date().toISOString() },
      `Certificate issued: ${serialNo}`
    );
  } catch (error) {
    next(error);
  }
};

/* ── Issued Register List ── */
export const listIssuedCertificates = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureCertificateTables();
    const certType = String(req.query.certType || '').trim().toUpperCase();
    const status = String(req.query.status || '').trim().toUpperCase();
    const search = String(req.query.search || '').trim();
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 100)));

    const where: string[] = [];
    const params: any[] = [];
    if (certType && certType !== 'ALL') {
      params.push(certType);
      where.push(`"certType" = $${params.length}`);
    }
    if (status && status !== 'ALL') {
      params.push(status);
      where.push(`"status" = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      where.push(`("studentName" ILIKE $${params.length} OR "serialNo" ILIKE $${params.length} OR COALESCE("rollNo",'') ILIKE $${params.length})`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    params.push(limit);

    const [rows, statsRows] = await Promise.all([
      prisma.$queryRawUnsafe(
        `SELECT "id", "verifyToken", "serialNo", "certType", "studentId", "studentName", "rollNo", "className",
                "academicYear", "status", "remarks", "issuedBy", "issuedAt", "revokedAt", "revokedReason"
         FROM "IssuedCertificate" ${whereSql} ORDER BY "issuedAt" DESC LIMIT $${params.length}`,
        ...params
      ) as Promise<any[]>,
      prisma.$queryRawUnsafe(
        `SELECT
           COUNT(*)::int AS "total",
           COUNT(*) FILTER (WHERE "status" = 'ACTIVE')::int AS "active",
           COUNT(*) FILTER (WHERE "status" = 'DUPLICATE')::int AS "duplicate",
           COUNT(*) FILTER (WHERE "status" = 'REVOKED')::int AS "revoked"
         FROM "IssuedCertificate"`
      ) as Promise<any[]>,
    ]);

    successResponse(
      res,
      {
        stats: statsRows?.[0] || { total: 0, active: 0, duplicate: 0, revoked: 0 },
        items: rows,
      },
      'Issued certificates fetched'
    );
  } catch (error) {
    next(error);
  }
};

export const reissueDuplicateCertificate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureCertificateTables();
    const { id } = req.params;
    const rows = (await prisma.$queryRawUnsafe(
      `SELECT * FROM "IssuedCertificate" WHERE "id" = $1 LIMIT 1`,
      id
    )) as any[];
    if (!rows.length) {
      res.status(404).json({ success: false, message: 'Original certificate not found' });
      return;
    }
    const orig = rows[0];
    const serialNo = await allocateSerialNumber(orig.certType, orig.academicYear);
    const verifyToken = crypto.randomUUID();
    const newId = `cert_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const issuedBy = req.user?.email || req.user?.id || 'ADMIN';

    await prisma.$executeRawUnsafe(
      `INSERT INTO "IssuedCertificate"
       ("id", "verifyToken", "serialNo", "certType", "studentId", "studentName", "rollNo", "className", "academicYear", "status", "snapshotJson", "remarks", "issuedBy")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'DUPLICATE', $10::jsonb, $11, $12)`,
      newId,
      verifyToken,
      serialNo,
      orig.certType,
      orig.studentId,
      orig.studentName,
      orig.rollNo,
      orig.className,
      orig.academicYear,
      JSON.stringify(orig.snapshotJson || {}),
      `Duplicate of ${orig.serialNo}`,
      String(issuedBy)
    );

    successResponse(res, { id: newId, serialNo, verifyToken, status: 'DUPLICATE' }, `Duplicate issued: ${serialNo}`);
  } catch (error) {
    next(error);
  }
};

export const revokeCertificate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureCertificateTables();
    const { id } = req.params;
    const reason = String(req.body?.reason || 'Revoked by administrator').trim().slice(0, 300);
    await prisma.$executeRawUnsafe(
      `UPDATE "IssuedCertificate"
       SET "status" = 'REVOKED', "revokedAt" = CURRENT_TIMESTAMP, "revokedReason" = $1
       WHERE "id" = $2`,
      reason,
      id
    );
    successResponse(res, { id, status: 'REVOKED', revokedReason: reason }, 'Certificate revoked');
  } catch (error) {
    next(error);
  }
};

/* ── PUBLIC QR Verification (No Auth, Privacy-Safe Fields Only) ── */
export const verifyCertificatePublic = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureCertificateTables();
    const rawToken = String(req.params.token || '').trim();
    const token = decodeURIComponent(rawToken).trim();
    if (!token || token.length < 4) {
      res.status(400).json({ success: false, message: 'Invalid verification token' });
      return;
    }

    const [rows, settings] = await Promise.all([
      prisma.$queryRawUnsafe(
        `SELECT "serialNo", "certType", "studentName", "rollNo", "className", "academicYear", "status", "issuedAt", "revokedReason", "snapshotJson"
         FROM "IssuedCertificate"
         WHERE "verifyToken" = $1 OR UPPER("serialNo") = UPPER($1)
         ORDER BY "issuedAt" DESC
         LIMIT 1`,
        token
      ) as Promise<any[]>,
      prisma.schoolSettings.findFirst({
        select: { schoolName: true, logoUrl: true, address: true, principalSignatureUrl: true },
      }),
    ]);

    if (!rows.length) {
      res.status(404).json({
        success: false,
        valid: false,
        school: settings || { schoolName: 'School ERP' },
        message: 'This certificate is not yet registered in the database. Please click "Issue & Register Live QR", "Print A4", or "Download PDF" first.',
      });
      return;
    }

    const row = rows[0];
    successResponse(
      res,
      {
        valid: row.status !== 'REVOKED',
        school: settings || { schoolName: 'School ERP' },
        certificate: {
          serialNo: row.serialNo,
          certType: row.certType,
          studentName: row.studentName,
          rollNo: row.rollNo,
          className: row.className,
          academicYear: row.academicYear,
          status: row.status,
          issuedAt: row.issuedAt,
          revokedReason: row.revokedReason,
          snapshot: row.snapshotJson && typeof row.snapshotJson === 'object' ? row.snapshotJson : null,
        },
      },
      'Certificate verified'
    );
  } catch (error) {
    next(error);
  }
};

/* ── Custom Certificate Designer Templates CRUD ── */
export const listCertificateTemplates = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureCertificateTables();
    const rows = (await prisma.$queryRawUnsafe(
      `SELECT * FROM "CertificateTemplate" ORDER BY "updatedAt" DESC`
    )) as any[];
    successResponse(res, rows, 'Templates fetched');
  } catch (error) {
    next(error);
  }
};

export const saveCertificateTemplate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureCertificateTables();
    const id = req.params.id || `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const name = String(req.body?.name || '').trim();
    const headerTitle = String(req.body?.headerTitle || '').trim();
    const bodyText = String(req.body?.bodyText || '').trim();
    if (!name || !headerTitle || !bodyText) {
      res.status(400).json({ success: false, message: 'Template name, heading and body text are required' });
      return;
    }

    const orientation = req.body?.orientation === 'PORTRAIT' ? 'PORTRAIT' : 'LANDSCAPE';
    const pageSize = req.body?.pageSize === 'LEGAL' ? 'LEGAL' : 'A4';
    const theme = ['navy', 'maroon', 'emerald', 'gold'].includes(req.body?.theme) ? req.body.theme : 'navy';
    const actor = req.user?.email || req.user?.id || 'ADMIN';

    await prisma.$executeRawUnsafe(
      `INSERT INTO "CertificateTemplate"
       ("id", "name", "certType", "orientation", "pageSize", "theme", "headerTitle", "subtitle", "bodyText", "footerNote",
        "showPhoto", "showLogo", "showQr", "showSeal", "showPrincipalSign", "showTeacherSign", "createdBy", "updatedAt")
       VALUES ($1,$2,'CUSTOM',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,CURRENT_TIMESTAMP)
       ON CONFLICT ("id")
       DO UPDATE SET
         "name"=EXCLUDED."name", "orientation"=EXCLUDED."orientation", "pageSize"=EXCLUDED."pageSize",
         "theme"=EXCLUDED."theme", "headerTitle"=EXCLUDED."headerTitle", "subtitle"=EXCLUDED."subtitle",
         "bodyText"=EXCLUDED."bodyText", "footerNote"=EXCLUDED."footerNote",
         "showPhoto"=EXCLUDED."showPhoto", "showLogo"=EXCLUDED."showLogo", "showQr"=EXCLUDED."showQr",
         "showSeal"=EXCLUDED."showSeal", "showPrincipalSign"=EXCLUDED."showPrincipalSign",
         "showTeacherSign"=EXCLUDED."showTeacherSign", "updatedAt"=CURRENT_TIMESTAMP`,
      id,
      name,
      orientation,
      pageSize,
      theme,
      headerTitle,
      req.body?.subtitle ? String(req.body.subtitle) : null,
      bodyText,
      req.body?.footerNote ? String(req.body.footerNote) : null,
      Boolean(req.body?.showPhoto),
      req.body?.showLogo !== false,
      req.body?.showQr !== false,
      req.body?.showSeal !== false,
      req.body?.showPrincipalSign !== false,
      req.body?.showTeacherSign !== false,
      String(actor)
    );

    successResponse(res, { id, name }, 'Certificate template saved');
  } catch (error) {
    next(error);
  }
};

export const deleteCertificateTemplate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureCertificateTables();
    await prisma.$executeRawUnsafe(`DELETE FROM "CertificateTemplate" WHERE "id" = $1`, req.params.id);
    successResponse(res, { id: req.params.id }, 'Template deleted');
  } catch (error) {
    next(error);
  }
};
