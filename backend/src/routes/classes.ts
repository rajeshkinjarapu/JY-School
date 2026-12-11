import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import { getAll, getById, create, update, deleteClass, getStudents, getSubjects, bulkImport } from '../controllers/classes.controller';
import { upload } from '../utils/upload';
import { cacheMiddleware } from '../middlewares/cacheMiddleware';

const router = Router();

router.use(authenticate);

// Cache GET requests for 5 minutes
router.get('/', cacheMiddleware(5 * 60 * 1000), getAll);
router.get('/:id', cacheMiddleware(5 * 60 * 1000), getById);
router.get('/:id/students', cacheMiddleware(3 * 60 * 1000), getStudents);
router.get('/:id/subjects', cacheMiddleware(5 * 60 * 1000), getSubjects);
router.post('/bulk-import', authorize('SUPER_ADMIN', 'ADMIN'), upload.single('file'), bulkImport);
router.post('/', authorize('SUPER_ADMIN', 'ADMIN'), create);
router.put('/:id', authorize('SUPER_ADMIN', 'ADMIN'), update);
router.delete('/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteClass);

export default router;
