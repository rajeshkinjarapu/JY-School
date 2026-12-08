import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import {
  listVisitors,
  getVisitorById,
  createVisitor,
  checkOutVisitor,
  deleteVisitor,
  visitorStats,
} from '../controllers/visitor.controller';

const router = Router();
router.use(authenticate);

// @ts-ignore
const gateGuard = authorize('SUPER_ADMIN', 'ADMIN', 'SECURITY' as any, 'TEACHER');

router.get('/stats', gateGuard, visitorStats);
router.get('/', gateGuard, listVisitors);
router.post('/', gateGuard, createVisitor);
router.get('/:id', gateGuard, getVisitorById);
router.patch('/:id/checkout', gateGuard, checkOutVisitor);
// @ts-ignore
router.delete('/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteVisitor);

export default router;
