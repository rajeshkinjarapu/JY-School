import { Router } from 'express';
import {
  getSettings,
  updateSettings,
  getAcademicYears,
  getDashboardModules,
  updateDashboardModules,
  resetDashboardModules,
  getAppModules,
  updateAppModules,
  resetAppModules,
  getExamHubCards,
  updateExamHubCards,
  resetExamHubCards,
  getGlobalVisuals,
  updateGlobalVisuals,
  resetGlobalVisuals,
} from '../controllers/settings.controller';
import { authenticate, authorize } from '../middlewares/auth';
import { upload } from '../utils/upload';
import { Role } from '../types/enums';

const router = Router();

router.use(authenticate);

router.get('/', getSettings);
router.get('/school', getSettings);
router.get('/school-profile', getSettings);
router.put('/', authorize(Role.SUPER_ADMIN, Role.ADMIN), upload.single('qrCode'), updateSettings);
router.post('/', authorize(Role.SUPER_ADMIN, Role.ADMIN), upload.single('qrCode'), updateSettings);
router.get('/academic-years', getAcademicYears);
router.get('/dashboard-modules', getDashboardModules);
router.put('/dashboard-modules', authorize(Role.SUPER_ADMIN, Role.ADMIN), updateDashboardModules);
router.delete('/dashboard-modules', authorize(Role.SUPER_ADMIN, Role.ADMIN), resetDashboardModules);
router.get('/app-modules', getAppModules);
router.put('/app-modules', authorize(Role.SUPER_ADMIN, Role.ADMIN), updateAppModules);
router.delete('/app-modules', authorize(Role.SUPER_ADMIN, Role.ADMIN), resetAppModules);
router.get('/exam-cards', getExamHubCards);
router.put('/exam-cards', authorize(Role.SUPER_ADMIN, Role.ADMIN), updateExamHubCards);
router.delete('/exam-cards', authorize(Role.SUPER_ADMIN, Role.ADMIN), resetExamHubCards);
router.get('/visuals', getGlobalVisuals);
router.put('/visuals/:scope', authorize(Role.SUPER_ADMIN, Role.ADMIN), updateGlobalVisuals);
router.delete('/visuals/:scope', authorize(Role.SUPER_ADMIN, Role.ADMIN), resetGlobalVisuals);

export default router;
