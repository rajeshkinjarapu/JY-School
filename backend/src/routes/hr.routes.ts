import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import { Role } from '../types/enums';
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
  getStatutoryConfig,
  updateStatutoryConfig,
  getBiometricLogs,
  saveBiometricLogs,
  deleteBiometricLog,
  getPfEsiReport,
  getResignations,
  createResignation,
  updateResignationStatus,
  deleteResignation,
} from '../controllers/hr.controller';

const router = Router();
router.use(authenticate);

const HR_ROLES: Role[] = [Role.SUPER_ADMIN, Role.ADMIN];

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

router.get('/statutory-config', authorize(...HR_ROLES), getStatutoryConfig);
router.put('/statutory-config', authorize(...HR_ROLES), updateStatutoryConfig);

router.get('/biometric-logs', authorize(...HR_ROLES), getBiometricLogs);
router.post('/biometric-logs', authorize(...HR_ROLES), saveBiometricLogs);
router.delete('/biometric-logs/:id', authorize(...HR_ROLES), deleteBiometricLog);

router.get('/pf-esi-report', authorize(...HR_ROLES), getPfEsiReport);

router.get('/resignations', authorize(...HR_ROLES), getResignations);
router.post('/resignations', authorize(...HR_ROLES), createResignation);
router.patch('/resignations/:id', authorize(...HR_ROLES), updateResignationStatus);
router.delete('/resignations/:id', authorize(...HR_ROLES), deleteResignation);

export default router;
