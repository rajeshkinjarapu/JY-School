import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import {
  getSalaries, getSalaryById, createSalary, updateSalary,
  markSalaryPaid, deleteSalary, getSalarySummary,
  getSalaryAnalytics, processPayroll, bulkMarkPaid,
  getStaffSalaryProfiles, upsertStaffSalaryProfile, previewMonthlyPayroll,
} from '../controllers/salary.controller';

const router = Router();
router.use(authenticate);

router.get('/analytics', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), getSalaryAnalytics);
router.get('/profiles', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), getStaffSalaryProfiles);
router.put('/profiles/:teacherId', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), upsertStaffSalaryProfile);
router.get('/preview', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), previewMonthlyPayroll);
router.post('/process-payroll', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), processPayroll);
router.post('/bulk-pay', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), bulkMarkPaid);

router.get('/', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'TEACHER'), getSalaries);
router.get('/summary', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), getSalarySummary);
router.get('/:id', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'TEACHER'), getSalaryById);
router.post('/', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), createSalary);
router.put('/:id', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), updateSalary);
router.patch('/:id/mark-paid', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), markSalaryPaid);
router.delete('/:id', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), deleteSalary);

export default router;
