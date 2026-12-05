import { Router } from 'express';
import {
  createStudentFeedback,
  getMyStudentFeedbacks,
  getAdminStudentFeedbacks,
  reviewStudentFeedback,
  deleteStudentFeedback,
} from '../controllers/studentFeedback.controller';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();

router.use(authenticate);

// Teacher & Admin submission + own submitted list
router.post('/', createStudentFeedback);
router.get('/my', getMyStudentFeedbacks);

// Admin Review Portal
router.get('/admin', authorize('SUPER_ADMIN', 'ADMIN'), getAdminStudentFeedbacks);
router.put('/:id/review', authorize('SUPER_ADMIN', 'ADMIN'), reviewStudentFeedback);

// Delete (Admin any, Teacher only own PENDING)
router.delete('/:id', deleteStudentFeedback);

export default router;
