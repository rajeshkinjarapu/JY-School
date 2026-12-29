import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import { Role } from '../types/enums';
import {
  getStudentDossier,
  issueCertificate,
  listIssuedCertificates,
  reissueDuplicateCertificate,
  revokeCertificate,
  verifyCertificatePublic,
  listCertificateTemplates,
  saveCertificateTemplate,
  deleteCertificateTemplate,
} from '../controllers/certificates.controller';

const router = Router();

// Public QR verification endpoint (no auth required)
router.get('/verify/:token', verifyCertificatePublic);

// Protected certificate management routes
router.use(authenticate);

router.get('/', authorize(Role.SUPER_ADMIN, Role.ADMIN), listIssuedCertificates);
router.get('/student-dossier/:studentId', authorize(Role.SUPER_ADMIN, Role.ADMIN), getStudentDossier);
router.post('/issue', authorize(Role.SUPER_ADMIN, Role.ADMIN), issueCertificate);
router.post('/:id/reissue-duplicate', authorize(Role.SUPER_ADMIN, Role.ADMIN), reissueDuplicateCertificate);
router.post('/:id/revoke', authorize(Role.SUPER_ADMIN, Role.ADMIN), revokeCertificate);

router.get('/templates', authorize(Role.SUPER_ADMIN, Role.ADMIN), listCertificateTemplates);
router.post('/templates', authorize(Role.SUPER_ADMIN, Role.ADMIN), saveCertificateTemplate);
router.put('/templates/:id', authorize(Role.SUPER_ADMIN, Role.ADMIN), saveCertificateTemplate);
router.delete('/templates/:id', authorize(Role.SUPER_ADMIN, Role.ADMIN), deleteCertificateTemplate);

export default router;
