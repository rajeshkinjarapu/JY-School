import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { prisma } from '../utils/prisma';
import { successResponse, paginatedResponse } from '../utils/response';
import { ensureSecurityTables } from '../utils/ensureSecurityTables';

/**
 * Incident Reporting API — field incident / event reports raised by the gate
 * officer (Security_Officer_App_Plan.md §4.4). Severity: low | medium | high.
 */

const buildIncidentFilters = (req: AuthRequest) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;
  const severity = (req.query.severity as string) || '';
  const status = (req.query.status as string) || '';
  const category = (req.query.category as string) || '';
  const where: any = {};

  if (severity) where.severity = severity;
  if (status) where.status = status;
  if (category) where.category = category;

  return { page, limit, skip, where };
};

export const listIncidents = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSecurityTables();
    const { page, limit, skip, where } = buildIncidentFilters(req);

    const [items, total] = await Promise.all([
      prisma.incident.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
      prisma.incident.count({ where }),
    ]);

    paginatedResponse(res, items, total, page, limit, 'Incidents fetched');
  } catch (error) {
    next(error);
  }
};

export const getIncidentById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSecurityTables();
    const incident = await prisma.incident.findUnique({ where: { id: req.params.id } });
    if (!incident) return next(createError('Incident not found', 404));
    successResponse(res, incident, 'Incident fetched');
  } catch (error) {
    next(error);
  }
};

export const createIncident = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSecurityTables();
    const user = req.user!;
    const { title, category, severity, description, location, gate, photoUrl } = req.body;

    if (!title || !String(title).trim()) {
      return next(createError('Incident title is required', 400));
    }

    const incident = await prisma.incident.create({
      data: {
        title: String(title).trim(),
        category: category ? String(category).trim() : 'General',
        severity: severity ? String(severity).toLowerCase() : 'low',
        description: description || null,
        location: location ? String(location).trim() : null,
        gate: gate ? String(gate).trim() : null,
        photoUrl: photoUrl || null,
        status: 'OPEN',
        reportedById: user.id ?? null,
        reportedByName: user.name ?? null,
      },
    });

    successResponse(res, incident, 'Incident reported', 201);
  } catch (error) {
    next(error);
  }
};

export const updateIncident = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSecurityTables();
    const { id } = req.params;
    const incident = await prisma.incident.findUnique({ where: { id } });
    if (!incident) return next(createError('Incident not found', 404));

    const { status, severity, title, category, description, location } = req.body;
    const data: any = {};

    if (status) {
      data.status = status;
      data.resolvedAt = status === 'RESOLVED' ? new Date() : null;
    }
    if (severity) data.severity = String(severity).toLowerCase();
    if (title) data.title = String(title).trim();
    if (category) data.category = String(category).trim();
    if (description !== undefined) data.description = description;
    if (location !== undefined) data.location = location;

    const updated = await prisma.incident.update({ where: { id }, data });
    successResponse(res, updated, 'Incident updated');
  } catch (error) {
    next(error);
  }
};

export const deleteIncident = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSecurityTables();
    const { id } = req.params;
    const incident = await prisma.incident.findUnique({ where: { id } });
    if (!incident) return next(createError('Incident not found', 404));

    await prisma.incident.delete({ where: { id } });
    successResponse(res, null, 'Incident deleted');
  } catch (error) {
    next(error);
  }
};

export const incidentStats = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSecurityTables();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [total, open, low, medium, high, today] = await Promise.all([
      prisma.incident.count(),
      prisma.incident.count({ where: { status: 'OPEN' } }),
      prisma.incident.count({ where: { severity: 'low' } }),
      prisma.incident.count({ where: { severity: 'medium' } }),
      prisma.incident.count({ where: { severity: 'high' } }),
      prisma.incident.count({ where: { createdAt: { gte: startOfDay } } }),
    ]);

    successResponse(
      res,
      { total, open, bySeverity: { low, medium, high }, today },
      'Incident stats fetched'
    );
  } catch (error) {
    next(error);
  }
};
