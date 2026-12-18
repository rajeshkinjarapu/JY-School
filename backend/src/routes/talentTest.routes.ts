import { Router } from 'express';
import {
  getPublicEventsList,
  getPublicTalentTestInfo,
  getPublicReferenceTeachers,
  registerPublicTalentTest,
  lookupPublicHallTicket,
  getAdminEvents,
  getAdminEventDetail,
  createAdminEvent,
  updateAdminEvent,
  deleteAdminEvent,
  getAdminRegistrations,
  getRegistrationImage,
  getEligibleSchoolStudents,
  createAdminRegistration,
  enrollSchoolStudents,
  updateAdminRegistration,
  verifyAdminRegistration,
  saveBulkMarksAndRanks,
  deleteAdminRegistration,
  updateTalentTestConfig,
  publishLinkToWebsite,
} from '../controllers/talentTest.controller';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();

// Public Website Routes (Zero Auth Required — Multi-Event & Legacy Compatible)
router.get('/public/events', getPublicEventsList);
router.get('/public/teachers', getPublicReferenceTeachers);
router.get('/public/event/:slug', getPublicTalentTestInfo);
router.get('/public/info', getPublicTalentTestInfo);
router.post('/public/register/:slug', registerPublicTalentTest);
router.post('/public/register', registerPublicTalentTest);
router.get('/public/hall-ticket', lookupPublicHallTicket);
router.get('/public/registration-image/:id', getRegistrationImage);

// Admin Protected Routes
router.use(authenticate);

// Multi-Event Management (Create, Edit, Clone, Delete, Publish)
router.get('/events', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), getAdminEvents);
router.post('/events', authorize('SUPER_ADMIN', 'ADMIN'), createAdminEvent);
router.get('/events/:eventId', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), getAdminEventDetail);
router.put('/events/:eventId', authorize('SUPER_ADMIN', 'ADMIN'), updateAdminEvent);
router.delete('/events/:eventId', authorize('SUPER_ADMIN', 'ADMIN'), deleteAdminEvent);
router.post('/events/:eventId/publish-website-link', authorize('SUPER_ADMIN', 'ADMIN'), publishLinkToWebsite);

// Per-Event Registrations & Bulk Operations
router.get('/events/:eventId/registrations', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), getAdminRegistrations);
router.get('/events/:eventId/eligible-school-students', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), getEligibleSchoolStudents);
router.post('/events/:eventId/registrations', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), createAdminRegistration);
router.post('/events/:eventId/enroll-school-students', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), enrollSchoolStudents);
router.post('/events/:eventId/bulk-marks', authorize('SUPER_ADMIN', 'ADMIN'), saveBulkMarksAndRanks);

// Legacy & Flat Registration Routes (Scoped cleanly by eventId/slug query or body)
router.get('/registrations', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), getAdminRegistrations);
router.post('/registrations', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), createAdminRegistration);
router.post('/registrations/bulk-marks', authorize('SUPER_ADMIN', 'ADMIN'), saveBulkMarksAndRanks);
router.put('/registrations/:id', authorize('SUPER_ADMIN', 'ADMIN'), updateAdminRegistration);
router.patch('/registrations/:id/verify', authorize('SUPER_ADMIN', 'ADMIN'), verifyAdminRegistration);
router.delete('/registrations/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteAdminRegistration);
router.put('/config', authorize('SUPER_ADMIN', 'ADMIN'), updateTalentTestConfig);
router.post('/publish-website-link', authorize('SUPER_ADMIN', 'ADMIN'), publishLinkToWebsite);

export default router;
