import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { prisma } from '../utils/prisma';
import { successResponse, paginatedResponse } from '../utils/response';
import { Role } from '../types/enums';
import { clearDashboardCache } from './dashboard.controller';

async function dispatchAnnouncementNotifications(ann: {
  title: string;
  targetRoles: string;
}): Promise<void> {
  try {
    const rolesList = ann.targetRoles
      ? ann.targetRoles.split(',').map((r) => r.trim()).filter(Boolean)
      : [];
    const { createSystemNotification } = await import('./notifications.controller');
    if (rolesList.length === 0) {
      createSystemNotification({
        title: `📢 New Announcement`,
        message: `${ann.title}`,
        type: 'ANNOUNCEMENT',
        link: '/announcements',
      });
    } else {
      for (const r of rolesList) {
        createSystemNotification({
          role: r,
          title: `📢 New Announcement`,
          message: `${ann.title}`,
          type: 'ANNOUNCEMENT',
          link: '/announcements',
        });
      }
    }
  } catch (e) {
    console.error('Failed to send Announcement notification:', e);
  }
}

let _isPublishingDue = false;
export async function publishDueScheduledAnnouncements(): Promise<number> {
  if (_isPublishingDue) return 0;
  _isPublishingDue = true;
  try {
    const now = new Date();
    const due = await prisma.announcement.findMany({
      where: {
        status: 'SCHEDULED',
        scheduledAt: { not: null, lte: now },
      },
      select: { id: true, title: true, targetRoles: true },
    });
    if (due.length === 0) return 0;

    let publishedCount = 0;
    for (const ann of due) {
      // Atomic conditional update so concurrent ticks/requests can NEVER double-notify
      const res = await prisma.announcement.updateMany({
        where: { id: ann.id, status: 'SCHEDULED' },
        data: { status: 'PUBLISHED', isActive: true },
      });
      if (res.count === 1) {
        publishedCount += 1;
        await dispatchAnnouncementNotifications(ann);
      }
    }
    if (publishedCount > 0) {
      clearDashboardCache();
      console.log(`[Announcements Scheduler] Auto-published ${publishedCount} scheduled announcement(s).`);
    }
    return publishedCount;
  } catch (err) {
    console.error('[Announcements Scheduler] Error:', err);
    return 0;
  } finally {
    _isPublishingDue = false;
  }
}

export const getAll = async (req: AuthRequest, res: Response): Promise<void> => {
  await publishDueScheduledAnnouncements().catch(() => {});

  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;
  const skip = (page - 1) * limit;
  const statusFilter = req.query.status as string | undefined;

  const userRole = req.user!.role;
  const now = new Date();

  let where: any = {};

  // Admins see all; others see only published & active matching their role (and class for students)
  if (userRole === Role.SUPER_ADMIN || userRole === Role.ADMIN) {
    if (statusFilter) where.status = statusFilter;
  } else {
    const andConditions: any[] = [
      { OR: [{ targetRoles: '' }, { targetRoles: 'ALL' }, { targetRoles: { contains: 'ALL' } }, { targetRoles: { contains: userRole } }] },
      { OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }] },
      { OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] },
    ];

    if (userRole === Role.STUDENT && req.user?.id) {
      const student = await prisma.student.findUnique({
        where: { userId: req.user.id },
        select: { class: { select: { name: true, section: true } } },
      });
      if (student?.class) {
        const clsName = student.class.name;
        const clsFull = `${student.class.name}-${student.class.section}`;
        const clsSpace = `${student.class.name} ${student.class.section}`;
        andConditions.push({
          OR: [
            { targetClass: null },
            { targetClass: '' },
            { targetClass: { equals: 'ALL', mode: 'insensitive' } },
            { targetClass: { equals: clsName, mode: 'insensitive' } },
            { targetClass: { equals: clsFull, mode: 'insensitive' } },
            { targetClass: { equals: clsSpace, mode: 'insensitive' } },
          ],
        });
      }
    }

    where = {
      isActive: true,
      status: 'PUBLISHED',
      AND: andConditions,
    };
  }

  const [announcements, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      include: {
        createdBy: { select: { name: true, role: true } },
        reads: { select: { userId: true } },
      },
    }),
    prisma.announcement.count({ where }),
  ]);

  // Add read count and hasRead flag for current user
  const userId = req.user!.id;
  const enriched = announcements.map((a) => ({
    ...a,
    readCount: a.reads.length,
    hasRead: a.reads.some((r) => r.userId === userId),
  }));

  paginatedResponse(res, enriched, total, page, limit, 'Announcements fetched');
};

export const getById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const announcement = await prisma.announcement.findUnique({
    where: { id },
    include: {
      createdBy: { select: { name: true, role: true } },
      reads: { select: { userId: true, user: { select: { name: true } }, readAt: true } },
    },
  });
  if (!announcement) return next(createError('Announcement not found', 404));
  const userId = req.user!.id;
  successResponse(res, {
    ...announcement,
    readCount: announcement.reads.length,
    hasRead: announcement.reads.some((r) => r.userId === userId),
  }, 'Announcement fetched');
};

export const create = async (req: AuthRequest, res: Response): Promise<void> => {
  const { title, content, targetRoles, targetClass, priority, status, expiresAt, scheduledAt, attachments, image, sendNotification } = req.body;

  const parsedScheduled = scheduledAt ? new Date(scheduledAt) : null;
  const isValidScheduled = parsedScheduled && !Number.isNaN(parsedScheduled.getTime());
  if (status === 'SCHEDULED' && !isValidScheduled) {
    res.status(400).json({ success: false, message: 'Please choose a valid scheduled date and time.' });
    return;
  }
  const shouldAutoPublishNow = status === 'SCHEDULED' && isValidScheduled && parsedScheduled!.getTime() <= Date.now();
  const computedStatus = shouldAutoPublishNow
    ? 'PUBLISHED'
    : (status || (isValidScheduled ? 'SCHEDULED' : 'PUBLISHED'));
  const normalizedRoles = Array.isArray(targetRoles) ? targetRoles.join(',') : (targetRoles || '');

  const announcement = await prisma.announcement.create({
    data: {
      title,
      content,
      targetRoles: normalizedRoles,
      targetClass: targetClass || null,
      priority: priority || 'NORMAL',
      status: computedStatus,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      scheduledAt: computedStatus === 'SCHEDULED' && isValidScheduled ? parsedScheduled : null,
      attachments: Array.isArray(attachments) ? attachments : [],
      image: image || null,
      createdById: req.user!.id,
    },
    include: { createdBy: { select: { name: true, role: true } } },
  });

  // Send notifications only for PUBLISHED announcements when sendNotification is not disabled
  if (computedStatus === 'PUBLISHED' && sendNotification !== false) {
    await dispatchAnnouncementNotifications({ title, targetRoles: normalizedRoles });
  }

  clearDashboardCache();
  successResponse(res, announcement, computedStatus === 'SCHEDULED' ? 'Announcement scheduled' : 'Announcement created', 201);
};

export const update = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const { title, content, targetRoles, targetClass, priority, status, expiresAt, scheduledAt, attachments, image, isPinned, sendNotification } = req.body;

  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) return next(createError('Announcement not found', 404));

  const nextStatus = status || existing.status;
  const parsedScheduled = scheduledAt !== undefined
    ? (scheduledAt ? new Date(scheduledAt) : null)
    : existing.scheduledAt;

  if (nextStatus === 'SCHEDULED' && (!parsedScheduled || Number.isNaN(parsedScheduled.getTime()))) {
    return next(createError('Please choose a valid scheduled date and time.', 400));
  }

  const parsedExpires = expiresAt !== undefined
    ? (expiresAt ? new Date(expiresAt) : null)
    : existing.expiresAt;

  const finalStatus = nextStatus === 'SCHEDULED' && parsedScheduled && parsedScheduled.getTime() <= Date.now()
    ? 'PUBLISHED'
    : nextStatus;

  const finalRoles = targetRoles !== undefined
    ? (Array.isArray(targetRoles) ? targetRoles.join(',') : String(targetRoles || ''))
    : existing.targetRoles;

  const announcement = await prisma.announcement.update({
    where: { id },
    data: {
      title: title !== undefined ? title : existing.title,
      content: content !== undefined ? content : existing.content,
      targetRoles: finalRoles,
      targetClass: targetClass !== undefined ? (targetClass || null) : existing.targetClass,
      priority: priority || existing.priority,
      status: finalStatus,
      isPinned: isPinned !== undefined ? isPinned : existing.isPinned,
      expiresAt: parsedExpires,
      scheduledAt: finalStatus === 'SCHEDULED' ? parsedScheduled : null,
      attachments: Array.isArray(attachments) ? attachments : existing.attachments,
      image: image !== undefined ? image : existing.image,
    },
  });

  if (existing.status !== 'PUBLISHED' && finalStatus === 'PUBLISHED' && sendNotification !== false) {
    await dispatchAnnouncementNotifications({
      title: announcement.title,
      targetRoles: announcement.targetRoles,
    });
  }

  clearDashboardCache();
  successResponse(res, announcement, finalStatus === 'SCHEDULED' ? 'Announcement scheduled' : 'Announcement updated');
};

export const deleteAnnouncement = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) return next(createError('Announcement not found', 404));
  await prisma.announcement.delete({ where: { id } });
  
  clearDashboardCache();
  successResponse(res, null, 'Announcement deleted');
};

export const toggleActive = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) return next(createError('Announcement not found', 404));
  const announcement = await prisma.announcement.update({
    where: { id },
    data: { isActive: !existing.isActive },
  });
  
  clearDashboardCache();
  successResponse(res, announcement, `Announcement ${announcement.isActive ? 'activated' : 'deactivated'}`);
};

export const togglePin = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) return next(createError('Announcement not found', 404));
  const announcement = await prisma.announcement.update({
    where: { id },
    data: { isPinned: !existing.isPinned },
  });
  
  clearDashboardCache();
  successResponse(res, announcement, `Announcement ${announcement.isPinned ? 'pinned' : 'unpinned'}`);
};

export const markAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
  const id = req.params.id as string;
  const userId = req.user!.id;
  const userName = req.user!.name || 'A user';
  
  await prisma.announcementRead.upsert({
    where: { announcementId_userId: { announcementId: id, userId } },
    create: { announcementId: id, userId },
    update: { readAt: new Date() },
  });

  try {
    const announcement = await prisma.announcement.findUnique({ where: { id } });
    if (announcement) {
      const { createSystemNotification } = await import('./notifications.controller');
      createSystemNotification({
        userId: announcement.createdById,
        title: 'Announcement Read',
        message: `${userName} read your announcement: "${announcement.title}"`,
        type: 'SYSTEM',
        link: `/announcements`,
      });
    }
  } catch (e) {
    console.error('Failed to send read notification to admin:', e);
  }

  successResponse(res, null, 'Marked as read');
};

export const getReadStats = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) return next(createError('Announcement not found', 404));

  // Find all users who are supposed to receive this announcement
  let targetUsersWhere: any = { isActive: true };
  if (existing.targetRoles && existing.targetRoles.trim() !== '') {
    const roles = existing.targetRoles.split(',').map(r => r.trim());
    targetUsersWhere.role = { in: roles };
  }

  // Get all potential target users
  const potentialUsers = await prisma.user.findMany({
    where: targetUsersWhere,
    select: { id: true, name: true, role: true }
  });

  // Get those who actually read it
  const reads = await prisma.announcementRead.findMany({
    where: { announcementId: id },
  });

  const readMap = new Map();
  for (const r of reads) {
    readMap.set(r.userId, r.readAt);
  }

  const result = potentialUsers.map(u => ({
    id: u.id,
    name: u.name,
    role: u.role,
    hasRead: readMap.has(u.id),
    readAt: readMap.get(u.id) || null,
  }));

  successResponse(res, { readCount: reads.length, totalCount: result.length, readers: result }, 'Read stats fetched');
};
