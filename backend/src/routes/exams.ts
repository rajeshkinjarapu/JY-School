import { Router } from 'express';
import multer from 'multer';
import { authenticate, authorize } from '../middlewares/auth';
import {
  getAll, getById, create, update, deleteExam, getResults, updateAdmitCardSettings,
  publishResults, toggleFreezeClass, getAllStatus, sendMarksSMS, scanOmr, syncSubjectsFromMarks,
  getExamTemplates, createExamTemplate, updateExamTemplate, deleteExamTemplate,
  updateExamCategory, getMarksTeacherOptions,
} from '../controllers/exams.controller';
import { getAnswerKey, saveAnswerKey } from '../controllers/omrAnswerKey.controller';

const upload = multer({ dest: 'uploads/temp/' });

const router = Router();

router.use(authenticate);

router.get('/templates', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), getExamTemplates);
router.post('/templates', authorize('SUPER_ADMIN', 'ADMIN'), createExamTemplate);
router.put('/templates/:templateId', authorize('SUPER_ADMIN', 'ADMIN'), updateExamTemplate);
router.delete('/templates/:templateId', authorize('SUPER_ADMIN', 'ADMIN'), deleteExamTemplate);
router.get('/teachers/options', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), getMarksTeacherOptions);
router.get('/status/all', authorize('SUPER_ADMIN', 'ADMIN'), getAllStatus);
router.get('/answer-key', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), getAnswerKey);
router.post('/answer-key', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), saveAnswerKey);
router.get('/', getAll);
router.post('/scan-omr', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), upload.single('image'), scanOmr);
router.patch('/:id/category', authorize('SUPER_ADMIN', 'ADMIN'), updateExamCategory);
router.get('/:id', getById);
router.get('/:id/results', getResults);
router.post('/', authorize('SUPER_ADMIN', 'ADMIN'), create);
router.post('/:id/sync-from-marks', authorize('SUPER_ADMIN', 'ADMIN'), syncSubjectsFromMarks);
router.post('/:id/freeze', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), toggleFreezeClass);
router.put('/:id', authorize('SUPER_ADMIN', 'ADMIN'), update);
router.post('/:id/classes/:classId/send-sms', authorize('SUPER_ADMIN', 'ADMIN'), sendMarksSMS);
router.put('/:id/publish-results', authorize('SUPER_ADMIN', 'ADMIN'), publishResults);
router.post('/:id/admit-card-settings', authorize('SUPER_ADMIN', 'ADMIN'), updateAdmitCardSettings);
router.delete('/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteExam);

export default router;
