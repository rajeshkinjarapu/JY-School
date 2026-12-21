import { Router } from 'express';
import { authenticate, requirePlatformOwner } from '../middlewares/auth';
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
  getPublicTenantByHost,
  extendSchoolTrial,
  setupOrResetDemoTenant,
  getPublicSaasPlans,
  getAppLayoutCatalog,
} from '../controllers/saas.controller';

const router = Router();

// Public branding lookups (used on Login Page / Branded Subdomain before sign-in)
router.get('/tenant-info/:code', getPublicTenantByCode);
router.get('/tenant-by-host', getPublicTenantByHost);
router.get('/public-plans', getPublicSaasPlans);

router.use(authenticate, requirePlatformOwner);

router.get('/overview', getSaasOverview);
router.get('/app-layout-catalog', getAppLayoutCatalog);
router.post('/schools', createSchool);
router.put('/schools/:id', updateSchool);
router.patch('/schools/:id/status', updateSchoolStatus);
router.post('/schools/:id/extend-trial', extendSchoolTrial);
router.post('/schools/:id/reset-password', resetSchoolAdminPassword);
router.post('/demo-tenant/setup', setupOrResetDemoTenant);
router.delete('/schools/:id', deleteSchool);
router.put('/plans/:id', updatePlan);
router.post('/invoices', createInvoice);

export default router;
