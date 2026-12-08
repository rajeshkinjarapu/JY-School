import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import {
  listIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident,
  incidentStats,
} from '../controllers/incident.controller';

const router = Router();
router.use(authenticate);

// @ts-ignore
const gateGuard = authorize('SUPER_ADMIN', 'ADMIN', 'SECURITY' as any, 'TEACHER');

router.get('/stats', gateGuard, incidentStats);
router.get('/', gateGuard, listIncidents);
router.post('/', gateGuard, createIncident);
router.get('/:id', gateGuard, getIncidentById);
router.patch('/:id', gateGuard, updateIncident);
// @ts-ignore
router.delete('/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteIncident);

export default router;
