import React, { Suspense } from 'react';
import { lazyWithRetry as lazy } from '../utils/lazyWithRetry';
import { createBrowserRouter, Navigate, useLocation } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import DashboardLayout from '../components/Layout/DashboardLayout';
import { LoadingSpinner } from '../components/UI/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';

const pageLoader = (
  <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
    <LoadingSpinner size="lg" />
  </div>
);

const withSuspense = (element: React.ReactElement) => (
  <Suspense fallback={pageLoader}>{element}</Suspense>
);

import { routeImports } from './routeImports';
export { routeImports };
/* _unusedRouteImports removed //
const _ignore: any = null;
/*
  '/dashboard': () => import('../pages/dashboard/DashboardPage'),
  '/students': () => import('../pages/students/StudentListPage'),
  '/teachers': () => import('../pages/teachers/TeacherListPage'),
  '/classes': () => import('../pages/classes/ClassManagementPage'),
  '/subjects': () => import('../pages/subjects/SubjectPage'),
  '/attendance': () => import('../pages/attendance/AttendanceDashboard'),
  '/exams': () => import('../pages/exams/ExamListPage'),
  '/exams/create': () => import('../pages/exams/CreateExamPage'),
  '/timetable': () => import('../pages/timetable/TimetablePage'),
  '/leave/gate-pass': () => import('../pages/gate-pass/GatePassPage'),
  '/leave/type': () => import('../pages/leave/LeaveTypePage'),
  '/finance': () => import('../pages/fees/FinancePage'),
  '/fee-payment': () => import('../pages/fees/FeePaymentsPage'),
  '/collect-payment': () => import('../pages/fees/CollectPaymentPage'),
  '/announcements': () => import('../pages/announcements/AnnouncementsPage'),
  '/messages': () => import('../pages/messages/MessagesPage'),
  '/reports': () => import('../pages/reports/ReportsPage'),
  '/hr/salary': () => import('../pages/hr/SalaryPage'),
  '/teacher-attendance': () => import('../pages/teacher-attendance/TeacherAttendancePage'),
  '/homework': () => import('../pages/homework/HomeworkPage'),
  '/office-tools': () => import('../pages/office-tools/OfficeToolsDashboard'),
  '/question-bank': () => import('../pages/question-bank/QuestionBankDashboard'),
  '/transport': () => import('../pages/transport/TransportDashboard'),
  '/settings': () => import('../pages/settings/SettingsPage'),
  '/app-installs': () => null
//
//
};

*/
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const PublicSchoolWebsitePage = lazy(() => import('../pages/website/PublicSchoolWebsitePage'));
const AppPermissionsPage = lazy(() => import('../pages/settings/AppPermissionsPage'));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage'));
const DashboardPage = lazy(routeImports['/dashboard']);
const CustomizeDashboardModulesPage = lazy(() => import('../pages/dashboard/CustomizeDashboardModulesPage'));
const AppModuleIconsPage = lazy(() => import('../pages/settings/AppModuleIconsPage'));
const AppInstallsPage = lazy(routeImports['/app-installs']);
const AddressCollectionAdminPage = lazy(routeImports['/address-collection/admin']);
const AddressCollectionTeacherPage = lazy(routeImports['/address-collection/teacher']);
const StudentFeedbackAdminPage = lazy(routeImports['/student-feedback/admin']);
const StudentFeedbackTeacherPage = lazy(routeImports['/student-feedback/teacher']);
const StudentListPage = lazy(routeImports['/students']);
const StudentBirthdayPage = lazy(routeImports['/students/birthdays']);
const StudentReportPrintPage = lazy(() => import('../pages/students/StudentReportPrintPage'));
const StudentPromotionPage = lazy(routeImports['/students/promotion']);
const StudentFormPage = lazy(() => import('../pages/students/StudentFormPage'));
const StudentProfilePage = lazy(() => import('../pages/students/StudentProfilePage'));
const StudentAdmitCardViewPage = lazy(() => import('../pages/students/StudentAdmitCardViewPage').then((mod) => ({ default: mod.StudentAdmitCardViewPage })));
const StudentAdmitCardsPage = lazy(() => import('../pages/students/StudentAdmitCardsPage').then((mod) => ({ default: mod.StudentAdmitCardsPage })));
const RecordFeePaymentPage = lazy(() => import('../pages/fees/RecordFeePaymentPage').then((mod) => ({ default: mod.RecordFeePaymentPage })));
const TeacherListPage = lazy(routeImports['/teachers']);
const TeacherFormPage = lazy(() => import('../pages/teachers/TeacherFormPage'));
const TeacherProfilePage = lazy(() => import('../pages/teachers/TeacherProfilePage'));
const TeacherStudentsPage = lazy(() => import('../pages/teachers/TeacherStudentsPage'));
const TeacherClassesPage = lazy(() => import('../pages/teachers/TeacherClassesPage'));
const TeacherAdmitCardsPage = lazy(() => import('../pages/teachers/TeacherAdmitCardsPage').then((mod) => ({ default: mod.TeacherAdmitCardsPage })));
const ClassManagementPage = lazy(routeImports['/classes']);
const ClassDetailPage = lazy(() => import('../pages/classes/ClassDetailPage'));
const SubjectPage = lazy(routeImports['/subjects']);
const SubjectDetailsPage = lazy(() => import('../pages/subjects/SubjectDetailsPage'));
const AttendanceDashboard = lazy(routeImports['/attendance']);
const AttendanceMarkingPage = lazy(() => import('../pages/attendance/AttendanceMarkingPage'));
const MyAttendancePage = lazy(() => import('../pages/attendance/MyAttendancePage').then((mod) => ({ default: mod.MyAttendancePage })));
const AttendanceReportPage = lazy(() => import('../pages/attendance/AttendanceReportPage'));
const AttendanceDailyReportPage = lazy(() => import('../pages/attendance/AttendanceDailyReportPage'));
const TodayAbsenteesPage = lazy(() => import('../pages/attendance/TodayAbsenteesPage'));
const AttendanceMissingDatesPage = lazy(() => import('../pages/attendance/AttendanceMissingDatesPage'));
const HolidayCalendarPage = lazy(routeImports['/attendance/holidays']);
const ExamListPage = lazy(routeImports['/exams']);
const CustomizeExamCardsPage = lazy(() => import('../pages/exams/CustomizeExamCardsPage'));
const CreateExamPage = lazy(routeImports['/exams/create']);
const ProgressCardSettingsPage = lazy(() => import('../pages/exams/ProgressCardSettingsPage'));
const MarksEntryPage = lazy(() => import('../pages/exams/MarksEntryPage'));
const ReportCardPage = lazy(() => import('../pages/exams/ReportCardPage'));
const AppProgressCardView = lazy(() => import('../pages/exams/AppProgressCardView').then(m => ({ default: m.AppProgressCardView })));

const TimetablePage = lazy(routeImports['/timetable']);
const FinancePage = lazy(routeImports['/finance']);
const FeePaymentsPage = lazy(routeImports['/fee-payment']);
const CollectPaymentPage = lazy(routeImports['/collect-payment']);
const AnnouncementsPage = lazy(routeImports['/announcements']);
const MessagesPage = lazy(routeImports['/messages']);
const ReportsPage = lazy(routeImports['/reports']);
const SettingsPage = lazy(routeImports['/settings']);
const WebsiteManagerPage = lazy(() => import('../pages/settings/WebsiteManagerPage').then(m => ({ default: m.WebsiteManagerPage })));
const StaffManagement = lazy(() => import('../pages/settings/StaffManagement'));
const ProfilePage = lazy(() => import('../pages/profile/ProfilePage'));
const LeaveDashboardPage = lazy(() => import('../pages/leave/LeaveDashboardPage'));
const GatePassPage = lazy(routeImports['/leave/gate-pass']);
const IssueGatePassPage = lazy(() => import('../pages/gate-pass/IssueGatePassPage'));
const HomeworkPage = lazy(routeImports['/homework']);
const AssignHomeworkPage = lazy(() => import('../pages/homework/AssignHomeworkPage'));
const FrontOfficeSetupPage = lazy(routeImports['/front-office/setup']);
const AdmissionEnquiryPage = lazy(routeImports['/front-office/enquiries']);
const VisitorBookPage = lazy(routeImports['/front-office/visitors']);
const FrontOfficeDashboardPage = lazy(routeImports['/front-office']);
const PhoneCallLogPage = lazy(routeImports['/front-office/calls']);
const PostalRegisterPage = lazy(routeImports['/front-office/postal']);
const ComplaintRegisterPage = lazy(routeImports['/front-office/complaints']);
const TeacherAttendancePage = lazy(routeImports['/teacher-attendance']);
const SalaryPage = lazy(routeImports['/hr/salary']);
const AddSalarySlipPage = lazy(() => import('../pages/hr/AddSalarySlipPage'));
const HRHubPage = lazy(routeImports['/hr']);
const HRStaffDirectoryPage = lazy(routeImports['/hr/staff']);
const HRMasterSetupPage = lazy(routeImports['/hr/setup']);
const HRReportsPage = lazy(routeImports['/hr/reports']);
const HRBiometricPage = lazy(routeImports['/hr/biometric']);
const HRStatutoryPfEsiPage = lazy(routeImports['/hr/pf-esi']);
const HRExitAndCertPage = lazy(routeImports['/hr/resignations']);
const HRPerformancePage = lazy(routeImports['/hr/performance']);
const HRCommunicationPage = lazy(routeImports['/hr/communication']);
const SaasAdminPage = lazy(routeImports['/saas-admin']);
const SaasLoginPage = lazy(() => import('../pages/saas/SaasLoginPage'));
const SaasOwnerLayout = lazy(() => import('../pages/saas/SaasOwnerLayout'));
const SaasSchoolFormPage = lazy(() => import('../pages/saas/SaasSchoolFormPage'));
const SaasRecordPaymentPage = lazy(() => import('../pages/saas/SaasRecordPaymentPage'));
const PublicSaasPricingPage = lazy(() => import('../pages/saas/PublicSaasPricingPage'));
const OfficeToolsDashboard = lazy(routeImports['/office-tools']);
const SlipTestManualPage = lazy(() => import('../pages/office-tools/SlipTestManualPage'));
const StudyCertificatePage = lazy(() => import('../pages/office-tools/StudyCertificatePage'));
const TransferCertificatePage = lazy(() => import('../pages/office-tools/TransferCertificatePage'));
const CertificateManagementPage = lazy(() => import('../pages/certificates/CertificateManagementPage'));
const CertificateStudioPage = lazy(() => import('../pages/certificates/CertificateStudioPage'));
const CustomCertificateDesignerPage = lazy(() => import('../pages/certificates/CustomCertificateDesignerPage'));
const IssuedCertificatesRegisterPage = lazy(() => import('../pages/certificates/IssuedCertificatesRegisterPage'));
const VerifyCertificatePage = lazy(() => import('../pages/public/VerifyCertificatePage'));
const AcademicProgressCardPage = lazy(() => import('../pages/office-tools/AcademicProgressCardPage'));
const RamanujanTalentTestPage = lazy(() => import('../pages/office-tools/RamanujanTalentTestPage'));
const EventRegistrationsPage = lazy(() => import('../pages/office-tools/EventRegistrationsPage'));
const HallTicketsPage = lazy(() => import('../pages/office-tools/HallTicketsPage'));
const EnrollSchoolStudentsPage = lazy(() => import('../pages/office-tools/EnrollSchoolStudentsPage'));
const PublicTalentTestPage = lazy(() => import('../pages/office-tools/PublicTalentTestPage'));
const AdmissionsManagementPage = lazy(() => import('../pages/admissions/AdmissionsManagementPage'));
const AdmissionRegistrationPage = lazy(() => import('../pages/admissions/AdmissionRegistrationPage').then(m => ({ default: m.default || m.AdmissionRegistrationPage })));
const FeeReminderPage = lazy(() => import('../pages/fees/FeeReminderPage'));
const QuestionBankDashboard = lazy(routeImports['/question-bank']);
const QuestionPaperGeneratorPage = lazy(() => import('../pages/question-bank/QuestionPaperGeneratorPage'));
const MCQPaperGeneratorPage = lazy(() => import('../pages/question-bank/MCQPaperGeneratorPage'));
const AcademicQuestionBankPage = lazy(() => import('../pages/question-bank/AcademicQuestionBankPage').then(m => ({ default: m.default || m.AcademicQuestionBankPage })));
const AcademicPaperBuilderPage = lazy(() => import('../pages/question-bank/AcademicPaperBuilderPage').then(m => ({ default: m.default || m.AcademicPaperBuilderPage })));
const AcademicPaperDetailPage = lazy(() => import('../pages/question-bank/AcademicPaperDetailPage').then(m => ({ default: m.default || m.AcademicPaperDetailPage })));
const AcademicPapersListPage = lazy(() => import('../pages/question-bank/AcademicPapersListPage').then(m => ({ default: m.default || m.AcademicPapersListPage })));
const AcademicBulkImportPage = lazy(() => import('../pages/question-bank/AcademicBulkImportPage').then(m => ({ default: m.default || m.AcademicBulkImportPage })));
const AcademicQuestionBankDashboardPage = lazy(() => import('../pages/question-bank/AcademicQuestionBankDashboardPage').then(m => ({ default: m.default || m.AcademicQuestionBankDashboardPage })));
const AcademicReviewPage = lazy(() => import('../pages/question-bank/AcademicReviewPage').then(m => ({ default: m.default || m.AcademicReviewPage })));
const AcademicSettingsPage = lazy(() => import('../pages/question-bank/AcademicSettingsPage').then(m => ({ default: m.default || m.AcademicSettingsPage })));
const AcademicReportsPage = lazy(() => import('../pages/question-bank/AcademicReportsPage').then(m => ({ default: m.default || m.AcademicReportsPage })));
const AcademicQuestionFormPage = lazy(() => import('../pages/question-bank/AcademicQuestionFormPage').then(m => ({ default: m.default || m.AcademicQuestionFormPage })));

const QuestionPaperGeneratorRedirect = () => {
  const location = useLocation();
  return <Navigate to={`/question-bank/question-paper-generator${location.search}`} replace />;
};
const SavedPapersPage = lazy(() => import('../pages/question-bank/SavedPapersPage'));
const TransportDashboard = lazy(routeImports['/transport']);
const TransportRoutesPage = lazy(() => import('../pages/transport/RoutesPage'));
const TransportVehiclesPage = lazy(() => import('../pages/transport/VehiclesPage'));
const TransportStudentsPage = lazy(() => import('../pages/transport/StudentTransportPage'));
const TransportFuelLogsPage = lazy(() => import('../pages/transport/FuelLogsPage'));
const TransportMaintenanceLogsPage = lazy(() => import('../pages/transport/MaintenanceLogsPage'));
const TransportCrewPage = lazy(() => import('../pages/transport/DriversCrewPage'));
const TransportTripsPage = lazy(() => import('../pages/transport/TripLogsPage'));

const HostelDashboardPage = lazy(routeImports['/hostel']);
const HostelAllocationsPage = lazy(() => import('../pages/hostel/HostelAllocationsPage'));
const HostelAllocatePage = lazy(() => import('../pages/hostel/HostelAllocatePage'));
const HostelTransferPage = lazy(() => import('../pages/hostel/HostelTransferPage'));
const HostelAttendancePage = lazy(() => import('../pages/hostel/HostelAttendancePage'));
const HostelMessPage = lazy(() => import('../pages/hostel/HostelMessPage'));
const HostelComplaintsPage = lazy(() => import('../pages/hostel/HostelComplaintsPage'));
const HostelReportsPage = lazy(() => import('../pages/hostel/HostelReportsPage'));
const InventoryPage = lazy(() => import('../pages/inventory/InventoryPage'));
const HostelGatePassPage = lazy(() => import('../pages/hostel/HostelGatePassPage'));
const HostelGatePassRequestPage = lazy(() => import('../pages/hostel/HostelGatePassRequestPage'));

const IdCardDashboard = lazy(() => import('../pages/idcards/IdCardDashboard'));
const IdCardGeneratorPage = lazy(() => import('../pages/idcards/IdCardGeneratorPage'));
const PendingFeeApprovalsPage = lazy(() => import('../pages/fees/PendingFeeApprovals').then(m => ({ default: m.PendingFeeApprovals })));
const OnlineExamsPage = lazy(() => import('../pages/exams/OnlineExamsPage'));
const ManageExamQuestions = lazy(() => import('../pages/exams/ManageExamQuestions'));
const OMRScannerPage = lazy(() => import('../pages/exams/omr/OMRScannerPage').then(m => ({ default: m.OMRScannerPage })));
const CompetitiveExamsPage = lazy(() => import('../pages/exams/CompetitiveExamsPage'));
const CreateCompetitiveExamPage = lazy(() => import('../pages/exams/CreateCompetitiveExamPage'));
const CompetitiveQuestionBankDashboard = lazy(() => import('../pages/exams/CompetitiveQuestionBankDashboard'));
const CreateCompetitiveQuestionPage = lazy(() => import('../pages/exams/CreateCompetitiveQuestionPage'));
const LiveExamMonitorPage = lazy(() => import('../pages/exams/LiveExamMonitorPage'));
const TakeCompetitiveExamPage = lazy(() => import('../pages/exams/TakeCompetitiveExamPage'));
const CompetitiveExamResultPage = lazy(() => import('../pages/exams/CompetitiveExamResultPage').then(m => ({ default: m.CompetitiveExamResultPage })));
const CompetitiveExamLeaderboardPage = lazy(() => import('../pages/exams/CompetitiveExamLeaderboardPage').then(m => ({ default: m.CompetitiveExamLeaderboardPage })));
const ManageCompetitiveQuestions = lazy(() => import('../pages/exams/ManageCompetitiveQuestions').then(m => ({ default: m.ManageCompetitiveQuestions })));
const PasteCompetitiveExamTextPage = lazy(() => import('../pages/exams/PasteCompetitiveExamTextPage'));
const BulkImportQuestionsPage = lazy(() => import('../pages/exams/BulkImportQuestionsPage'));
const CompetitiveExamPaperPage = lazy(() => import('../pages/exams/CompetitiveExamPaperPage'));
const MasterAiStudioPage = lazy(() => import('../pages/exams/MasterAiStudioPage'));
const WebUiControlsPage = lazy(() =>
  import('../pages/settings/WebUiControlsPage').then((m) => ({ default: m.WebUiControlsPage }))
);
const UniversityDemoPage = lazy(() => import('../pages/university-demo/UniversityDemoPage'));
const ChairmanDashboardPage = lazy(routeImports['/chairman']);
const AttendanceWrapper = () => {
  const { user } = useAuth();
  if (user?.role === 'STUDENT') {
    return <MyAttendancePage />;
  }
  if (user?.role === 'TEACHER') {
    return <AttendanceMarkingPage />;
  }
  return <AttendanceDashboard />;
};

const isSaasPortalHost = (): boolean => {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'royalkuberaa.online' || host === 'www.royalkuberaa.online';
};

export const router = createBrowserRouter([
  {
    path: '/university-demo',
    element: withSuspense(<UniversityDemoPage />),
  },
  {
    path: '/demo/university-erp',
    element: withSuspense(<UniversityDemoPage />),
  },
  {
    path: '/login',
    element: isSaasPortalHost() ? <Navigate to="/saas-login" replace /> : withSuspense(<LoginPage />),
  },
  {
    path: '/s/:schoolSlug',
    element: withSuspense(<LoginPage />),
  },
  {
    path: '/s/:schoolSlug/login',
    element: withSuspense(<LoginPage />),
  },
  {
    path: '/site',
    element: withSuspense(<PublicSchoolWebsitePage />),
  },
  {
    path: '/site/:schoolCode',
    element: withSuspense(<PublicSchoolWebsitePage />),
  },
  {
    path: '/site/:schoolCode/*',
    element: withSuspense(<PublicSchoolWebsitePage />),
  },
  {
    path: '/saas-login',
    element: withSuspense(<SaasLoginPage />),
  },
  {
    path: '/pricing',
    element: withSuspense(<PublicSaasPricingPage />),
  },
  {
    path: '/forgot-password',
    element: withSuspense(<ForgotPasswordPage />),
  },
  {
    path: '/reset-password',
    element: withSuspense(<ResetPasswordPage />),
  },
  {
    path: '/apply',
    element: withSuspense(<AdmissionRegistrationPage />),
  },
  {
    path: '/verify/certificate/:token',
    element: withSuspense(<VerifyCertificatePage />),
  },
  {
    path: '/admissions/apply',
    element: withSuspense(<AdmissionRegistrationPage />),
  },
  {
    path: '/talent-test',
    element: withSuspense(<PublicTalentTestPage />),
  },
  {
    path: '/srinivasaramanujantalenttest',
    element: withSuspense(<PublicTalentTestPage />),
  },
  {
    path: '/srinivasa-ramanujan-talent-test',
    element: withSuspense(<PublicTalentTestPage />),
  },
  {
    path: '/app/progress-card/:examId/:studentId',
    element: withSuspense(<AppProgressCardView />),
  },
  {
    path: '/take-competitive-exam/:id',
    element: (
      <ProtectedRoute allowedRoles={['STUDENT', 'SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
        {withSuspense(<TakeCompetitiveExamPage />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/competitive-exam-paper/:id',
    element: (
      <ProtectedRoute allowedRoles={['STUDENT', 'SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
        {withSuspense(<CompetitiveExamPaperPage />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/competitive-exam-result/:id',
    element: (
      <ProtectedRoute allowedRoles={['STUDENT', 'SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
        {withSuspense(<CompetitiveExamResultPage />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/manage-competitive-questions/:id',
    element: (
      <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
        {withSuspense(<ManageCompetitiveQuestions />)}
      </ProtectedRoute>
    ),
  },
  {
    path: '/saas-admin',
    element: withSuspense(
      <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'GROUP_CHAIRMAN']}>
        <SaasOwnerLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: withSuspense(<SaasAdminPage />),
      },
      {
        path: 'schools/new',
        element: withSuspense(<SaasSchoolFormPage />),
      },
      {
        path: 'schools/:id/edit',
        element: withSuspense(<SaasSchoolFormPage />),
      },
      {
        path: 'payments/new',
        element: withSuspense(<SaasRecordPaymentPage />),
      },
    ],
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to={isSaasPortalHost() ? '/saas-admin' : '/dashboard'} replace />,
      },
      {
        path: 'dashboard',
        element: withSuspense(<DashboardPage />),
      },
      {
        path: 'dashboard/customize-modules',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <CustomizeDashboardModulesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'settings/app-module-icons',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <AppModuleIconsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'chairman',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['GROUP_CHAIRMAN']}>
            <ChairmanDashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'address-collection/admin',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <AddressCollectionAdminPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'address-collection/teacher',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AddressCollectionTeacherPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'student-feedback/admin',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <StudentFeedbackAdminPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'student-feedback/teacher',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <StudentFeedbackTeacherPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'app-installs',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <AppInstallsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'students',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <StudentListPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'students/birthdays',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <StudentBirthdayPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'birthdays',
        element: <Navigate to="/students/birthdays" replace />,
      },
      {
        path: 'students/custom-report',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <StudentReportPrintPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'students/report',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <StudentReportPrintPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'students/promotion',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <StudentPromotionPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'students/new',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <StudentFormPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'students/:id',
        element: withSuspense(<StudentProfilePage />),
      },
      {
        path: 'students/:id/edit',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <StudentFormPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'students/:id/pay-fee',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT']}>
            <RecordFeePaymentPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admissions',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <AdmissionsManagementPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admissions/register',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AdmissionRegistrationPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'teachers',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <TeacherListPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'teachers/new',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <TeacherFormPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'teachers/:id',
        element: withSuspense(<TeacherProfilePage />),
      },
      {
        path: 'teachers/:id/edit',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <TeacherFormPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'teachers/students',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['TEACHER', 'SUPER_ADMIN', 'ADMIN']}>
            <TeacherStudentsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'teachers/classes',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['TEACHER', 'SUPER_ADMIN', 'ADMIN']}>
            <TeacherClassesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'teacher/admit-cards',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['TEACHER', 'SUPER_ADMIN', 'ADMIN']}>
            <TeacherAdmitCardsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'student/admit-cards',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <StudentAdmitCardsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'classes',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <ClassManagementPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'classes/:id',
        element: withSuspense(<ClassDetailPage />),
      },
      {
        path: 'subjects',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <SubjectPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'subjects/:name',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <SubjectDetailsPage />
          </ProtectedRoute>
        ),
      },
      {
          path: 'attendance',
          element: withSuspense(<AttendanceWrapper />),
        },
        {
          path: 'attendance/mark',
          element: withSuspense(<AttendanceMarkingPage />),
        },
      {
        path: 'attendance/report',
        element: withSuspense(<AttendanceReportPage />),
      },
      {
        path: 'attendance/daily-report',
        element: withSuspense(<AttendanceDailyReportPage />),
      },
      {
        path: 'attendance/absentees-today',
        element: withSuspense(<TodayAbsenteesPage />),
      },
      {
        path: 'attendance/missing-dates',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AttendanceMissingDatesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'attendance/holidays',
        element: withSuspense(<HolidayCalendarPage />),
      },
      {
        path: 'holidays',
        element: withSuspense(<HolidayCalendarPage />),
      },
      {
        path: 'exams',
        element: withSuspense(<ExamListPage />),
      },
      {
        path: 'exams/customize-cards',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <CustomizeExamCardsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'exams/create',
        element: withSuspense(<CreateExamPage />),
      },
      {
        path: 'exams/progress-card-settings',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <ProgressCardSettingsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'exams/:id/entry',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <MarksEntryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'exams/omr-scanner',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <OMRScannerPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'exams/:examId/report-card/:studentId',
        element: withSuspense(<ReportCardPage />),
      },
      {
        path: 'online-exams',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <OnlineExamsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'online-exams/:id/manage',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <ManageExamQuestions />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT']}>
            <CompetitiveExamsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams/exams',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <CompetitiveExamsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams/question-bank',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <CompetitiveExamsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams/students',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <CompetitiveExamsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams/results',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <CompetitiveExamsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams/reports',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <CompetitiveExamsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams/answer-keys',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <CompetitiveExamsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams/paste-ai',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <PasteCompetitiveExamTextPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams/ai-studio',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <MasterAiStudioPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams/:id/paste-ai',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <PasteCompetitiveExamTextPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams/bulk-import',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <BulkImportQuestionsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams/question-bank/bulk-import',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <BulkImportQuestionsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams/:id/paper',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT']}>
            <CompetitiveExamPaperPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exams/paper/:id',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT']}>
            <CompetitiveExamPaperPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-exam-leaderboard/:id',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT']}>
            <CompetitiveExamLeaderboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'create-competitive-exam',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <CreateCompetitiveExamPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-question-bank',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <CompetitiveQuestionBankDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'competitive-question-bank/new',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <CreateCompetitiveQuestionPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'live-exam-monitor/:id',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <LiveExamMonitorPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admit-card-view/:id',
        element: withSuspense(<StudentAdmitCardViewPage />),
      },
      {
        path: 'question-bank/question-paper-generator',
        element: (
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            {withSuspense(<QuestionPaperGeneratorPage />)}
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/navodaya-generator',
        element: <QuestionPaperGeneratorRedirect />,
      },

      {
        path: 'timetable',
        element: withSuspense(<TimetablePage />),
      },
      {
        path: 'finance',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT']}>
            <FinancePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'finance/pending-approvals',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT']}>
            <PendingFeeApprovalsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'fee-payment',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT']}>
            <FeePaymentsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'collect-payment',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'TEACHER']}>
            <CollectPaymentPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'announcements',
        element: withSuspense(<AnnouncementsPage />),
      },
      {
        path: 'messages',
        element: withSuspense(<MessagesPage />),
      },
      {
        path: 'reports',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT']}>
            <ReportsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'office-tools',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <OfficeToolsDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'certificates',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <CertificateManagementPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'certificates/issue',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <CertificateStudioPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'certificates/designer',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <CustomCertificateDesignerPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'certificates/register',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <IssuedCertificatesRegisterPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'office-tools/admissions',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <AdmissionsManagementPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'office-tools/study-certificate',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <StudyCertificatePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'office-tools/transfer-certificate',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <TransferCertificatePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'office-tools/academic-progress-card',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AcademicProgressCardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'office-tools/ramanujan-talent-test',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <RamanujanTalentTestPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'office-tools/ramanujan-talent-test/enroll',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <EnrollSchoolStudentsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'office-tools/ramanujan-talent-test/registrations',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <EventRegistrationsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'office-tools/ramanujan-talent-test/hall-tickets',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HallTicketsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'office-tools/slip-test',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <SlipTestManualPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <QuestionBankDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/mcq-generator',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <MCQPaperGeneratorPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/saved-papers',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <SavedPapersPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/academic',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AcademicQuestionBankPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/academic/dashboard',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AcademicQuestionBankDashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/academic/add',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AcademicQuestionFormPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/academic/edit/:id',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AcademicQuestionFormPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/academic/review',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <AcademicReviewPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/academic/settings',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AcademicSettingsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/academic/reports',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AcademicReportsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/academic/bulk-import',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AcademicBulkImportPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/academic/builder',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AcademicPaperBuilderPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/academic/papers',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AcademicPapersListPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'question-bank/academic/papers/:id',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AcademicPaperDetailPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'transport',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TRANSPORT_MANAGER']}>
            <TransportDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'transport/routes',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TRANSPORT_MANAGER']}>
            <TransportRoutesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'transport/vehicles',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TRANSPORT_MANAGER']}>
            <TransportVehiclesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'transport/students',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TRANSPORT_MANAGER']}>
            <TransportStudentsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'transport/crew',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TRANSPORT_MANAGER']}>
            <TransportCrewPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'transport/trips',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TRANSPORT_MANAGER']}>
            <TransportTripsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'transport/fuel-logs',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TRANSPORT_MANAGER']}>
            <TransportFuelLogsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'transport/maintenance-logs',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TRANSPORT_MANAGER']}>
            <TransportMaintenanceLogsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hr',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HRHubPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hr/staff',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HRStaffDirectoryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hr/setup',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HRMasterSetupPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hr/reports',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HRReportsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hr/biometric',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HRBiometricPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hr/pf-esi',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HRStatutoryPfEsiPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hr/resignations',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HRExitAndCertPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hr/performance',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HRPerformancePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hr/communication',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HRCommunicationPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hostel',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HostelDashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hostel/allocations',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HostelAllocationsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hostel/allocations/new',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HostelAllocatePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hostel/allocations/transfer/:allocationId',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HostelTransferPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hostel/attendance',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <HostelAttendancePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hostel/mess',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER', 'SECURITY']}>
            <HostelMessPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hostel/complaints',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <HostelComplaintsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hostel/reports',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <HostelReportsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'inventory',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT']}>
            <InventoryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hostel/gate-pass',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'SECURITY', 'STUDENT', 'PARENT']}>
            <HostelGatePassPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hostel/gate-pass/new',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'SECURITY', 'STUDENT', 'PARENT']}>
            <HostelGatePassRequestPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'id-cards',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <IdCardDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'id-cards/generate',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <IdCardGeneratorPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'settings',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <SettingsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'settings/website',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <WebsiteManagerPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'settings/app-permissions',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <AppPermissionsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'settings/ui-controls',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <WebUiControlsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'staff-management',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
            <StaffManagement />
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile',
        element: withSuspense(<ProfilePage />),
      },
      {
        path: 'leave/gate-pass/new',
        element: withSuspense(<IssueGatePassPage />),
      },
      {
        path: 'leave/gate-pass',
        element: withSuspense(<GatePassPage />),
      },
      {
        path: 'leave',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'TEACHER', 'STUDENT']}>
            <LeaveDashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'gate-pass/new',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT']}>
            <IssueGatePassPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'gate-pass',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT', 'SECURITY']}>
            <GatePassPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'homework',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT']}>
            <HomeworkPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'homework/create',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AssignHomeworkPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'homework/edit/:id',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <AssignHomeworkPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'front-office',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'TEACHER', 'SECURITY', 'FRONT_OFFICE']}>
            <FrontOfficeDashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'front-office/calls',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'TEACHER', 'SECURITY', 'FRONT_OFFICE']}>
            <PhoneCallLogPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'front-office/postal',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'TEACHER', 'SECURITY', 'FRONT_OFFICE']}>
            <PostalRegisterPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'front-office/complaints',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'TEACHER', 'SECURITY', 'FRONT_OFFICE']}>
            <ComplaintRegisterPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'front-office/setup',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'TEACHER', 'SECURITY', 'FRONT_OFFICE']}>
            <FrontOfficeSetupPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'front-office/enquiries',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'TEACHER', 'SECURITY', 'FRONT_OFFICE']}>
            <AdmissionEnquiryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'front-office/visitors',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'TEACHER', 'SECURITY', 'FRONT_OFFICE']}>
            <VisitorBookPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'teacher-attendance',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'TEACHER']}>
            <TeacherAttendancePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hr/salary/new',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT']}>
            <AddSalarySlipPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hr/salary',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT']}>
            <SalaryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'salary',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'TEACHER']}>
            <SalaryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'fee-reminder',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'TEACHER']}>
            <FeeReminderPage />
          </ProtectedRoute>
        ),
      },

    ],
  },
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />,
  },
]);
export default router;