import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import {
  enquiries,
  calls,
  postal,
  complaints,
  enquiryTypes,
  visitorPurposes,
  frontOfficeDashboard,
} from '../controllers/frontOffice.controller';
import {
  listVisitors,
  getVisitorById,
  createVisitor,
  checkOutVisitor,
  deleteVisitor,
  visitorStats,
} from '../controllers/visitor.controller';

/**
 * Front Office & Reception routes.
 *
 * Route-level roles gate who may call the API at all; the `frontOffice` RBAC
 * module (resolved from /api/front-office) then enforces the access level, so
 * roles configured as "View" can only perform GET requests.
 */
const router = Router();
router.use(authenticate);

const frontOfficeGuard = authorize(
  'SUPER_ADMIN',
  'ADMIN',
  'ACCOUNTANT',
  'TEACHER',
  'SECURITY',
  'FRONT_OFFICE'
);

router.get('/dashboard', frontOfficeGuard, frontOfficeDashboard);

const crudRoutes: Array<{ base: string; handlers: typeof enquiries }> = [
  { base: 'enquiries', handlers: enquiries },
  { base: 'calls', handlers: calls },
  { base: 'postal', handlers: postal },
  { base: 'complaints', handlers: complaints },
  { base: 'enquiry-types', handlers: enquiryTypes },
  { base: 'visitor-purposes', handlers: visitorPurposes },
];

for (const { base, handlers } of crudRoutes) {
  router.get(`/${base}`, frontOfficeGuard, handlers.list);
  router.post(`/${base}`, frontOfficeGuard, handlers.create);
  router.get(`/${base}/:id`, frontOfficeGuard, handlers.get);
  router.put(`/${base}/:id`, frontOfficeGuard, handlers.update);
  router.delete(`/${base}/:id`, frontOfficeGuard, handlers.remove);
  if (handlers.updateStatus) {
    router.patch(`/${base}/:id/status`, frontOfficeGuard, handlers.updateStatus);
  }
}

// Visitor Book — exposed under the Front Office module (so the FRONT_OFFICE role
// gets full desk access) while reusing the Security module's "Visitor" table.
router.get('/visitors/stats', frontOfficeGuard, visitorStats);
router.get('/visitors', frontOfficeGuard, listVisitors);
router.post('/visitors', frontOfficeGuard, createVisitor);
router.get('/visitors/:id', frontOfficeGuard, getVisitorById);
router.patch('/visitors/:id/checkout', frontOfficeGuard, checkOutVisitor);
router.delete('/visitors/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteVisitor);

export default router;
