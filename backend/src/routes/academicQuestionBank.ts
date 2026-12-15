import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import {
  getQuestions,
  getQuestionById,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  getQuestionMeta,
  getQuestionStats,
  getModuleStats,
  getDashboardData,
  reviewQuestion,
  bulkCreateQuestions,
  generateQuestionsAI,
} from '../controllers/academic-question-bank/academicQuestion.controller';
import {
  getPapers,
  getPaperById,
  createPaper,
  updatePaper,
  deletePaper,
  publishPaper,
  getScrambledPaperSet,
  getPaperStats,
} from '../controllers/academic-question-bank/academicPaper.controller';
import {
  getTemplates,
  getTemplateById,
  createTemplate,
  updateTemplate,
  cloneTemplate,
  deleteTemplate,
} from '../controllers/academic-question-bank/academicTemplate.controller';

const router = Router();

// All routes require authentication
router.use(authenticate);

// ============================
// Questions
// ============================
router.get('/questions', getQuestions);
router.get('/questions/meta', getQuestionMeta);
router.get('/questions/stats', getQuestionStats);
router.get('/stats/module', getModuleStats);
router.get('/stats/dashboard', getDashboardData);
router.get('/questions/:id', getQuestionById);
router.post('/questions', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), createQuestion);
router.post('/questions/bulk', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), bulkCreateQuestions);
router.post('/questions/generate', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), generateQuestionsAI);
router.put('/questions/:id/review', authorize('SUPER_ADMIN', 'ADMIN'), reviewQuestion);
router.put('/questions/:id', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), updateQuestion);
router.delete('/questions/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteQuestion);

// ============================
// Papers
// ============================
router.get('/papers', getPapers);
router.get('/papers/stats', getPaperStats);
router.get('/papers/:id', getPaperById);
router.get('/papers/:id/scramble', getScrambledPaperSet);
router.post('/papers', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), createPaper);
router.put('/papers/:id', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), updatePaper);
router.put('/papers/:id/publish', authorize('SUPER_ADMIN', 'ADMIN'), publishPaper);
router.delete('/papers/:id', authorize('SUPER_ADMIN', 'ADMIN'), deletePaper);

// ============================
// Blueprint Templates
// ============================
router.get('/templates', getTemplates);
router.get('/templates/:id', getTemplateById);
router.post('/templates', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), createTemplate);
router.post('/templates/:id/clone', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), cloneTemplate);
router.put('/templates/:id', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), updateTemplate);
router.delete('/templates/:id', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), deleteTemplate);

export default router;
