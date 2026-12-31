import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useAuth } from '../../hooks/useAuth';
import { MobileNotificationToast } from '../UI/MobileNotificationToast';
import { registerPushNotifications } from '../../utils/pushNotifications';
import { PullToRefresh } from '../UI/PullToRefresh';
import { TenantSubscriptionBanner, TenantSubscriptionLockScreen } from './TenantSubscriptionGuard';
import { getSchoolBranding, setDocumentFavicon } from '../../config/branding';
import { getPhotoUrl } from '../../utils/photo';

export const DashboardLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [studioSidebarShown, setStudioSidebarShown] = useState(false);
  const [dynamicTitle, setDynamicTitle] = useState('');
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' && window.innerWidth < 1024);
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      const token = localStorage.getItem('token');
      if (token) {
        registerPushNotifications(user.id, token);
      }
    }

    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    
    const handleToggleSidebar = () => setSidebarOpen(true);
    window.addEventListener('toggleSidebar', handleToggleSidebar);

    const handleToggleDesktopSidebar = () => setStudioSidebarShown((prev) => !prev);
    window.addEventListener('toggleDesktopSidebar', handleToggleDesktopSidebar);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('toggleSidebar', handleToggleSidebar);
      window.removeEventListener('toggleDesktopSidebar', handleToggleDesktopSidebar);
    };
  }, []);

  useEffect(() => {
    setDynamicTitle('');
    setSidebarOpen(false);
    setStudioSidebarShown(false);
  }, [location.pathname]);

  const getPageTitle = (pathname: string) => {
    if (dynamicTitle) return dynamicTitle;
    
    // Exact Matches First
    if (pathname === '/dashboard') return 'Dashboard';
    if (pathname === '/students/birthdays' || pathname === '/birthdays') return 'Student Birthdays';
    if (pathname === '/students') return 'Student Directory';
    if (pathname === '/students/new') return 'Add New Student';
    if (pathname.match(/^\/students\/[^\/]+$/)) return 'Student Profile';
    if (pathname.match(/^\/students\/[^\/]+\/edit$/)) return 'Edit Student';
    
    if (pathname === '/teachers') return 'Teacher Directory';
    if (pathname === '/teachers/new') return 'Add New Teacher';
    if (pathname === '/teachers/students') return 'My Students';
    if (pathname === '/teachers/classes') return 'My Classes';
    if (pathname.match(/^\/teachers\/[^\/]+$/)) return 'Teacher Profile';
    if (pathname.match(/^\/teachers\/[^\/]+\/edit$/)) return 'Edit Teacher';
    
    if (pathname === '/classes') return 'Classes & Sections';
    if (pathname.match(/^\/classes\/[^\/]+$/)) return 'Class Details';
    
    if (pathname === '/subjects') return 'Subjects & Curriculum';
    
    // Attendance
    if (pathname === '/attendance') return 'Attendance Dashboard';
    if (pathname === '/attendance/mark') return 'Attendance Marking';
    if (pathname === '/attendance/report') return 'Attendance Reports';
    if (pathname === '/attendance/daily-report') return 'Daily Attendance Report';
    
    // Exams
    if (pathname === '/competitive-exams' || pathname.startsWith('/competitive-exams')) return 'Online Exam Module';
    if (pathname.startsWith('/competitive-question-bank')) return 'Question Bank';
    if (pathname.startsWith('/take-competitive-exam')) return 'CBT Examination';
    if (pathname.startsWith('/competitive-exam-result')) return 'Exam Results';
    if (pathname.startsWith('/live-exam-monitor')) return 'Live Exam Monitor';
    if (pathname.startsWith('/competitive-exam-leaderboard')) return 'Leaderboard & Ranks';
    if (pathname === '/exams') return 'Examinations & Grades';
    if (pathname === '/exams/new') return 'Create Exam';
    if (pathname.match(/^\/exams\/[^\/]+\/entry$/)) return 'Marks Entry';
    if (pathname.match(/^\/exams\/[^\/]+\/report-card\/[^\/]+$/)) return 'Report Card';
    
    // Question Bank
    if (pathname === '/question-bank') return 'Question Bank Dashboard';
    if (pathname === '/question-bank/dashboard') return 'Paper Generator Dashboard';
    if (pathname === '/question-bank/questions') return 'Question Bank';
    if (pathname === '/question-bank/papers/new') return 'Paper Generator';
    if (pathname.match(/^\/question-bank\/papers\/[^\/]+$/)) return 'Paper Details';
    
    if (pathname === '/timetable') return 'Class Timetables';
    if (pathname === '/finance') return 'Finance Dashboard';
    if (pathname === '/fee-payment') return 'Fee Payment';
    if (pathname.startsWith('/fees/collect')) return 'Collect Payment';
    if (pathname.startsWith('/fees/record')) return 'Record Payment';
    
    if (pathname === '/announcements') return 'Notice Board';
    if (pathname === '/messages') return 'Real-time Messaging';
    if (pathname === '/reports') return 'Reports Generator';
    if (pathname === '/office-tools') return 'Office Tools';
    if (pathname.includes('/office-tools/slip-test')) return 'Slip Test Manager';
    
    if (pathname === '/settings') return 'School Settings';
    if (pathname === '/staff-management') return 'Staff Management';
    if (pathname === '/profile') return 'My Profile';
    
    if (pathname === '/gate-pass' || pathname === '/leave/gate-pass') return 'Gate Pass';
    if (pathname === '/leave') return 'Leave Management';
    
    if (pathname === '/homework') return 'Homework Manager';
    if (pathname === '/teacher-attendance') return 'Staff Attendance';
    if (pathname === '/salary' || pathname === '/hr/salary') return 'Salary & Payroll';
    
    if (pathname.startsWith('/teacher/admit-cards')) return 'Teacher Admit Cards';
    if (pathname.startsWith('/student/admit-cards')) return 'Student Admit Cards';
    if (pathname.startsWith('/admit-card-view')) return 'Admit Card';
    
    if (pathname === '/transport') return 'Transport';
    
    return 'Dashboard';
  };

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isClient = Boolean(user?.tenant && !user.tenant.isPrimary);
    document.title =
      isClient && user?.tenant?.schoolName
        ? user.tenant.schoolName
        : getSchoolBranding().schoolName;
    setDocumentFavicon(
      isClient && user?.tenant?.logoUrl ? getPhotoUrl(user.tenant.logoUrl) : '/logo.png'
    );
  }, [user?.tenant]);

  // Interactive mobile simulator embed mode (used inside App Module Icon Studio phone preview)
  const isEmbedMode =
    typeof window !== 'undefined' &&
    (new URLSearchParams(location.search).get('embed') === '1' ||
      window.name === 'jy-phone-preview');

  if (isEmbedMode) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] text-slate-800 overflow-x-hidden">
        <MobileNotificationToast />
        <TenantSubscriptionLockScreen>
          <div key={location.pathname} className="w-full min-h-screen">
            <Outlet context={{ setDynamicTitle }} />
          </div>
        </TenantSubscriptionLockScreen>
      </div>
    );
  }

  // Hide sidebar on desktop layout for Teachers and Students on mobile screens
  const isTeacherMobile = user?.role === 'TEACHER' && isMobile;
  const isStudentMobile = user?.role === 'STUDENT' && isMobile;
  const hideSidebar = isTeacherMobile || isStudentMobile;

  // Full-width studio pages open with the left sidebar hidden on desktop for maximum workspace.
  // Users can toggle it anytime via the header button; on mobile it stays a drawer.
  const isWebsiteStudio = location.pathname.startsWith('/settings/website');
  const isAppIconStudio = location.pathname.startsWith('/settings/app-module-icons');
  const hideSidebarForStudio = (isWebsiteStudio || isAppIconStudio) && !isMobile && !studioSidebarShown;

  if (hideSidebar) {
    return (
      <div className="print:h-auto print:min-h-0 print:overflow-visible print:block" style={{ minHeight: '100vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <MobileNotificationToast />
        <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
        <Header onMenuClick={() => setSidebarOpen(true)} title={getPageTitle(location.pathname)} />
        <TenantSubscriptionBanner />
        <main className="pb-4 print:overflow-visible print:h-auto print:block" style={{ flex: 1, overflow: 'hidden' }}>
          <PullToRefresh onRefresh={async () => {
            await new Promise(r => setTimeout(r, 600));
            window.location.reload();
          }}>
            <div key={location.pathname} className="animate-slide-in h-full print:h-auto print:animate-none print:transform-none">
              <TenantSubscriptionLockScreen>
                <Outlet context={{ setDynamicTitle }} />
              </TenantSubscriptionLockScreen>
            </div>
          </PullToRefresh>
        </main>
      </div>
    );
  }

  return (
    <div
      className="flex overflow-hidden print:overflow-visible print:h-auto print:min-h-0 print:bg-white bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-[#1e1b4b] dark:via-[#2e1065] dark:to-[#312e81] print:block"
      style={{ minHeight: '100vh' }}
    >
      <MobileNotificationToast />
      {!hideSidebarForStudio && <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />}
      <div className="flex flex-col flex-1 overflow-hidden min-w-0 print:overflow-visible print:block">
        <Header onMenuClick={() => setSidebarOpen(true)} title={getPageTitle(location.pathname)} />
        <TenantSubscriptionBanner />
        <main
          className="flex-1 overflow-hidden print:overflow-visible print:h-auto print:bg-white print:block"
        >
          <PullToRefresh onRefresh={async () => {
            await new Promise(r => setTimeout(r, 600));
            window.location.reload();
          }}>
            <div key={location.pathname} className="animate-slide-in h-full print:h-auto print:animate-none print:transform-none">
              <TenantSubscriptionLockScreen>
                <Outlet context={{ setDynamicTitle }} />
              </TenantSubscriptionLockScreen>
            </div>
          </PullToRefresh>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
