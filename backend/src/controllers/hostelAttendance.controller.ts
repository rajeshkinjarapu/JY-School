import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';

// Lightweight student projection used across hostel attendance responses.
const studentLite = {
  id: true,
  rollNo: true,
  gender: true,
  user: { select: { name: true } },
  class: { select: { name: true, section: true } },
} as const;

const startOfDay = (value: string | Date): Date => {
  const d = new Date(value);
  d.setHours(0, 0, 0, 0);
  return d;
};

const normalizeStatus = (value: any, fallback = 'PRESENT'): string => {
  const s = String(value || '').trim().toUpperCase().replace(/\s+/g, '_');
  return s || fallback;
};

/**
 * Mark (or re-mark) hostel attendance for a single student.
 * Enforces one record per student + hostel + day via upsert.
 */
export const markAttendance = async (req: Request, res: Response) => {
  const { studentId, hostelId, date, morningStatus, eveningStatus, remarks } = req.body;

  if (!studentId || !hostelId || !date) {
    return res.status(400).json({ success: false, message: 'studentId, hostelId and date are required' });
  }

  const day = startOfDay(date);
  const markedBy = (req as any).user?.id ?? null;

  const attendance = await prisma.hostelAttendance.upsert({
    where: { studentId_hostelId_date: { studentId, hostelId, date: day } },
    create: {
      studentId,
      hostelId,
      date: day,
      morningStatus: normalizeStatus(morningStatus),
      eveningStatus: normalizeStatus(eveningStatus),
      remarks,
      markedBy,
    },
    update: {
      morningStatus: normalizeStatus(morningStatus),
      eveningStatus: normalizeStatus(eveningStatus),
      remarks,
      markedBy,
    },
    include: { student: { select: studentLite } },
  });

  res.json({ success: true, data: attendance, message: 'Attendance saved successfully' });
};

/**
 * Get all hostel attendance for a given date (optionally scoped to a hostel).
 */
export const getAttendanceByDate = async (req: Request, res: Response) => {
  const { date } = req.params;
  const { hostelId } = req.query;

  const where: any = { date: startOfDay(date) };
  if (hostelId) where.hostelId = hostelId as string;

  const attendance = await prisma.hostelAttendance.findMany({
    where,
    include: { student: { select: studentLite } },
    orderBy: { student: { rollNo: 'asc' } },
  });

  res.json({ success: true, data: attendance });
};

/**
 * Get the attendance history + statistics for one student.
 */
export const getStudentAttendance = async (req: Request, res: Response) => {
  const { studentId } = req.params;
  const { startDate, endDate } = req.query;

  const where: any = { studentId };
  if (startDate && endDate) {
    where.date = { gte: startOfDay(startDate as string), lte: new Date(endDate as string) };
  }

  const attendance = await prisma.hostelAttendance.findMany({
    where,
    orderBy: { date: 'desc' },
  });

  const total = attendance.length;
  const countStatus = (status: string) =>
    attendance.filter(
      (a) => a.morningStatus === status || a.eveningStatus === status,
    ).length;

  res.json({
    success: true,
    data: {
      attendance,
      statistics: {
        total,
        present: countStatus('PRESENT'),
        absent: countStatus('ABSENT'),
        leave: countStatus('ON_LEAVE'),
      },
    },
  });
};

/**
 * Update a single attendance record.
 */
export const updateAttendance = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { morningStatus, eveningStatus, remarks } = req.body;

  const attendance = await prisma.hostelAttendance.update({
    where: { id },
    data: {
      ...(morningStatus !== undefined ? { morningStatus: normalizeStatus(morningStatus) } : {}),
      ...(eveningStatus !== undefined ? { eveningStatus: normalizeStatus(eveningStatus) } : {}),
      ...(remarks !== undefined ? { remarks } : {}),
    },
    include: { student: { select: studentLite } },
  });

  res.json({ success: true, data: attendance, message: 'Attendance updated successfully' });
};

/**
 * Bulk mark attendance for a whole hostel for a date.
 * Body: { hostelId, date, records: [{ studentId, morningStatus, eveningStatus, remarks }] }
 */
export const bulkMarkAttendance = async (req: Request, res: Response) => {
  const { hostelId, date, records } = req.body;

  if (!hostelId || !date || !Array.isArray(records) || records.length === 0) {
    return res
      .status(400)
      .json({ success: false, message: 'hostelId, date and a non-empty records array are required' });
  }

  const day = startOfDay(date);
  const markedBy = (req as any).user?.id ?? null;

  const ops = records.map((r: any) => {
    const data = {
      morningStatus: normalizeStatus(r.morningStatus),
      eveningStatus: normalizeStatus(r.eveningStatus),
      remarks: r.remarks ?? null,
      markedBy,
    };
    return prisma.hostelAttendance.upsert({
      where: { studentId_hostelId_date: { studentId: r.studentId, hostelId, date: day } },
      create: { studentId: r.studentId, hostelId, date: day, ...data },
      update: data,
    });
  });

  await prisma.$transaction(ops);

  res.json({ success: true, message: `Attendance saved for ${records.length} student(s)` });
};
