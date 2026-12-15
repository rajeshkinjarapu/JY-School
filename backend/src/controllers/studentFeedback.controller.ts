import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { prisma, getCurrentDbKey } from '../utils/prisma';

const ensuredFeedbackDbs = new Set<string>();

export const ensureStudentFeedbackTableExists = async () => {
  const dbKey = getCurrentDbKey();
  if (ensuredFeedbackDbs.has(dbKey)) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "StudentFeedback" (
        "id" TEXT PRIMARY KEY,
        "studentId" TEXT NOT NULL REFERENCES "Student"("id") ON DELETE CASCADE,
        "teacherId" TEXT REFERENCES "Teacher"("id") ON DELETE SET NULL,
        "submittedByUserId" TEXT NOT NULL,
        "submittedByName" TEXT NOT NULL,
        "classId" TEXT REFERENCES "Class"("id") ON DELETE SET NULL,
        "academicRating" INTEGER NOT NULL DEFAULT 5,
        "disciplineRating" INTEGER NOT NULL DEFAULT 5,
        "homeworkRating" INTEGER NOT NULL DEFAULT 5,
        "participationRating" INTEGER NOT NULL DEFAULT 5,
        "overallRating" DOUBLE PRECISION NOT NULL DEFAULT 5.0,
        "category" TEXT NOT NULL DEFAULT 'ACADEMIC',
        "priority" TEXT NOT NULL DEFAULT 'POSITIVE',
        "strengths" TEXT,
        "improvements" TEXT,
        "remarks" TEXT NOT NULL,
        "notifyParentRequired" BOOLEAN NOT NULL DEFAULT false,
        "status" TEXT NOT NULL DEFAULT 'PENDING',
        "adminNote" TEXT,
        "reviewedById" TEXT,
        "reviewedByName" TEXT,
        "reviewedAt" TIMESTAMP(3),
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "StudentFeedback_studentId_idx" ON "StudentFeedback"("studentId")`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "StudentFeedback_teacherId_idx" ON "StudentFeedback"("teacherId")`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "StudentFeedback_classId_idx" ON "StudentFeedback"("classId")`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "StudentFeedback_status_idx" ON "StudentFeedback"("status")`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "StudentFeedback_priority_idx" ON "StudentFeedback"("priority")`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "StudentFeedback_createdAt_idx" ON "StudentFeedback"("createdAt")`);
    ensuredFeedbackDbs.add(dbKey);
  } catch (err: any) {
    console.warn('[StudentFeedback] Table check warning:', err?.message);
  }
};

const clampRating = (val: any, fallback = 5) => {
  const n = Number(val);
  if (isNaN(n)) return fallback;
  return Math.min(5, Math.max(1, Math.round(n)));
};

const VALID_CATEGORIES = ['ACADEMIC', 'BEHAVIOR', 'HOMEWORK', 'ATTENDANCE', 'APPRECIATION', 'HEALTH_WELLNESS'];
const VALID_PRIORITIES = ['POSITIVE', 'NEUTRAL', 'NEEDS_ATTENTION', 'URGENT'];
const VALID_STATUSES = ['PENDING', 'REVIEWED', 'ACTION_TAKEN', 'RESOLVED'];

const serializeFeedback = (fb: any) => ({
  id: fb.id,
  studentId: fb.studentId,
  studentName: fb.student?.user?.name || 'Student',
  studentPhotoUrl: fb.student?.user?.photoUrl || null,
  rollNo: fb.student?.rollNo || '',
  fatherName: fb.student?.fatherName || '',
  fatherPhone: fb.student?.fatherPhone || fb.student?.motherPhone || fb.student?.guardianPhone || fb.student?.user?.phone || '',
  classId: fb.classId || fb.student?.classId || null,
  className: fb.class
    ? `${fb.class.name} ${fb.class.section || ''}`.trim()
    : fb.student?.class
      ? `${fb.student.class.name} ${fb.student.class.section || ''}`.trim()
      : 'Unassigned',
  teacherId: fb.teacherId,
  employeeId: fb.teacher?.employeeId || '',
  submittedByUserId: fb.submittedByUserId,
  submittedByName: fb.teacher?.user?.name || fb.submittedByName || 'Faculty',
  academicRating: fb.academicRating,
  disciplineRating: fb.disciplineRating,
  homeworkRating: fb.homeworkRating,
  participationRating: fb.participationRating,
  overallRating: fb.overallRating,
  category: fb.category,
  priority: fb.priority,
  strengths: fb.strengths || '',
  improvements: fb.improvements || '',
  remarks: fb.remarks,
  notifyParentRequired: fb.notifyParentRequired,
  status: fb.status,
  adminNote: fb.adminNote || '',
  reviewedById: fb.reviewedById || null,
  reviewedByName: fb.reviewedByName || '',
  reviewedAt: fb.reviewedAt,
  createdAt: fb.createdAt,
  updatedAt: fb.updatedAt,
});

export const createStudentFeedback = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    const role = (req.user.role || '').toUpperCase();
    if (!['TEACHER', 'ADMIN', 'SUPER_ADMIN'].includes(role)) {
      return res.status(403).json({ success: false, message: 'Only teachers and administrators can submit student feedback.' });
    }

    await ensureStudentFeedbackTableExists();

    const {
      studentId,
      academicRating,
      disciplineRating,
      homeworkRating,
      participationRating,
      category,
      priority,
      strengths,
      improvements,
      remarks,
      notifyParentRequired,
    } = req.body || {};

    if (!studentId) {
      return res.status(400).json({ success: false, message: 'Please select a student.' });
    }

    const cleanRemarks = String(remarks || '').trim();
    if (!cleanRemarks) {
      return res.status(400).json({ success: false, message: 'Please enter feedback remarks for the student.' });
    }

    const student = await prisma.student.findUnique({
      where: { id: String(studentId) },
      include: {
        user: { select: { name: true, photoUrl: true, phone: true } },
        class: { select: { id: true, name: true, section: true } },
      },
    });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Selected student record not found.' });
    }

    const teacher = await prisma.teacher.findUnique({
      where: { userId: req.user.id },
      select: { id: true, employeeId: true, user: { select: { name: true } } },
    });

    const aRate = clampRating(academicRating, 5);
    const dRate = clampRating(disciplineRating, 5);
    const hRate = clampRating(homeworkRating, 5);
    const pRate = clampRating(participationRating, 5);
    const overall = Number(((aRate + dRate + hRate + pRate) / 4).toFixed(1));

    const cleanCat = VALID_CATEGORIES.includes(String(category || '').toUpperCase())
      ? String(category).toUpperCase()
      : 'ACADEMIC';
    const cleanPriority = VALID_PRIORITIES.includes(String(priority || '').toUpperCase())
      ? String(priority).toUpperCase()
      : 'POSITIVE';

    const submitterName = teacher?.user?.name || req.user.name || 'Teacher';

    const created = await prisma.studentFeedback.create({
      data: {
        studentId: student.id,
        teacherId: teacher?.id || null,
        submittedByUserId: req.user.id,
        submittedByName: submitterName,
        classId: student.classId || null,
        academicRating: aRate,
        disciplineRating: dRate,
        homeworkRating: hRate,
        participationRating: pRate,
        overallRating: overall,
        category: cleanCat,
        priority: cleanPriority,
        strengths: strengths ? String(strengths).trim() : null,
        improvements: improvements ? String(improvements).trim() : null,
        remarks: cleanRemarks,
        notifyParentRequired: Boolean(notifyParentRequired) || cleanPriority === 'URGENT',
        status: 'PENDING',
      },
      include: {
        student: {
          include: {
            user: { select: { name: true, photoUrl: true, phone: true } },
            class: { select: { id: true, name: true, section: true } },
          },
        },
        teacher: {
          include: { user: { select: { name: true } } },
        },
        class: { select: { id: true, name: true, section: true } },
      },
    });

    // Notify ADMIN & SUPER_ADMIN asynchronously so they see it in dashboard notifications
    const studentDisplay = `${student.user?.name || 'Student'} (${student.rollNo})`;
    const classDisplay = student.class ? `${student.class.name} ${student.class.section || ''}`.trim() : '';
    const notifType = cleanPriority === 'URGENT' ? 'WARNING' : 'INFO';
    prisma.notification.createMany({
      data: ['SUPER_ADMIN', 'ADMIN'].map((targetRole) => ({
        role: targetRole,
        title: cleanPriority === 'URGENT'
          ? `Urgent Student Feedback: ${studentDisplay}`
          : `New Student Feedback: ${studentDisplay}`,
        message: `${submitterName} submitted ${cleanCat.toLowerCase()} feedback for ${studentDisplay}${classDisplay ? ` (${classDisplay})` : ''}.`,
        type: notifType,
        link: '/student-feedback/admin',
        isRead: false,
      })),
    }).catch(() => {});

    return res.status(201).json({
      success: true,
      message: 'Student feedback submitted to Admin successfully!',
      data: serializeFeedback(created),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Failed to submit student feedback' });
  }
};

export const getMyStudentFeedbacks = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    await ensureStudentFeedbackTableExists();

    const teacher = await prisma.teacher.findUnique({
      where: { userId: req.user.id },
      select: { id: true },
    });

    const where: any = teacher
      ? { OR: [{ submittedByUserId: req.user.id }, { teacherId: teacher.id }] }
      : { submittedByUserId: req.user.id };

    const items = await prisma.studentFeedback.findMany({
      where,
      include: {
        student: {
          include: {
            user: { select: { name: true, photoUrl: true, phone: true } },
            class: { select: { id: true, name: true, section: true } },
          },
        },
        teacher: {
          include: { user: { select: { name: true } } },
        },
        class: { select: { id: true, name: true, section: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 250,
    });

    const serialized = items.map(serializeFeedback);
    const stats = {
      total: serialized.length,
      pending: serialized.filter((f) => f.status === 'PENDING').length,
      reviewed: serialized.filter((f) => f.status === 'REVIEWED' || f.status === 'ACTION_TAKEN').length,
      resolved: serialized.filter((f) => f.status === 'RESOLVED').length,
      urgent: serialized.filter((f) => f.priority === 'URGENT' || f.priority === 'NEEDS_ATTENTION').length,
    };

    return res.json({ success: true, data: serialized, stats });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Failed to load submitted feedbacks' });
  }
};

export const getAdminStudentFeedbacks = async (req: AuthRequest, res: Response) => {
  try {
    await ensureStudentFeedbackTableExists();

    const { classId, teacherId, status, priority, category, search } = req.query;
    const where: any = {};

    if (classId && classId !== 'ALL') where.classId = String(classId);
    if (teacherId && teacherId !== 'ALL') where.submittedByUserId = String(teacherId);
    if (status && status !== 'ALL') where.status = String(status);
    if (priority && priority !== 'ALL') where.priority = String(priority);
    if (category && category !== 'ALL') where.category = String(category);

    const items = await prisma.studentFeedback.findMany({
      where,
      include: {
        student: {
          include: {
            user: { select: { name: true, photoUrl: true, phone: true } },
            class: { select: { id: true, name: true, section: true } },
          },
        },
        teacher: {
          include: { user: { select: { name: true } } },
        },
        class: { select: { id: true, name: true, section: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });

    let serialized = items.map(serializeFeedback);

    const term = String(search || '').trim().toLowerCase();
    if (term) {
      serialized = serialized.filter((f) =>
        `${f.studentName} ${f.rollNo} ${f.className} ${f.submittedByName} ${f.remarks} ${f.strengths} ${f.improvements}`
          .toLowerCase()
          .includes(term)
      );
    }

    // Also compute overall KPIs across unfiltered records when filters are applied? Computing from all records gives accurate dashboard counters
    const allForStats = Object.keys(where).length === 0 && !term
      ? serialized
      : await prisma.studentFeedback.findMany({
          select: { status: true, priority: true, overallRating: true, notifyParentRequired: true },
        });

    const total = allForStats.length;
    const avgRating = total > 0
      ? Number((allForStats.reduce((sum, r) => sum + (Number(r.overallRating) || 0), 0) / total).toFixed(1))
      : 0;

    const stats = {
      total,
      pending: allForStats.filter((f) => f.status === 'PENDING').length,
      urgent: allForStats.filter((f) => f.priority === 'URGENT' || f.priority === 'NEEDS_ATTENTION').length,
      resolved: allForStats.filter((f) => f.status === 'RESOLVED' || f.status === 'ACTION_TAKEN').length,
      avgRating,
    };

    return res.json({ success: true, data: serialized, stats });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Failed to fetch student feedbacks' });
  }
};

export const reviewStudentFeedback = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    await ensureStudentFeedbackTableExists();

    const id = String(req.params.id || '');
    const { status, adminNote } = req.body || {};

    const cleanStatus = VALID_STATUSES.includes(String(status || '').toUpperCase())
      ? String(status).toUpperCase()
      : 'REVIEWED';

    const existing = await prisma.studentFeedback.findUnique({
      where: { id },
      include: {
        student: { include: { user: { select: { name: true } } } },
      },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Feedback entry not found.' });
    }

    const updated = await prisma.studentFeedback.update({
      where: { id },
      data: {
        status: cleanStatus,
        adminNote: adminNote !== undefined ? String(adminNote).trim() || null : existing.adminNote,
        reviewedById: req.user.id,
        reviewedByName: req.user.name || 'Administrator',
        reviewedAt: new Date(),
      },
      include: {
        student: {
          include: {
            user: { select: { name: true, photoUrl: true, phone: true } },
            class: { select: { id: true, name: true, section: true } },
          },
        },
        teacher: {
          include: { user: { select: { name: true } } },
        },
        class: { select: { id: true, name: true, section: true } },
      },
    });

    // Notify submitting teacher that Admin reviewed their feedback
    if (existing.submittedByUserId) {
      prisma.notification.create({
        data: {
          userId: existing.submittedByUserId,
          title: `Feedback ${cleanStatus.replace('_', ' ')}: ${existing.student?.user?.name || 'Student'}`,
          message: adminNote
            ? `Admin replied: "${String(adminNote).trim().slice(0, 140)}"`
            : `Administrator marked your student feedback as ${cleanStatus.replace('_', ' ')}.`,
          type: cleanStatus === 'RESOLVED' ? 'SUCCESS' : 'INFO',
          link: '/student-feedback/teacher',
          isRead: false,
        },
      }).catch(() => {});
    }

    return res.json({
      success: true,
      message: `Feedback updated to ${cleanStatus.replace('_', ' ')}`,
      data: serializeFeedback(updated),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Failed to update feedback review' });
  }
};

export const deleteStudentFeedback = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    await ensureStudentFeedbackTableExists();

    const id = String(req.params.id || '');
    const existing = await prisma.studentFeedback.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Feedback entry not found.' });
    }

    const role = (req.user.role || '').toUpperCase();
    const isAdmin = role === 'SUPER_ADMIN' || role === 'ADMIN';

    if (!isAdmin) {
      if (existing.submittedByUserId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'You can only delete your own feedback entries.' });
      }
      if (existing.status !== 'PENDING') {
        return res.status(400).json({ success: false, message: 'Reviewed feedbacks cannot be deleted by teacher.' });
      }
    }

    await prisma.studentFeedback.delete({ where: { id } });
    return res.json({ success: true, message: 'Feedback entry deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Failed to delete feedback' });
  }
};
