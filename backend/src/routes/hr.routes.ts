import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import {
  getHROverview,
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDesignations,
  createDesignation,
  deleteDesignation,
  getUnifiedStaff,
  createNonTeachingStaff,
  updateNonTeachingStaff,
  deleteNonTeachingStaff,
  getStaffDocuments,
  createStaffDocument,
  verifyStaffDocument,
  deleteStaffDocument,
  getHRReports,
} from '../controllers/hr.controller';

const router = Router();
router.use(authenticate);

const HR_ROLES = ['SUPER_ADMIN', 'ADMIN'];

router.get('/overview', authorize(...HR_ROLES), getHROverview);

router.get('/departments', authorize(...HR_ROLES), getDepartments);
router.post('/departments', authorize(...HR_ROLES), createDepartment);
router.put('/departments/:id', authorize(...HR_ROLES), updateDepartment);
router.delete('/departments/:id', authorize(...HR_ROLES), deleteDepartment);

router.get('/designations', authorize(...HR_ROLES), getDesignations);
router.post('/designations', authorize(...HR_ROLES), createDesignation);
router.delete('/designations/:id', authorize(...HR_ROLES), deleteDesignation);

router.get('/staff', authorize(...HR_ROLES), getUnifiedStaff);
router.post('/staff', authorize(...HR_ROLES), createNonTeachingStaff);
router.put('/staff/:id', authorize(...HR_ROLES), updateNonTeachingStaff);
router.delete('/staff/:id', authorize(...HR_ROLES), deleteNonTeachingStaff);

router.get('/documents', authorize(...HR_ROLES), getStaffDocuments);
router.post('/documents', authorize(...HR_ROLES), createStaffDocument);
router.patch('/documents/:id/verify', authorize(...HR_ROLES), verifyStaffDocument);
router.delete('/documents/:id', authorize(...HR_ROLES), deleteStaffDocument);

router.get('/reports', authorize(...HR_ROLES), getHRReports);

export default router;
