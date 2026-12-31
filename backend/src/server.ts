import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import { createServer } from 'http';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

import { prisma } from './utils/prisma';
import { initSocket } from './socket';
import { errorHandler } from './middlewares/errorHandler';
import { rateLimiter } from './middlewares/rateLimiter';
import { tenantContextMiddleware } from './middlewares/tenantContext';
import { SCHOOL_SHORT_NAME } from './config/branding';
// Removed auditNotificationMiddleware import

// Routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import studentRoutes from './routes/students';
import { getTodayBirthdayPosters } from './controllers/students.controller';
import teacherRoutes from './routes/teachers';
import classRoutes from './routes/classes';
import subjectRoutes from './routes/subjects';
import attendanceRoutes from './routes/attendance';
import examRoutes from './routes/exams';
import questionPaperRoutes from './routes/questionPapers';
import slipTestRoutes from './routes/slipTests';
import markRoutes from './routes/marks';
import timetableRoutes from './routes/timetable';
import feeRoutes from './routes/fees';
import announcementRoutes from './routes/announcements';
import messageRoutes from './routes/messages';
import dashboardRoutes from './routes/dashboard';
import reportRoutes from './routes/reports';
import settingsRoutes from './routes/settings';
import uploadRoutes from './routes/uploads';
import eventRoutes from './routes/events';
import examsExtendedRoutes from './routes/examsExtended';
import latexRoutes from './routes/latex';
import gatePassRoutes from './routes/gatePass';
import saasRoutes from './routes/saas.routes';
import notificationRoutes from './routes/notification.routes';
import homeworkRoutes from './routes/homework';
import teacherAttendanceRoutes from './routes/teacherAttendance';
import salaryRoutes from './routes/salary';
import leaveRoutes from './routes/leave';
import hrRoutes from './routes/hr.routes';
import questionBankRoutes from './routes/questionBank';
import generatedPapersRoutes from './routes/generatedPapers';
import transportRoutes from './routes/transport.routes';
import hostelRoutes from './routes/hostel.routes';
import inventoryRoutes from './routes/inventory.routes';
import answerKeysRoutes from './routes/answerKeys.routes';
import onlineExamsRoutes from './routes/onlineExams.routes';
import competitiveExamsRoutes from './routes/competitiveExams.routes';
import masterQuestionsRoutes from './routes/masterQuestions.routes';
import admissionsRoutes from './routes/admissions.routes';
import websiteRoutes from './routes/website.routes';
import addressCollectionRoutes from './routes/addressCollection.routes';
import promotionRoutes from './routes/promotion';
import chairmanRoutes from './routes/chairman.routes';
import talentTestRoutes from './routes/talentTest.routes';
import studentFeedbackRoutes from './routes/studentFeedback';
import appPermissionsRoutes from './routes/appPermissions.routes';
import visitorRoutes from './routes/visitors';
import incidentRoutes from './routes/incidents';
import academicQuestionBankRoutes from './routes/academicQuestionBank';
import frontOfficeRoutes from './routes/frontOffice.routes';
import examHallRoutes from './routes/examHall.routes';
import systemAdminRoutes from './routes/systemAdmin.routes';
import certificatesRoutes from './routes/certificates.routes';

const app = express();
app.set('trust proxy', 1);
const httpServer = createServer(app);

// Init Socket.io (Only if not on Vercel)
if (!process.env.VERCEL) {
  initSocket(httpServer);
}

// Enable CORS for all origins including Vercel and Railway
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'ngrok-skip-browser-warning', 'X-Tenant-Code', 'X-Tenant-Host'],
}));
app.options('*', cors() as any);

// Core Middleware
app.use(helmet({ 
  crossOriginResourcePolicy: false,
  contentSecurityPolicy: false
}));

// Enable gzip compression for all responses
app.use(compression({
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
  level: 6 // Compression level (0-9, default 6 is good balance)
}));

app.use(morgan('dev'));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
// Rate limiting applied only to /api below
// app.use(auditNotificationMiddleware as any); // Disabled to prevent duplicate generic notifications

// Static files (uploads)
app.use('/uploads', express.static(path.join(__dirname, '../uploads'), { maxAge: '7d' }));
const appIconsDir = path.join(__dirname, '../public/app-icons');
if (!fs.existsSync(appIconsDir)) {
  fs.mkdirSync(appIconsDir, { recursive: true });
}
// Auto-generate missing 3D app icons on boot if needed
if (!fs.existsSync(path.join(appIconsDir, 'teachers.png'))) {
  try {
    const iconGenScript = path.join(__dirname, '../scripts/generate_app_icons.js');
    if (fs.existsSync(iconGenScript)) {
      require(iconGenScript);
    }
  } catch (iconErr) {
    console.warn('[Server] App icons auto-generation check:', iconErr);
  }
}
app.use('/app-icons', express.static(appIconsDir, { maxAge: '7d', immutable: true }));
app.use(express.static(path.join(__dirname, '../public')));

// Rate limiter applied ONLY to API endpoints (not static files)
app.use('/api', rateLimiter);
app.use('/api', tenantContextMiddleware);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/question-papers', questionPaperRoutes);
app.use('/api/slip-tests', slipTestRoutes);
app.use('/api/marks', markRoutes);
app.use('/api/timetable', timetableRoutes);
app.use('/api/fees', feeRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/exams-extended', examsExtendedRoutes);
app.use('/api/notifications', notificationRoutes);

app.use('/api/latex', latexRoutes);
app.use('/api/gate-pass', gatePassRoutes);
app.use('/api/homework', homeworkRoutes);
app.use('/api/teacher-attendance', teacherAttendanceRoutes);
app.use('/api/salary', salaryRoutes);
app.use('/api/leave', leaveRoutes);
app.use('/api/hr', hrRoutes);
app.use('/api', questionBankRoutes);
app.use('/api/generated-papers', generatedPapersRoutes);
app.use('/api/transport', transportRoutes);
app.use('/api/hostel', hostelRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/answer-keys', answerKeysRoutes);
app.use('/api/online-exams', onlineExamsRoutes);
app.use('/api/competitive-exams', competitiveExamsRoutes);
app.use('/api/master-questions', masterQuestionsRoutes);
app.use('/api/admissions', admissionsRoutes);
app.use('/api/website', websiteRoutes);
app.use('/api/address-collection', addressCollectionRoutes);
app.use('/api/promotion', promotionRoutes);
app.use('/api/chairman', chairmanRoutes);
app.use('/api/talent-test', talentTestRoutes);
app.use('/api/student-feedback', studentFeedbackRoutes);
app.use('/api/app-permissions', appPermissionsRoutes);
app.use('/api/visitors', visitorRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/academic-question-bank', academicQuestionBankRoutes);
app.use('/api/front-office', frontOfficeRoutes);
app.use('/api/exam-halls', examHallRoutes);
app.use('/api/system-admin', systemAdminRoutes);
app.use('/api/certificates', certificatesRoutes);
app.use('/api/saas', saasRoutes);
app.get('/api/birthdays/today-poster', getTodayBirthdayPosters);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler for API routes
app.use('*', (_req, res) => {
  res.status(404).json({ success: false, message: `${SCHOOL_SHORT_NAME} API Server: Route not found. Please use the Vercel frontend app.` });
});

// Global error handler
app.use(errorHandler);

import { autoCleanDuplicateSubjectsAndMarks } from './utils/cleanupDuplicateSubjects';
import { ensureChairmanUser } from './utils/ensureChairmanUser';
import { ensureMasterQuestionSchema } from './controllers/masterQuestions.controller';
import { ensureTalentTestTables } from './controllers/talentTest.controller';
import { ensureAcademicQuestionBankTables } from './utils/ensureAcademicQuestionBankTables';
import { ensureHostelTables } from './utils/ensureHostelTables';
import { ensureInventoryTables } from './utils/ensureInventoryTables';
import { ensureHRTables } from './utils/ensureHRTables';
import { ensureSaasTables } from './utils/ensureSaasTables';
import { ensureTimetableTemplateTables } from './utils/ensureTimetableTemplateTables';
import { ensureFrontOfficeTables } from './utils/ensureFrontOfficeTables';
import { ensureExamHallTables } from './utils/ensureExamHallTables';
import { ensureSystemSettingsTables } from './utils/ensureSystemSettingsTables';
import { ensureCertificateTables } from './utils/ensureCertificateTables';
import { publishDueScheduledAnnouncements } from './controllers/announcements.controller';
import { syncExistingNonPrimaryTenants } from './utils/tenantDbProvisioner';

const PORT = parseInt(process.env.PORT || '5000', 10);
if (!process.env.VERCEL) {
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 ${SCHOOL_SHORT_NAME} SMS Backend running on http://0.0.0.0:${PORT}`);
    console.log(`📱 Environment: ${process.env.NODE_ENV}`);
    // Auto-sync Student columns (childId, apaarId) if missing in DB.
    // PostgreSQL cannot run multiple commands inside a single prepared
    // statement, so every DDL is executed separately.
    (async () => {
      const studentColumnDdl = [
        `ALTER TABLE "Student" ADD COLUMN IF NOT EXISTS "childId" TEXT`,
        `ALTER TABLE "Student" ADD COLUMN IF NOT EXISTS "apaarId" TEXT`,
        `CREATE INDEX IF NOT EXISTS "Student_childId_idx" ON "Student"("childId")`,
        `CREATE INDEX IF NOT EXISTS "Student_apaarId_idx" ON "Student"("apaarId")`,
      ];
      for (const statement of studentColumnDdl) {
        await prisma.$executeRawUnsafe(statement).catch(err => console.log('Auto-sync student columns notice:', err?.message));
      }
    })();

    // Auto-sync Teacher columns (designation) if missing in DB.
    (async () => {
      const teacherColumnDdl = [
        `ALTER TABLE "Teacher" ADD COLUMN IF NOT EXISTS "designation" TEXT`,
        `ALTER TABLE "Teacher" ADD COLUMN IF NOT EXISTS "gender" TEXT`,
        `ALTER TABLE "Teacher" ADD COLUMN IF NOT EXISTS "dob" TIMESTAMP(3)`,
        `ALTER TABLE "Teacher" ADD COLUMN IF NOT EXISTS "aadhaarNo" TEXT`,
        `ALTER TABLE "Teacher" ADD COLUMN IF NOT EXISTS "address" TEXT`,
      ];
      for (const statement of teacherColumnDdl) {
        await prisma.$executeRawUnsafe(statement).catch(err => console.log('Auto-sync teacher columns notice:', err?.message));
      }
    })();

    // Ensure MasterQuestion & CompetitiveExamQuestion schema columns exist in DB
    ensureMasterQuestionSchema().catch(err => console.log('Auto-sync MasterQuestion notice:', err?.message));
    ensureTalentTestTables().catch(err => console.log('Auto-sync TalentTest notice:', err?.message));
    ensureAcademicQuestionBankTables().catch(err => console.log('Auto-sync Academic Question Bank notice:', err?.message));
    ensureHostelTables().catch(err => console.log('Auto-sync Hostel notice:', err?.message));
    ensureInventoryTables().catch(err => console.log('Auto-sync Inventory notice:', err?.message));
    ensureHRTables().catch(err => console.log('Auto-sync HR notice:', err?.message));
    ensureTimetableTemplateTables().catch(err => console.log('Auto-sync TimetableTemplate notice:', err?.message));
    ensureFrontOfficeTables().catch(err => console.log('Auto-sync Front Office notice:', err?.message));
    ensureExamHallTables().catch(err => console.log('Auto-sync Exam Hall notice:', err?.message));
    ensureSystemSettingsTables().catch(err => console.log('Auto-sync System Settings notice:', err?.message));
    ensureCertificateTables().catch(err => console.log('Auto-sync Certificate Tables notice:', err?.message));
ensureSaasTables()
      .then(() => syncExistingNonPrimaryTenants())
      .catch(err => console.log('Auto-sync SaaS notice:', err?.message));

    // Ensure dedicated Group Chairman user account exists
    ensureChairmanUser().catch(err => {
      console.warn('Failed ensureChairmanUser on boot:', err);
    });

    // Run subject and mark deduplication in background on boot
    if (process.env.RUN_CLEANUP_ON_BOOT === 'true') autoCleanDuplicateSubjectsAndMarks().catch(err => {
      console.error('Failed autoCleanDuplicateSubjectsAndMarks:', err);
    });

    // Auto-publish scheduled announcements every 30 seconds (exact UTC/IST safe!)
    publishDueScheduledAnnouncements().catch(() => {});
    setInterval(() => {
      publishDueScheduledAnnouncements().catch(() => {});
    }, 30_000);
  });
}

export default app;
