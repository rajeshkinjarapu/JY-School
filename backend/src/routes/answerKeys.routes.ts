import { Router } from 'express';
import { saveAnswerKey, getAnswerKey } from '../controllers/answerKeys.controller';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();

router.use(authenticate);
router.post('/', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), saveAnswerKey);
router.get('/:paperId', getAnswerKey);

export default router;
