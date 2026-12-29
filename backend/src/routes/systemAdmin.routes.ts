import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import { Role } from '../types/enums';
import {
  listAcademicSessions,
  createAcademicSession,
  updateAcademicSession,
  activateAcademicSession,
  deleteAcademicSession,
  getIntegrationConfig,
  updateIntegrationConfig,
  getIntegrationLogs,
  sendTestSms,
  sendTestWhatsApp,
  verifyPaymentGatewayKeys,
  listBackups,
  createBackupNow,
  downloadBackupFile,
  deleteBackupFile,
  restoreBackupFile,
  updateBackupSchedule,
  getDatabaseStatus,
  clearTenantCache,
  analyzeDatabase,
  getDataSummary,
  exportFullJson,
  exportEntityCsv,
  downloadImportTemplate,
} from '../controllers/systemAdmin.controller';

const router = Router();
router.use(authenticate);

// 1. Academic Session Setup
router.get('/sessions', authorize(Role.SUPER_ADMIN, Role.ADMIN), listAcademicSessions);
router.post('/sessions', authorize(Role.SUPER_ADMIN, Role.ADMIN), createAcademicSession);
router.put('/sessions/:id', authorize(Role.SUPER_ADMIN, Role.ADMIN), updateAcademicSession);
router.post('/sessions/:id/activate', authorize(Role.SUPER_ADMIN, Role.ADMIN), activateAcademicSession);
router.delete('/sessions/:id', authorize(Role.SUPER_ADMIN, Role.ADMIN), deleteAcademicSession);

// 2. Integrations (SMS / WhatsApp / Payment Gateway)
router.get('/integrations/:category', authorize(Role.SUPER_ADMIN, Role.ADMIN), getIntegrationConfig);
router.put('/integrations/:category', authorize(Role.SUPER_ADMIN, Role.ADMIN), updateIntegrationConfig);
router.get('/integrations/:category/logs', authorize(Role.SUPER_ADMIN, Role.ADMIN), getIntegrationLogs);
router.post('/integrations/sms/test', authorize(Role.SUPER_ADMIN, Role.ADMIN), sendTestSms);
router.post('/integrations/whatsapp/test', authorize(Role.SUPER_ADMIN, Role.ADMIN), sendTestWhatsApp);
router.post('/integrations/payment/verify-keys', authorize(Role.SUPER_ADMIN, Role.ADMIN), verifyPaymentGatewayKeys);

// 3. Backup & Restore (SUPER_ADMIN ONLY)
router.get('/backups', authorize(Role.SUPER_ADMIN), listBackups);
router.post('/backups', authorize(Role.SUPER_ADMIN), createBackupNow);
router.get('/backups/download/:fileName', authorize(Role.SUPER_ADMIN), downloadBackupFile);
router.delete('/backups/:fileName', authorize(Role.SUPER_ADMIN), deleteBackupFile);
router.post('/backups/restore/:fileName', authorize(Role.SUPER_ADMIN), restoreBackupFile);
router.put('/backups/schedule', authorize(Role.SUPER_ADMIN), updateBackupSchedule);

// 4. Database Management (SUPER_ADMIN ONLY)
router.get('/database/status', authorize(Role.SUPER_ADMIN), getDatabaseStatus);
router.post('/database/clear-cache', authorize(Role.SUPER_ADMIN), clearTenantCache);
router.post('/database/analyze', authorize(Role.SUPER_ADMIN), analyzeDatabase);

// 5. Data Export / Import Center
router.get('/data/summary', authorize(Role.SUPER_ADMIN, Role.ADMIN), getDataSummary);
router.get('/data/export-json', authorize(Role.SUPER_ADMIN, Role.ADMIN), exportFullJson);
router.get('/data/export-csv/:entity', authorize(Role.SUPER_ADMIN, Role.ADMIN), exportEntityCsv);
router.get('/data/template/:entity', authorize(Role.SUPER_ADMIN, Role.ADMIN), downloadImportTemplate);

export default router;
