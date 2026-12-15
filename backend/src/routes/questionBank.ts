import { parseWithGemini, parseDocxWithGemini, generateAnswerKeyWithGemini, generateAcademicPaperWithGemini } from '../controllers/question-bank/import.controller';
import { bulkCreateQuestions } from '../controllers/question-bank/question.controller';
import { Router } from 'express';
import {
  getQuestions,
  getQuestionById,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  getQuestionMeta,
} from '../controllers/question-bank/question.controller';
import {
  getPapers,
  getPaperById,
  createPaper,
  updatePaper,
  deletePaper,
  getScrambledPaperSet,
} from '../controllers/question-bank/paper.controller';
import {
  getTemplates,
  getTemplateById,
  createTemplate,
  updateTemplate,
  deleteTemplate,
} from '../controllers/question-bank/template.controller';
import { importQuestionFile } from '../controllers/question-bank/import.controller';
import { authenticate, authorize } from '../middlewares/auth';
import { blockAiForDemoTenant } from '../middlewares/demoAiGuard';
import multer from 'multer';
import path from 'path';

const router = Router();

// Multer Storage Configuration (for question bank imports/uploads)
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, path.join(__dirname, '../../uploads'));
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, uniqueSuffix + path.extname(file.originalname));
    },
  })
});

// Multer config for DOCX files (stores temp in uploads/)
const docxUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, path.join(__dirname, '../../uploads'));
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = 'docx-' + Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, uniqueSuffix + '.docx');
    },
  }),
  fileFilter: (req, file, cb) => {
    const allowed = [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
    ];
    if (allowed.includes(file.mimetype) || file.originalname.endsWith('.docx') || file.originalname.endsWith('.doc')) {
      cb(null, true);
    } else {
      cb(new Error('Only .docx files are allowed'));
    }
  },
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
});

// ================= QUESTION BANK ROUTES =================
router.get('/questions', authenticate, getQuestions);
router.get('/questions/meta', authenticate, getQuestionMeta);
router.get('/questions/:id', authenticate, getQuestionById);
router.post('/questions', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), createQuestion);
router.put('/questions/:id', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), updateQuestion);
router.delete('/questions/:id', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), deleteQuestion);
router.post('/questions/import', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), upload.single('file'), importQuestionFile);

router.post('/questions/upload', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided' });
  }
  const imageUrl = `/uploads/${req.file.filename}`;
  return res.json({ imageUrl, message: 'Image uploaded successfully' });
});

// ================= QUESTION PAPER ROUTES =================
router.get('/papers', authenticate, getPapers);
router.get('/papers/:id', authenticate, getPaperById);
router.get('/papers/:id/scramble', authenticate, getScrambledPaperSet);
router.post('/papers', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), createPaper);
router.put('/papers/:id', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), updatePaper);
router.delete('/papers/:id', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), deletePaper);

// ================= BLUEPRINT TEMPLATE ROUTES =================
router.get('/templates', authenticate, getTemplates);
router.get('/templates/:id', authenticate, getTemplateById);
router.post('/templates', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), createTemplate);
router.put('/templates/:id', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), updateTemplate);
router.delete('/templates/:id', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), deleteTemplate);

// AI and Bulk Imports
router.post('/questions/import-ai', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), blockAiForDemoTenant, parseWithGemini);
router.post('/questions/generate-academic-paper', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), blockAiForDemoTenant, generateAcademicPaperWithGemini);
router.post('/questions/solve-ai', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), blockAiForDemoTenant, generateAnswerKeyWithGemini);
router.post('/questions/import-docx', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), blockAiForDemoTenant, docxUpload.single('file'), parseDocxWithGemini);
router.post('/questions/bulk', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), bulkCreateQuestions);
export default router;


