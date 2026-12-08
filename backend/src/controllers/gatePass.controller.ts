import { Response, NextFunction } from 'express';
import crypto from 'crypto';
import { AuthRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { prisma } from '../utils/prisma';
import { successResponse, paginatedResponse } from '../utils/response';
import puppeteer from 'puppeteer';

const generateUniqueSlipNumber = async (): Promise<string> => {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = `GP-${crypto.randomInt(100000, 999999)}`;
    const existing = await prisma.gatePass.findFirst({
      where: { slipNumber: code },
      select: { id: true },
    });
    if (!existing) return code;
  }
  return `GP-${crypto.randomInt(100000, 999999)}-${crypto.randomBytes(1).toString('hex').toUpperCase()}`;
};

const extractScanCode = (rawInput: string): string => {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object') {
        return String(parsed.slipNumber || parsed.passNo || parsed.id || trimmed).trim();
      }
    } catch {
      // Fallback to raw trimmed string
    }
  }
  return trimmed;
};

const findGatePassByCode = async (rawCode: string) => {
  const code = extractScanCode(rawCode);
  if (!code) return null;

  const upperCode = code.toUpperCase();
  const normalizedSlip = /^\d{5,8}$/.test(upperCode) ? `GP-${upperCode}` : upperCode;

  return prisma.gatePass.findFirst({
    where: {
      OR: [
        { id: code },
        { slipNumber: { equals: code, mode: 'insensitive' } },
        { slipNumber: { equals: normalizedSlip, mode: 'insensitive' } },
      ],
    },
    include: {
      requester: { select: { id: true, name: true, email: true, role: true, photoUrl: true, phone: true } },
      student: { include: { user: { select: { id: true, name: true, email: true, phone: true, photoUrl: true } }, class: true } },
      approvedBy: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
    },
  });
};

const getGatePassFilters = (req: AuthRequest) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const status = (req.query.status as string) || '';
  const skip = (page - 1) * limit;
  const where: any = {};

  if (status) where.status = status;

  return { page, limit, skip, where };
};

export const listGatePasses = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, skip, where } = getGatePassFilters(req);
    const user = req.user!;

    if (user.role === 'STUDENT') {
      const student = await prisma.student.findFirst({ where: { userId: user.id } });
      where.studentId = student?.id;
    } else if (user.role === 'TEACHER') {
      where.requesterId = user.id;
    }

    const [items, total] = await Promise.all([
      prisma.gatePass.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          requester: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
          student: { include: { user: { select: { id: true, name: true, email: true, phone: true, photoUrl: true } }, class: true } },
          approvedBy: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
        },
      }),
      prisma.gatePass.count({ where }),
    ]);

    paginatedResponse(res, items, total, page, limit, 'Gate passes fetched');
  } catch (error) {
    next(error);
  }
};

export const createGatePass = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = req.user!;
    const { reason, destination, exitTime, returnTime, notes, requestType, studentId, staffId } = req.body;

    let studentRecord = studentId ? await prisma.student.findUnique({ where: { id: studentId } }) : null;
    if (user.role === 'STUDENT') {
      studentRecord = await prisma.student.findFirst({ where: { userId: user.id } });
      if (!studentRecord) return next(createError('Student profile not found', 404));
    } else if (studentId && !studentRecord) {
      return next(createError('Student not found', 404));
    }

    const finalRequesterId = (staffId && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN')) ? staffId : user.id;
    const finalRequestType = user.role === 'STUDENT' ? 'STUDENT' : (requestType || (studentRecord ? 'STUDENT' : 'TEACHER'));
    const isAdminOrSecurity = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.role === 'SECURITY';
    
    const slipNumber = await generateUniqueSlipNumber();

    const gatePass = await prisma.gatePass.create({
      data: {
        requesterId: finalRequesterId,
        studentId: studentRecord?.id || null,
        requestType: finalRequestType,
        reason,
        destination,
        exitTime,
        returnTime,
        notes,
        slipNumber,
        status: isAdminOrSecurity ? 'APPROVED' : 'PENDING',
        approvedById: isAdminOrSecurity ? user.id : undefined,
        approvedAt: isAdminOrSecurity ? new Date() : undefined,
      },
      include: {
        requester: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
        student: { include: { user: { select: { id: true, name: true, email: true, phone: true, photoUrl: true } }, class: true } },
        approvedBy: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
      },
    });

    try {
      const { createSystemNotification } = await import('./notifications.controller');
      const reqName = gatePass.student ? gatePass.student.user?.name : user.name;
      const typeStr = gatePass.requestType === 'STUDENT' ? 'Student' : 'Staff';
      const className = gatePass.student?.class ? ` (Class ${gatePass.student.class.name}-${gatePass.student.class.section})` : '';
      
      const adminMsg = `New Gate Pass request (#${slipNumber}) from ${typeStr}: ${reqName}${className} for ${reason}.`;
      
      createSystemNotification({
        role: 'ADMIN',
        title: '🎫 Gate Pass Request',
        message: adminMsg,
        type: 'GATEPASS',
        link: '/office-tools/gate-pass'
      });
      createSystemNotification({
        role: 'SUPER_ADMIN',
        title: '🎫 Gate Pass Request',
        message: adminMsg,
        type: 'GATEPASS',
        link: '/office-tools/gate-pass'
      });
    } catch (e) {}

    successResponse(res, gatePass, 'Gate pass requested successfully', 201);
  } catch (error) {
    next(error);
  }
};

export const updateGatePass = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, rejectionReason } = req.body;
    const user = req.user!;

    const gatePass = await prisma.gatePass.findUnique({ where: { id } });
    if (!gatePass) return next(createError('Gate pass not found', 404));

    const updateData: any = { status };
    if (status === 'APPROVED') {
      updateData.approvedById = user.id;
      updateData.approvedAt = new Date();
      updateData.rejectionReason = null;
    } else if (status === 'REJECTED') {
      updateData.approvedById = user.id;
      updateData.approvedAt = null;
      updateData.rejectionReason = rejectionReason || null;
    } else if (status === 'ACTIVE') {
      updateData.actualExitTime = gatePass.actualExitTime || new Date().toISOString();
    } else if (status === 'COMPLETED') {
      updateData.actualReturnTime = gatePass.actualReturnTime || new Date().toISOString();
    }

    const updated = await prisma.gatePass.update({
      where: { id },
      data: updateData,
      include: {
        requester: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
        student: { include: { user: { select: { id: true, name: true, email: true, phone: true, photoUrl: true } }, class: true } },
        approvedBy: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
      },
    });

    try {
      const { createSystemNotification } = await import('./notifications.controller');
      const targetUserId = updated.student?.user?.id || updated.requesterId;
      if (targetUserId) {
        createSystemNotification({
          userId: targetUserId,
          title: `🎫 Gate Pass ${status}`,
          message: `Your Gate Pass request has been ${status.toLowerCase()}.${status === 'REJECTED' && rejectionReason ? ` Reason: ${rejectionReason}` : ''}`,
          type: 'GATEPASS',
          link: '/office-tools/gate-pass'
        });
      }
    } catch (e) {
      console.error('Failed to send GatePass notification:', e);
    }

    successResponse(res, updated, 'Gate pass updated successfully');
  } catch (error) {
    next(error);
  }
};

export const getGatePassById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const gatePass = await prisma.gatePass.findUnique({
      where: { id },
      include: {
        requester: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
        student: { include: { user: { select: { id: true, name: true, email: true, phone: true, photoUrl: true } }, class: true } },
        approvedBy: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
      },
    });

    if (!gatePass) return next(createError('Gate pass not found', 404));
    successResponse(res, gatePass, 'Gate pass fetched');
  } catch (error) {
    next(error);
  }
};

export const printGatePass = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const user = req.user!;

    const gatePass = await prisma.gatePass.findUnique({
      where: { id },
      include: {
        requester: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
        student: { include: { user: { select: { id: true, name: true, email: true, phone: true, photoUrl: true } }, class: true } },
        approvedBy: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
      },
    });

    if (!gatePass) return next(createError('Gate pass not found', 404));

    // Allow only admins or the requester/student owner to view/print
    const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'ADMIN';
    const isOwner = gatePass.requesterId === user.id || gatePass.student?.user?.id === user.id;
    if (!isAdmin && !isOwner) return next(createError('Forbidden', 403));

    const data = {
      slipNumber: gatePass.slipNumber || '',
      status: gatePass.status || '',
      requesterName: gatePass.requester?.name || '',
      studentName: gatePass.student?.user?.name || '',
      studentClass: gatePass.student?.class ? `${gatePass.student.class.name} ${gatePass.student.class.section}` : '',
      destination: gatePass.destination || '',
      reason: gatePass.reason || '',
      exitTime: gatePass.exitTime || '',
      returnTime: gatePass.returnTime || '',
      notes: gatePass.notes || '',
      photoUrl: gatePass.student?.user?.photoUrl || gatePass.requester?.photoUrl || '',
      approvedBy: gatePass.approvedBy?.name || 'Pending',
      requestedDate: gatePass.createdAt ? gatePass.createdAt.toISOString().slice(0, 10) : '',
    };

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Gate Pass - ${data.slipNumber}</title>
  <style>
    body{font-family: Arial, Helvetica, sans-serif; color:#222}
    .container{max-width:800px;margin:20px auto;border:1px solid #ccc;padding:16px}
    .header{display:flex;justify-content:space-between;align-items:center}
    .visitor{background:#177f3a;color:#fff;padding:6px 10px;font-weight:700}
    .logo{font-size:24px;font-weight:700}
    .details{display:flex;gap:16px;margin-top:12px}
    .left{flex:1}
    .right{width:140px;text-align:center}
    .field{margin-bottom:6px}
    .label{font-size:12px;color:#666}
    .value{font-weight:700}
    .photo{width:120px;height:140px;object-fit:cover;border:1px solid #ddd}
    .signs{display:flex;justify-content:space-between;margin-top:22px}
    .sign{width:30%;text-align:center}
    .small{font-size:12px;color:#666}
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="visitor">VISITOR</div>
      <div class="logo">LOGO</div>
    </div>
    <div class="details">
      <div class="left">
        <div class="field"><div class="label">Name</div><div class="value">${data.studentName || data.requesterName}</div></div>
        <div class="field"><div class="label">From</div><div class="value">${data.requesterName}</div></div>
        <div class="field"><div class="label">To Meet</div><div class="value">${data.destination}</div></div>
        <div class="field"><div class="label">Purpose</div><div class="value">${data.reason}</div></div>
        <div class="field"><div class="label">Time In</div><div class="value">${data.exitTime}</div></div>
        <div class="field"><div class="label">Validity</div><div class="value">${data.requestedDate} ${data.returnTime ? ' - ' + data.returnTime : ''}</div></div>
      </div>
      <div class="right">
        ${data.photoUrl ? `<img src="${data.photoUrl}" class="photo" alt="photo"/>` : `<div style="width:120px;height:140px;border:1px solid #eee;display:flex;align-items:center;justify-content:center;color:#999">No Photo</div>`}
        <div style="margin-top:8px">Sr.No: ${data.slipNumber}</div>
      </div>
    </div>
    <div class="signs">
      <div class="sign"><div class="small">VISITOR SIGN</div><div style="height:40px"></div></div>
      <div class="sign"><div class="small">EMPLOYEE SIGN</div><div style="height:40px"></div></div>
      <div class="sign"><div class="small">SECURITY OFFICER</div><div style="height:40px"></div></div>
    </div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch (error) {
    next(error);
  }
};

export const printGatePassPdf = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const user = req.user!;

    const gatePass = await prisma.gatePass.findUnique({
      where: { id },
      include: {
        requester: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
        student: { include: { user: { select: { id: true, name: true, email: true, phone: true, photoUrl: true } }, class: true } },
        approvedBy: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
      },
    });

    if (!gatePass) return next(createError('Gate pass not found', 404));

    const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'ADMIN';
    const isOwner = gatePass.requesterId === user.id || gatePass.student?.user?.id === user.id;
    if (!isAdmin && !isOwner) return next(createError('Forbidden', 403));

    const data = {
      slipNumber: gatePass.slipNumber || '',
      status: gatePass.status || '',
      requesterName: gatePass.requester?.name || '',
      studentName: gatePass.student?.user?.name || '',
      studentClass: gatePass.student?.class ? `${gatePass.student.class.name} ${gatePass.student.class.section}` : '',
      destination: gatePass.destination || '',
      reason: gatePass.reason || '',
      exitTime: gatePass.exitTime || '',
      returnTime: gatePass.returnTime || '',
      notes: gatePass.notes || '',
      photoUrl: gatePass.student?.user?.photoUrl || gatePass.requester?.photoUrl || '',
      approvedBy: gatePass.approvedBy?.name || 'Pending',
      requestedDate: gatePass.createdAt ? gatePass.createdAt.toISOString().slice(0, 10) : '',
    };

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Gate Pass - ${data.slipNumber}</title>
  <style>
    body{font-family: Arial, Helvetica, sans-serif; color:#222}
    .container{max-width:800px;margin:20px auto;border:1px solid #ccc;padding:16px}
    .header{display:flex;justify-content:space-between;align-items:center}
    .visitor{background:#177f3a;color:#fff;padding:6px 10px;font-weight:700}
    .logo{font-size:24px;font-weight:700}
    .details{display:flex;gap:16px;margin-top:12px}
    .left{flex:1}
    .right{width:140px;text-align:center}
    .field{margin-bottom:6px}
    .label{font-size:12px;color:#666}
    .value{font-weight:700}
    .photo{width:120px;height:140px;object-fit:cover;border:1px solid #ddd}
    .signs{display:flex;justify-content:space-between;margin-top:22px}
    .sign{width:30%;text-align:center}
    .small{font-size:12px;color:#666}
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="visitor">VISITOR</div>
      <div class="logo">LOGO</div>
    </div>
    <div class="details">
      <div class="left">
        <div class="field"><div class="label">Name</div><div class="value">${data.studentName || data.requesterName}</div></div>
        <div class="field"><div class="label">From</div><div class="value">${data.requesterName}</div></div>
        <div class="field"><div class="label">To Meet</div><div class="value">${data.destination}</div></div>
        <div class="field"><div class="label">Purpose</div><div class="value">${data.reason}</div></div>
        <div class="field"><div class="label">Time In</div><div class="value">${data.exitTime}</div></div>
        <div class="field"><div class="label">Validity</div><div class="value">${data.requestedDate} ${data.returnTime ? ' - ' + data.returnTime : ''}</div></div>
      </div>
      <div class="right">
        ${data.photoUrl ? `<img src="${data.photoUrl}" class="photo" alt="photo"/>` : `<div style="width:120px;height:140px;border:1px solid #eee;display:flex;align-items:center;justify-content:center;color:#999">No Photo</div>`}
        <div style="margin-top:8px">Sr.No: ${data.slipNumber}</div>
      </div>
    </div>
    <div class="signs">
      <div class="sign"><div class="small">VISITOR SIGN</div><div style="height:40px"></div></div>
      <div class="sign"><div class="small">EMPLOYEE SIGN</div><div style="height:40px"></div></div>
      <div class="sign"><div class="small">SECURITY OFFICER</div><div style="height:40px"></div></div>
    </div>
  </div>
</body>
</html>`;

    // Generate PDF with Puppeteer
    const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '12mm', bottom: '12mm', left: '12mm', right: '12mm' } });
    await browser.close();

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="gatepass-${data.slipNumber || id}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

export const getLiveStats = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const [
      totalStudents, totalStaff,
      activeStudentOut, activeStaffOut,
      pendingStudent, pendingStaff,
      overdueStudent, overdueStaff
    ] = await Promise.all([
      prisma.student.count(),
      prisma.teacher.count(),
      prisma.gatePass.count({ where: { status: 'ACTIVE', requestType: 'STUDENT' } }),
      prisma.gatePass.count({ where: { status: 'ACTIVE', requestType: 'TEACHER' } }),
      prisma.gatePass.count({ where: { status: 'PENDING', requestType: 'STUDENT' } }),
      prisma.gatePass.count({ where: { status: 'PENDING', requestType: 'TEACHER' } }),
      prisma.gatePass.count({
        where: { status: 'ACTIVE', requestType: 'STUDENT', expectedReturnTime: { not: null, lt: new Date().toISOString() } }
      }),
      prisma.gatePass.count({
        where: { status: 'ACTIVE', requestType: 'TEACHER', expectedReturnTime: { not: null, lt: new Date().toISOString() } }
      })
    ]);

    successResponse(res, { 
      student: { inside: totalStudents - activeStudentOut, out: activeStudentOut, pending: pendingStudent, overdue: overdueStudent },
      staff: { inside: totalStaff - activeStaffOut, out: activeStaffOut, pending: pendingStaff, overdue: overdueStaff },
      // legacy fields for compatibility if needed
      inside: totalStudents - activeStudentOut, out: activeStudentOut + activeStaffOut, pending: pendingStudent + pendingStaff, overdue: overdueStudent + overdueStaff
    }, 'Live stats fetched');
  } catch (error) {
    next(error);
  }
};

export const lookupGatePass = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const code = String(req.query.code || '').trim();
    if (!code) return next(createError('Gate pass code or number is required', 400));

    const gatePass = await findGatePassByCode(code);
    if (!gatePass) return next(createError('No Gate Pass found for this QR code or Pass Number', 404));

    successResponse(res, gatePass, 'Gate pass verified');
  } catch (error) {
    next(error);
  }
};

export const scanGatePass = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { qrData, code, action } = req.body; // action: 'OUT' | 'IN' | 'TOGGLE'
    const rawCode = String(code || qrData || '').trim();
    if (!rawCode) return next(createError('QR code or Pass Number is required', 400));

    // 1. Primary path: Match an issued Gate Pass by slipNumber, GP-digits, or ID
    const existingPass = await findGatePassByCode(rawCode);
    if (existingPass) {
      let targetStatus = '';
      const updateData: any = {};

      if (action === 'OUT' || (!action && existingPass.status === 'APPROVED')) {
        if (existingPass.status !== 'APPROVED') {
          return next(createError(`Gate Pass ${existingPass.slipNumber} is ${existingPass.status} and cannot exit`, 400));
        }
        targetStatus = 'ACTIVE';
        updateData.status = 'ACTIVE';
        updateData.actualExitTime = existingPass.actualExitTime || new Date().toISOString();
      } else if (action === 'IN' || (!action && existingPass.status === 'ACTIVE')) {
        if (existingPass.status !== 'ACTIVE') {
          return next(createError(`Gate Pass ${existingPass.slipNumber} is ${existingPass.status} and cannot mark returned`, 400));
        }
        targetStatus = 'COMPLETED';
        updateData.status = 'COMPLETED';
        updateData.actualReturnTime = existingPass.actualReturnTime || new Date().toISOString();
      } else {
        return next(createError(`Gate Pass ${existingPass.slipNumber} is currently ${existingPass.status}`, 400));
      }

      const updatedPass = await prisma.gatePass.update({
        where: { id: existingPass.id },
        data: updateData,
        include: {
          requester: { select: { id: true, name: true, email: true, role: true, photoUrl: true, phone: true } },
          student: { include: { user: { select: { id: true, name: true, email: true, phone: true, photoUrl: true } }, class: true } },
          approvedBy: { select: { id: true, name: true, email: true, role: true, photoUrl: true } },
        },
      });

      successResponse(res, updatedPass, targetStatus === 'ACTIVE' ? 'Marked EXITED campus' : 'Marked RETURNED safely');
      return;
    }

    // 2. Fallback path: Match student by rollNo (legacy quick scan)
    const student = await prisma.student.findUnique({ where: { rollNo: rawCode } });
    if (!student) return next(createError('Gate Pass or Student not found for this QR code', 404));

    if (action === 'OUT') {
      const slipNumber = await generateUniqueSlipNumber();
      // @ts-ignore
      const gatePass = await prisma.gatePass.create({
        data: {
          requesterId: req.user!.id,
          studentId: student.id,
          requestType: 'STUDENT',
          reason: 'QR Scanned Exit',
          status: 'ACTIVE',
          actualExitTime: new Date().toISOString(),
          slipNumber,
        }
      });
      // @ts-ignore
      successResponse(res, gatePass as any, 'Marked OUT successfully');
      return;
    } else {
      // @ts-ignore
      const gatePass = await prisma.gatePass.findFirst({
        where: { studentId: student.id, status: 'ACTIVE' },
        orderBy: { createdAt: 'desc' }
      });
      if (!gatePass) return next(createError('No active out-pass found', 404));

      // @ts-ignore
      const updated = await prisma.gatePass.update({
        where: { id: gatePass.id },
        data: { status: 'COMPLETED', actualReturnTime: new Date().toISOString() }
      });
      // @ts-ignore
      successResponse(res, updated as any, 'Marked IN successfully');
      return;
    }
  } catch (error) {
    next(error);
  }
};

export const deleteGatePass = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const user = req.user!;

    if (user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN') {
      return next(createError('Forbidden. Only admins can delete gate passes.', 403));
    }

    const gatePass = await prisma.gatePass.findUnique({ where: { id } });
    if (!gatePass) return next(createError('Gate pass not found', 404));

    await prisma.gatePass.delete({ where: { id } });
    successResponse(res, null, 'Gate pass deleted successfully');
  } catch (error) {
    next(error);
  }
};
