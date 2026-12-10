import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import { upload } from '../utils/upload';
import {
  getAll, getById, create, update, deleteStudent,
  bulkImport, exportCsv, getMyProfile, bulkUploadPhotos, getTemplate, changeClass, changeName,
  bulkAssignClass,
  getStudentsCredentialsForExport, getBirthdays, uploadBirthdayPoster, deleteBirthdayPoster, getTodayBirthdayPosters
} from '../controllers/students.controller';

const router = Router();

router.use(authenticate);

router.get('/birthday-posters/today', getTodayBirthdayPosters);
router.get('/', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER', 'ACCOUNTANT', 'SECURITY' as any), getAll);
router.get('/birthdays', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), getBirthdays);
router.get('/my-profile', authorize('STUDENT'), getMyProfile);
router.get('/export', authorize('SUPER_ADMIN', 'ADMIN'), exportCsv);
router.get('/export-credentials', authorize('SUPER_ADMIN', 'ADMIN'), getStudentsCredentialsForExport);
router.get('/template', authorize('SUPER_ADMIN', 'ADMIN'), getTemplate);
router.get('/:id', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), getById);
router.post('/:id/birthday-poster', authorize('SUPER_ADMIN', 'ADMIN'), upload.single('poster'), uploadBirthdayPoster);
router.delete('/:id/birthday-poster', authorize('SUPER_ADMIN', 'ADMIN'), deleteBirthdayPoster);
router.post('/', authorize('SUPER_ADMIN', 'ADMIN'), create);
router.post('/bulk-import', authorize('SUPER_ADMIN', 'ADMIN'), upload.single('file'), bulkImport);
router.post('/bulk-photos', authorize('SUPER_ADMIN', 'ADMIN'), upload.single('file'), bulkUploadPhotos);
router.patch('/bulk-assign-class', authorize('SUPER_ADMIN', 'ADMIN'), bulkAssignClass);
router.put('/:id', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), update);
router.patch('/:id/class', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), changeClass);
router.patch('/:id/name', authorize('SUPER_ADMIN', 'ADMIN'), changeName);
router.delete('/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteStudent);

export default router;
