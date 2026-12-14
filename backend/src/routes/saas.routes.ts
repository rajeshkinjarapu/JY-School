import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import { Role } from '../types/enums';
import {
  getSaasOverview,
  createSchool,
  updateSchool,
  updateSchoolStatus,
  deleteSchool,
  updatePlan,
  createInvoice,
  resetSchoolAdminPassword,
  getPublicTenantByCode,
  extendSchoolTrial,
} from '../controllers/saas.controller';

const router = Router();
const SAAS_OWNER_ROLES: Role[] = [Role.SUPER_ADMIN, Role.GROUP_CHAIRMAN];

// Public branding lookup by School Code (used on Login Page before sign-in)
router.get('/tenant-info/:code', getPublicTenantByCode);

router.use(authenticate, authorize(...SAAS_OWNER_ROLES));

router.get('/overview', getSaasOverview);
router.post('/schools', createSchool);
router.put('/schools/:id', updateSchool);
router.patch('/schools/:id/status', updateSchoolStatus);
router.post('/schools/:id/extend-trial', extendSchoolTrial);
router.post('/schools/:id/reset-password', resetSchoolAdminPassword);
router.delete('/schools/:id', deleteSchool);
router.put('/plans/:id', updatePlan);
router.post('/invoices', createInvoice);

export default router;
