import { Router } from 'express';
import {
  getPublicTalentTestInfo,
  registerPublicTalentTest,
  lookupPublicHallTicket,
  getAdminRegistrations,
  createAdminRegistration,
  updateAdminRegistration,
  saveBulkMarksAndRanks,
  deleteAdminRegistration,
  updateTalentTestConfig,
  publishLinkToWebsite,
} from '../controllers/talentTest.controller';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();

// Public Website Routes (Zero Auth Required)
router.get('/public/info', getPublicTalentTestInfo);
router.post('/public/register', registerPublicTalentTest);
router.get('/public/hall-ticket', lookupPublicHallTicket);

// Admin Protected Routes
router.use(authenticate);
router.get('/registrations', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), getAdminRegistrations);
router.post('/registrations', authorize('SUPER_ADMIN', 'ADMIN'), createAdminRegistration);
router.post('/registrations/bulk-marks', authorize('SUPER_ADMIN', 'ADMIN'), saveBulkMarksAndRanks);
router.put('/registrations/:id', authorize('SUPER_ADMIN', 'ADMIN'), updateAdminRegistration);
router.delete('/registrations/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteAdminRegistration);
router.put('/config', authorize('SUPER_ADMIN', 'ADMIN'), updateTalentTestConfig);
router.post('/publish-website-link', authorize('SUPER_ADMIN', 'ADMIN'), publishLinkToWebsite);

export default router;
