import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { prisma, getCurrentDbKey, runWithTenantDb } from '../utils/prisma';
import { successResponse } from '../utils/response';
import { Role } from '../types/enums';
import { sortClasses } from '../utils/sortClasses';
import { createSystemNotification } from './notifications.controller';
import { clearDashboardCache } from './dashboard.controller';
import { generateAbsentBanner } from '../services/attendanceBanner.service';

export const getByClass = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { classId, date } = req.query as { classId: string; date: string };
  if (!classId || !date) return next(createError('classId and date are required', 400));

  const targetDate = new Date(date);
  let students;

  if (classId === 'ALL') {
    students = await prisma.student.findMany({
      include: {
        user: { select: { name: true, photoUrl: true } },
        attendance: {
          where: { date: targetDate },
          take: 1,
        },
      },
      orderBy: [{ classId: 'asc' }, { user: { name: 'asc' } }, { rollNo: 'asc' }],
    });
  } else {
    const cls = await prisma.class.findUnique({ where: { id: classId } });
    if (!cls) return next(createError('Class not found', 404));

    students = await prisma.student.findMany({
      where: { classId },
      include: {
        user: { select: { name: true, photoUrl: true } },
        attendance: {
          where: { date: targetDate },
          take: 1,
        },
      },
      orderBy: [{ user: { name: 'asc' } }, { rollNo: 'asc' }],
    });
  }

  const result = students.map((s) => ({
    studentId: s.id,
    rollNo: s.rollNo,
    name: s.user.name,
    photoUrl: s.user.photoUrl,
    attendance: s.attendance[0] || null,
    status: s.attendance[0]?.status || null,
  }));

  successResponse(res, result, 'Attendance fetched');
};

export const getByStudent = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { studentId, startDate, endDate } = req.query as { studentId: string; startDate?: string; endDate?: string };
  if (!studentId) return next(createError('studentId is required', 400));

  if (req.user?.role === Role.STUDENT) {
    const student = await prisma.student.findUnique({ where: { userId: req.user.id } });
    if (!student || student.id !== studentId) return next(createError('You do not have permission to view this attendance', 403));
  }

  const where: any = { studentId };
  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate);
    if (endDate) where.date.lte = new Date(endDate);
  }

  const attendance = await prisma.attendance.findMany({
    where,
    orderBy: { date: 'desc' },
  });
  successResponse(res, attendance, 'Attendance fetched');
};

export const markBulk = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { classId, date, records } = req.body as {
    classId: string;
    date: string;
    records: { studentId: string; status: string; note?: string }[];
  };

  if (!classId || !date || !records?.length) return next(createError('classId, date, and records are required', 400));

  const teacher = await prisma.teacher.findFirst({ where: { userId: req.user!.id } });
  const targetDate = new Date(date);

  let className = 'Class';
  if (classId !== 'ALL') {
    const cls = await prisma.class.findUnique({ where: { id: classId } });
    if (cls) className = `${cls.name}-${cls.section}`;
  } else {
    className = 'All Classes';
  }

  const studentIds = records.map(r => r.studentId);
  const [students, existingAttendance] = await Promise.all([
    prisma.student.findMany({
      where: { id: { in: studentIds } },
      select: {
        id: true,
        classId: true,
        userId: true,
        class: { select: { name: true, section: true } },
        user: { select: { name: true, deviceToken: true, photoUrl: true } },
      },
    }),
    prisma.attendance.findMany({
      where: { studentId: { in: studentIds }, date: targetDate },
      select: { studentId: true, status: true },
    }),
  ]);
  const studentMap = new Map(students.map(s => [s.id, s]));
  const existingStatusMap = new Map(
    existingAttendance.map(a => [a.studentId, String(a.status || '').toUpperCase()])
  );

  const upsertOps = records.map((r) => {
    const actualClassId = studentMap.get(r.studentId)?.classId || classId;
    return prisma.attendance.upsert({
      where: { studentId_date: { studentId: r.studentId, date: targetDate } },
      update: { status: r.status as any, note: r.note, markedById: req.user!.id, teacherId: teacher?.id || null },
      create: {
        studentId: r.studentId,
        classId: actualClassId,
        date: targetDate,
        status: r.status as any,
        note: r.note,
        markedById: req.user!.id,
        teacherId: teacher?.id || null,
      },
    });
  });

  await prisma.$transaction(upsertOps);
  clearDashboardCache();

  // Compute summary counts & build per-student notifications for newly marked or changed records
  const counts = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
  const studentNotifications: {
    studentId: string;
    userId: string;
    studentName: string;
    classLabel: string;
    photoUrl: string | null;
    deviceToken: string | null;
    status: string;
    title: string;
    message: string;
    imageUrl?: string;
  }[] = [];

  for (const r of records) {
    const statusUpper = String(r.status || '').toUpperCase();
    if (statusUpper in counts) {
      counts[statusUpper as keyof typeof counts]++;
    }

    const previousStatus = existingStatusMap.get(r.studentId);
    const shouldNotify = !previousStatus || previousStatus !== statusUpper;
    if (!shouldNotify) continue;

    const student = studentMap.get(r.studentId);
    if (!student?.userId) continue;

    const studentName = student.user?.name || 'Student';
    const studentClassLabel = student.class
      ? `${student.class.name}-${student.class.section}`
      : className;
    const noteText = r.note && r.note.trim() ? ` Note: ${r.note.trim()}` : '';

    let title = '📋 Attendance Updated';
    let message = `Dear ${studentName}, your attendance was marked ${statusUpper} for ${studentClassLabel} on ${date}.${noteText}`;

    if (statusUpper === 'PRESENT') {
      title = '✅ Attendance Marked: Present';
      message = `Dear ${studentName}, you were marked PRESENT for ${studentClassLabel} on ${date}.${noteText}`;
    } else if (statusUpper === 'ABSENT') {
      title = '⚠️ Attendance Alert: Absent';
      message = `Dear ${studentName}, you were marked ABSENT for ${studentClassLabel} on ${date}.${noteText}`;
    } else if (statusUpper === 'LATE') {
      title = '⏰ Attendance Alert: Late';
      message = `Dear ${studentName}, you were marked LATE for ${studentClassLabel} on ${date}.${noteText}`;
    } else if (statusUpper === 'EXCUSED') {
      title = '📝 Attendance Update: Excused';
      message = `Dear ${studentName}, your attendance was marked EXCUSED for ${studentClassLabel} on ${date}.${noteText}`;
    }

    studentNotifications.push({
      studentId: student.id,
      userId: student.userId,
      studentName,
      classLabel: studentClassLabel,
      photoUrl: student.user?.photoUrl || null,
      deviceToken: student.user?.deviceToken || null,
      status: statusUpper,
      title,
      message,
    });
  }

  // Dispatch Admin + Student notifications asynchronously without blocking API response
  const teacherName = req.user?.name || 'Teacher';
  const dbKey = getCurrentDbKey();
  const activeDbName = dbKey === 'MASTER' ? undefined : dbKey;
  const adminMessage = `Teacher ${teacherName} marked attendance for ${className} on ${date} (Present: ${counts.PRESENT}, Absent: ${counts.ABSENT}, Late: ${counts.LATE}, Excused: ${counts.EXCUSED}).`;

  runWithTenantDb(activeDbName, async () => {
    // 1. Notify Admin and Super Admin
    await Promise.allSettled([
      createSystemNotification({
        role: 'ADMIN',
        title: '👩‍🏫 Attendance Marked',
        message: adminMessage,
        type: 'ATTENDANCE',
        link: '/attendance',
      }),
      createSystemNotification({
        role: 'SUPER_ADMIN',
        title: '👩‍🏫 Attendance Marked',
        message: adminMessage,
        type: 'ATTENDANCE',
        link: '/attendance',
      }),
    ]);

    // 2. Generate personalized Absent banners & notify all newly marked / status-changed students
    if (studentNotifications.length > 0) {
      const absentItems = studentNotifications.filter((n) => n.status === 'ABSENT');
      const BANNER_BATCH = 10;
      for (let i = 0; i < absentItems.length; i += BANNER_BATCH) {
        const batch = absentItems.slice(i, i + BANNER_BATCH);
        await Promise.allSettled(
          batch.map(async (item) => {
            item.imageUrl = await generateAbsentBanner({
              studentId: item.studentId,
              studentName: item.studentName,
              className: item.classLabel,
              date,
              photoUrl: item.photoUrl,
            });
          })
        );
      }

      await prisma.notification.createMany({
        data: studentNotifications.map((n) => ({
          userId: n.userId,
          title: n.title,
          message: n.message,
          type: 'ATTENDANCE',
          link: n.imageUrl ? `attendance|${n.imageUrl}` : 'attendance',
        })),
      });

      const { sendPushNotification } = await import('../utils/firebase');
      const { sendWebPushNotification } = await import('../utils/push');

      const BATCH_SIZE = 20;
      for (let i = 0; i < studentNotifications.length; i += BATCH_SIZE) {
        const batch = studentNotifications.slice(i, i + BATCH_SIZE);
        await Promise.allSettled(
          batch.flatMap((n) => {
            const tasks: Promise<unknown>[] = [];
            if (n.deviceToken) {
              const shortBody = n.message.length > 140 ? `${n.message.substring(0, 137)}...` : n.message;
              tasks.push(
                sendPushNotification(
                  n.deviceToken,
                  n.title,
                  shortBody,
                  {
                    route: 'attendance',
                    type: 'ATTENDANCE',
                    status: n.status,
                    date,
                    ...(n.imageUrl ? { imageUrl: n.imageUrl } : {}),
                  },
                  n.imageUrl
                )
              );
            }
            tasks.push(
              sendWebPushNotification(
                { userIds: [n.userId] },
                {
                  title: n.title,
                  message: n.message,
                  url: '/attendance',
                  tag: `attendance-${date}`,
                }
              )
            );
            return tasks;
          })
        );
      }
    }
  }).catch((err) => {
    console.error('Error dispatching attendance notifications:', err);
  });

  successResponse(
    res,
    { total: records.length, notified: studentNotifications.length },
    `Attendance marked for ${records.length} students`
  );
};

export const getReport = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { classId, studentId, startDate, endDate } = req.query as {
    classId?: string; studentId?: string; startDate?: string; endDate?: string;
  };

  const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), 0, 1);
  const end = endDate ? new Date(endDate) : new Date();

  const where: any = {
    date: { gte: start, lte: end },
  };
  if (classId) where.classId = classId;
  if (studentId) where.studentId = studentId;

  const records = await prisma.attendance.findMany({
    where,
    include: { student: { include: { user: { select: { name: true } } } } },
  });

  // Group by student
  const map = new Map<string, { studentId: string; name: string; rollNo: string; total: number; present: number; absent: number; late: number; excused: number }>();
  for (const r of records) {
    const key = r.studentId;
    if (!map.has(key)) {
      map.set(key, { studentId: key, name: r.student.user.name, rollNo: r.student.rollNo, total: 0, present: 0, absent: 0, late: 0, excused: 0 });
    }
    const entry = map.get(key)!;
    entry.total++;
    if (r.status === 'PRESENT') entry.present++;
    else if (r.status === 'ABSENT') entry.absent++;
    else if (r.status === 'LATE') entry.late++;
    else if (r.status === 'EXCUSED') entry.excused++;
  }

  const result = Array.from(map.values()).map((e) => ({
    ...e,
    percentage: e.total > 0 ? parseFloat(((e.present / e.total) * 100).toFixed(2)) : 0,
  }));

  successResponse(res, result, 'Attendance report generated');
};

export const getSummary = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { classId, month, year } = req.query as { classId: string; month: string; year: string };
  if (!classId || !month || !year) return next(createError('classId, month, and year are required', 400));

  const m = parseInt(month) - 1;
  const y = parseInt(year);
  const startDate = new Date(y, m, 1);
  const endDate = new Date(y, m + 1, 0, 23, 59, 59);

  const records = await prisma.attendance.findMany({
    where: { classId, date: { gte: startDate, lte: endDate } },
    orderBy: { date: 'asc' },
  });

  // Group by date
  const dayMap = new Map<string, { date: string; present: number; absent: number; late: number; excused: number; total: number }>();
  for (const r of records) {
    const dateStr = r.date.toISOString().split('T')[0];
    if (!dayMap.has(dateStr)) {
      dayMap.set(dateStr, { date: dateStr, present: 0, absent: 0, late: 0, excused: 0, total: 0 });
    }
    const entry = dayMap.get(dateStr)!;
    entry.total++;
    if (r.status === 'PRESENT') entry.present++;
    else if (r.status === 'ABSENT') entry.absent++;
    else if (r.status === 'LATE') entry.late++;
    else if (r.status === 'EXCUSED') entry.excused++;
  }

  successResponse(res, Array.from(dayMap.values()), 'Summary fetched');
};

export const getDailySummary = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { date } = req.query as { date: string };
  if (!date) return next(createError('date is required', 400));

  const targetDate = new Date(date);
  targetDate.setUTCHours(0,0,0,0);
  const nextDate = new Date(targetDate);
  nextDate.setDate(nextDate.getDate() + 1);

  const records = await prisma.attendance.findMany({
    where: { date: { gte: targetDate, lt: nextDate } },
    include: {
      class: { select: { id: true, name: true, section: true } },
    },
  });

  const classMap = new Map<string, { classId: string; className: string; total: number; present: number; absent: number; late: number; excused: number }>();
  
  // Initialize with all classes to show 0 if no records
  const allMatchedClasses = await prisma.class.findMany({ select: { id: true, name: true, section: true, _count: { select: { students: true } } }});
  const allClasses = sortClasses(allMatchedClasses);
  
  for (const cls of allClasses) {
    classMap.set(cls.id, {
      classId: cls.id,
      className: `${cls.name}-${cls.section}`,
      total: cls._count.students, // Using total students enrolled as base
      present: 0,
      absent: 0,
      late: 0,
      excused: 0
    });
  }

  for (const r of records) {
    if (r.classId) {
      const entry = classMap.get(r.classId);
      if (entry) {
        if (r.status === 'PRESENT') entry.present++;
        else if (r.status === 'ABSENT') entry.absent++;
        else if (r.status === 'LATE') entry.late++;
        else if (r.status === 'EXCUSED') entry.excused++;
      }
    }
  }

  // Adjust absent counts for students who weren't marked
  for (const entry of Array.from(classMap.values())) {
    const totalMarked = entry.present + entry.absent + entry.late + entry.excused;
    if (totalMarked < entry.total) {
      entry.absent += (entry.total - totalMarked);
    }
  }

  successResponse(res, Array.from(classMap.values()), 'Daily summary fetched');
};

export const getDashboardStats = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Total Students + class-wise strength (denominator for class %)
    const [totalStudents, classes] = await Promise.all([
      prisma.student.count(),
      prisma.class.findMany({
        select: { name: true, section: true, _count: { select: { students: true } } }
      })
    ]);

    // Today's attendance records
    const todayRecords = await prisma.attendance.findMany({
      where: { date: { gte: today, lt: tomorrow } },
      include: {
        student: { include: { user: { select: { name: true, phone: true } } } },
        class: { select: { name: true, section: true } }
      }
    });

    let todayPresent = 0;
    let todayAbsent = 0;
    let todayLeave = 0;

    const classStatsMap = new Map<string, { className: string; present: number; absent: number; marked: number; strength: number }>();
    const studentsOnLeave: any[] = [];
    const studentsAbsent: any[] = [];

    // Seed every class that has students so unmarked classes are visible too
    sortClasses(classes).forEach(c => {
      if (c._count.students > 0) {
        const clsName = `${c.name}-${c.section}`;
        classStatsMap.set(clsName, { className: clsName, present: 0, absent: 0, marked: 0, strength: c._count.students });
      }
    });

    todayRecords.forEach(record => {
      const clsName = `${record.class.name}-${record.class.section}`;
      if (!classStatsMap.has(clsName)) {
        classStatsMap.set(clsName, { className: clsName, present: 0, absent: 0, marked: 0, strength: 0 });
      }
      const cStat = classStatsMap.get(clsName)!;
      cStat.marked++;

      if (record.status === 'PRESENT' || record.status === 'LATE') {
        todayPresent++;
        cStat.present++;
      } else if (record.status === 'EXCUSED') {
        todayLeave++;
        cStat.absent++;
        studentsOnLeave.push({
          studentName: record.student.user.name,
          studentId: record.student.rollNo,
          mobileNumber: record.student.user.phone,
          className: clsName,
          reason: record.note || 'Excused Leave'
        });
      } else if (record.status === 'ABSENT') {
        todayAbsent++;
        cStat.absent++;
        studentsAbsent.push({
          studentName: record.student.user.name,
          studentId: record.student.rollNo,
          mobileNumber: record.student.user.phone,
          className: clsName,
          reason: record.note || 'Absent'
        });
      }
    });

    const classWise = Array.from(classStatsMap.values()).map(c => ({
      className: c.className,
      present: c.present,
      absent: c.absent,
      marked: c.marked,
      strength: c.strength,
      // % of the full class strength so unmarked students count against it
      percentage: c.strength > 0
        ? Math.round((c.present / c.strength) * 100)
        : (c.marked > 0 ? Math.round((c.present / c.marked) * 100) : 0)
    }));

    const markedStudents = todayRecords.length;
    const unmarkedStudents = Math.max(0, totalStudents - markedStudents);

    // Rate is out of students actually marked today (not the whole school roll)
    const attendancePercentage = markedStudents > 0 ? Math.round((todayPresent / markedStudents) * 100) : 0;

    // Weekly trend (last 5 days)
    const weeklyTrend: any[] = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    // Get last 5 days data (excluding today maybe, or including today)
    for (let i = 4; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setUTCHours(0,0,0,0);
      const nextD = new Date(d);
      nextD.setDate(nextD.getDate() + 1);

      const dRecords = await prisma.attendance.findMany({
        where: { date: { gte: d, lt: nextD } }
      });
      
      if (dRecords.length === 0) continue; // no records → skip instead of a misleading 0%

      let p = 0, a = 0;
      dRecords.forEach(r => {
        if (r.status === 'PRESENT' || r.status === 'LATE') p++;
        else a++;
      });

      weeklyTrend.push({
        day: dayNames[d.getDay()],
        present: p,
        absent: a,
        percentage: Math.round((p / dRecords.length) * 100)
      });
    }

    successResponse(res, {
      totalStudents,
      todayPresent,
      todayAbsent,
      todayLeave,
      markedStudents,
      unmarkedStudents,
      attendancePercentage,
      classWise,
      studentsOnLeave,
      studentsAbsent,
      weeklyTrend
    });

  } catch (error) {
    next(error);
  }
};

export const getMonthAudit = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const now = new Date();
    const y = Number(req.query.year) || now.getFullYear();
    const m = Number(req.query.month) || now.getMonth() + 1;

    const startDate = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
    // Widen start by 12h for local IST midnight storage safeguard, keep end at month end
    const queryStart = new Date(startDate.getTime() - 12 * 60 * 60 * 1000);
    const endDate = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));

    const [rawClasses, groupedRows, allDateRows] = await Promise.all([
      prisma.class.findMany({
        select: { id: true, name: true, section: true, _count: { select: { students: true } } },
      }),
      prisma.attendance.groupBy({
        by: ['date', 'classId'],
        where: { date: { gte: queryStart, lte: endDate } },
        _count: { id: true },
      }),
      prisma.attendance.groupBy({
        by: ['date'],
        _count: { id: true },
      }),
    ]);

    const activeClasses = sortClasses(rawClasses)
      .filter((c: any) => c._count?.students > 0)
      .map((c: any) => ({
        id: c.id,
        label: `${c.name}-${c.section}`,
        studentCount: c._count.students,
      }));

    const targetPrefix = `${y}-${String(m).padStart(2, '0')}`;
    const markedByDate: Record<string, { markedClasses: number; markedStudents: number; classIds: string[] }> = {};

    for (const row of groupedRows) {
      const ymd = row.date.toISOString().split('T')[0];
      if (!ymd.startsWith(targetPrefix)) continue;
      if (!markedByDate[ymd]) {
        markedByDate[ymd] = { markedClasses: 0, markedStudents: 0, classIds: [] };
      }
      markedByDate[ymd].markedStudents += Number(row._count?.id || 0);
      if (row.classId && !markedByDate[ymd].classIds.includes(row.classId)) {
        markedByDate[ymd].classIds.push(row.classId);
        markedByDate[ymd].markedClasses += 1;
      }
    }

    const monthBucket = new Map<string, { year: number; month: number; days: Set<string>; recordCount: number }>();
    for (const row of allDateRows) {
      const ymd = row.date.toISOString().split('T')[0];
      const [ry, rm] = ymd.split('-').map(Number);
      if (!ry || !rm) continue;
      const key = `${ry}-${rm}`;
      if (!monthBucket.has(key)) {
        monthBucket.set(key, { year: ry, month: rm, days: new Set<string>(), recordCount: 0 });
      }
      const b = monthBucket.get(key)!;
      b.days.add(ymd);
      b.recordCount += Number(row._count?.id || 0);
    }

    const recordedMonths = Array.from(monthBucket.values())
      .map((b) => ({
        year: b.year,
        month: b.month,
        workingDays: b.days.size,
        recordCount: b.recordCount,
      }))
      .sort((a, b) => (b.year !== a.year ? b.year - a.year : b.month - a.month));

    successResponse(res, {
      year: y,
      month: m,
      totalClasses: activeClasses.length,
      classes: activeClasses,
      markedByDate,
      recordedMonths,
    }, 'Student attendance month audit fetched');
  } catch (error) {
    next(error);
  }
};
