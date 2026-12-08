import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { prisma } from '../utils/prisma';
import { successResponse, paginatedResponse } from '../utils/response';
import { ensureSecurityTables } from '../utils/ensureSecurityTables';

/**
 * Visitor Management API — offline-first front-desk check-in / check-out for the
 * Security Officer app (Security_Officer_App_Plan.md §4.3).
 */

const buildVisitorFilters = (req: AuthRequest) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;
  const status = (req.query.status as string) || '';
  const gate = (req.query.gate as string) || '';
  const search = (req.query.search as string) || '';
  const where: any = {};

  if (status) where.status = status;
  if (gate) where.gate = gate;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
      { host: { contains: search, mode: 'insensitive' } },
      { purpose: { contains: search, mode: 'insensitive' } },
    ];
  }

  return { page, limit, skip, where };
};

export const listVisitors = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSecurityTables();
    const { page, limit, skip, where } = buildVisitorFilters(req);

    const [items, total] = await Promise.all([
      prisma.visitor.findMany({ where, skip, take: limit, orderBy: { checkedInAt: 'desc' } }),
      prisma.visitor.count({ where }),
    ]);

    paginatedResponse(res, items, total, page, limit, 'Visitors fetched');
  } catch (error) {
    next(error);
  }
};

export const getVisitorById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSecurityTables();
    const visitor = await prisma.visitor.findUnique({ where: { id: req.params.id } });
    if (!visitor) return next(createError('Visitor not found', 404));
    successResponse(res, visitor, 'Visitor fetched');
  } catch (error) {
    next(error);
  }
};

export const createVisitor = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSecurityTables();
    const user = req.user!;
    const { name, phone, purpose, host, gate, photoUrl, notes, checkedInAt } = req.body;

    if (!name || !String(name).trim()) {
      return next(createError('Visitor name is required', 400));
    }

    const visitor = await prisma.visitor.create({
      data: {
        name: String(name).trim(),
        phone: phone ? String(phone).trim() : null,
        purpose: purpose ? String(purpose).trim() : null,
        host: host ? String(host).trim() : null,
        gate: gate ? String(gate).trim() : 'Main Gate',
        photoUrl: photoUrl || null,
        notes: notes || null,
        status: 'INSIDE',
        createdById: user.id ?? null,
        checkedInAt: checkedInAt ? new Date(checkedInAt) : new Date(),
      },
    });

    successResponse(res, visitor, 'Visitor checked in', 201);
  } catch (error) {
    next(error);
  }
};

export const checkOutVisitor = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSecurityTables();
    const { id } = req.params;
    const visitor = await prisma.visitor.findUnique({ where: { id } });
    if (!visitor) return next(createError('Visitor not found', 404));
    if (visitor.status === 'CHECKED_OUT') {
      return next(createError('Visitor already checked out', 400));
    }

    const updated = await prisma.visitor.update({
      where: { id },
      data: { status: 'CHECKED_OUT', checkedOutAt: new Date() },
    });

    successResponse(res, updated, 'Visitor checked out');
  } catch (error) {
    next(error);
  }
};

export const deleteVisitor = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSecurityTables();
    const { id } = req.params;
    const visitor = await prisma.visitor.findUnique({ where: { id } });
    if (!visitor) return next(createError('Visitor not found', 404));

    await prisma.visitor.delete({ where: { id } });
    successResponse(res, null, 'Visitor deleted');
  } catch (error) {
    next(error);
  }
};

export const visitorStats = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSecurityTables();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [inside, checkedOutToday, totalToday] = await Promise.all([
      prisma.visitor.count({ where: { status: 'INSIDE' } }),
      prisma.visitor.count({ where: { status: 'CHECKED_OUT', checkedOutAt: { gte: startOfDay } } }),
      prisma.visitor.count({ where: { checkedInAt: { gte: startOfDay } } }),
    ]);

    successResponse(res, { inside, checkedOutToday, totalToday }, 'Visitor stats fetched');
  } catch (error) {
    next(error);
  }
};
