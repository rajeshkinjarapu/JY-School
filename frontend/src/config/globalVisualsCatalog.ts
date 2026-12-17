export type VisualScopeId =
  | 'sidebar'
  | 'finance-hub'
  | 'question-bank'
  | 'online-exams'
  | 'office-tools'
  | 'transport'
  | 'hostel'
  | 'hr-hub'
  | 'reports-hub'
  | 'teacher-dashboard'
  | 'student-dashboard';

export type VisualDisplayMode = 'full-card' | 'icon-only';

export interface GlobalVisualItem {
  key: string;
  customImageUrl: string;
  showBadge?: boolean;
  displayMode?: VisualDisplayMode;
}

export interface VisualCatalogEntry {
  key: string;
  label: string;
  sub: string;
  accentColor: string;
  bgGradient: string;
}

export interface VisualScopeMeta {
  scope: VisualScopeId;
  title: string;
  description: string;
  mode: VisualDisplayMode;
  recommendedWidth: number;
  recommendedHeight: number;
  sizeLabel: string;
  aspectLabel: string;
  phase: 1 | 2 | 3;
  items: VisualCatalogEntry[];
}

export const SIDEBAR_VISUAL_ITEMS: VisualCatalogEntry[] = [
  { key: 'dashboard', label: 'Dashboard', sub: '/dashboard', accentColor: '#2563EB', bgGradient: 'from-blue-50 to-indigo-50' },
  { key: 'students', label: 'Students', sub: '/students', accentColor: '#7C3AED', bgGradient: 'from-violet-50 to-purple-50' },
  { key: 'birthdays', label: 'Birthdays', sub: '/students/birthdays', accentColor: '#EC4899', bgGradient: 'from-pink-50 to-rose-50' },
  { key: 'promotion', label: 'Promotion', sub: '/students/promotion', accentColor: '#4F46E5', bgGradient: 'from-indigo-50 to-blue-50' },
  { key: 'admissions', label: 'Admissions', sub: '/admissions', accentColor: '#0284C7', bgGradient: 'from-sky-50 to-cyan-50' },
  { key: 'teachers', label: 'Teachers', sub: '/teachers', accentColor: '#0D9488', bgGradient: 'from-teal-50 to-emerald-50' },
  { key: 'classes', label: 'Classes', sub: '/classes', accentColor: '#059669', bgGradient: 'from-emerald-50 to-green-50' },
  { key: 'address-data', label: 'Address Data', sub: '/address-collection', accentColor: '#2563EB', bgGradient: 'from-blue-50 to-sky-50' },
  { key: 'student-feedback', label: 'Student Feedback', sub: '/student-feedback', accentColor: '#D97706', bgGradient: 'from-amber-50 to-orange-50' },
  { key: 'subjects', label: 'Subjects', sub: '/subjects', accentColor: '#4F46E5', bgGradient: 'from-indigo-50 to-violet-50' },
  { key: 'student-attendance', label: 'Student Attendance', sub: '/attendance', accentColor: '#16A34A', bgGradient: 'from-green-50 to-emerald-50' },
  { key: 'attendance-audit', label: 'Attendance Audit', sub: '/attendance/missing-dates', accentColor: '#E11D48', bgGradient: 'from-rose-50 to-red-50' },
  { key: 'homework', label: 'Homework', sub: '/homework', accentColor: '#9333EA', bgGradient: 'from-purple-50 to-fuchsia-50' },
  { key: 'examination', label: 'Examination', sub: '/exams', accentColor: '#DC2626', bgGradient: 'from-rose-50 to-orange-50' },
  { key: 'online-exams', label: 'Online Exam / Class Tests', sub: '/competitive-exams', accentColor: '#0EA5E9', bgGradient: 'from-sky-50 to-blue-50' },
  { key: 'timetable', label: 'Timetable', sub: '/timetable', accentColor: '#0284C7', bgGradient: 'from-cyan-50 to-sky-50' },
  { key: 'reports', label: 'Reports', sub: '/reports', accentColor: '#0D9488', bgGradient: 'from-teal-50 to-cyan-50' },
  { key: 'gate-pass', label: 'Gate Pass', sub: '/leave/gate-pass', accentColor: '#EA580C', bgGradient: 'from-orange-50 to-amber-50' },
  { key: 'hr-hub', label: 'HR & Staff Hub', sub: '/hr', accentColor: '#7C3AED', bgGradient: 'from-violet-50 to-indigo-50' },
  { key: 'leave', label: 'Leave', sub: '/leave', accentColor: '#D97706', bgGradient: 'from-amber-50 to-yellow-50' },
  { key: 'salary', label: 'Salary / My Salary', sub: '/salary', accentColor: '#059669', bgGradient: 'from-emerald-50 to-teal-50' },
  { key: 'finance', label: 'Finance', sub: '/finance', accentColor: '#B45309', bgGradient: 'from-amber-50 to-orange-50' },
  { key: 'fee-payment', label: 'Fees & Receipts', sub: '/fee-payment', accentColor: '#059669', bgGradient: 'from-emerald-50 to-green-50' },
  { key: 'announcements', label: 'Announcements / Circulars', sub: '/announcements', accentColor: '#E11D48', bgGradient: 'from-rose-50 to-pink-50' },
  { key: 'messages', label: 'Messages', sub: '/messages', accentColor: '#2563EB', bgGradient: 'from-blue-50 to-indigo-50' },
  { key: 'question-bank', label: 'Question Bank', sub: '/question-bank', accentColor: '#6D28D9', bgGradient: 'from-violet-50 to-purple-50' },
  { key: 'transport', label: 'Transport', sub: '/transport', accentColor: '#CA8A04', bgGradient: 'from-yellow-50 to-amber-50' },
  { key: 'hostel', label: 'Hostel & Mess', sub: '/hostel', accentColor: '#DB2777', bgGradient: 'from-pink-50 to-fuchsia-50' },
  { key: 'office-tools', label: 'Office Tools', sub: '/office-tools', accentColor: '#4F46E5', bgGradient: 'from-indigo-50 to-blue-50' },
  { key: 'id-cards', label: 'ID Cards', sub: '/id-cards', accentColor: '#0284C7', bgGradient: 'from-sky-50 to-indigo-50' },
  { key: 'staff-roles', label: 'Staff Roles', sub: '/staff-management', accentColor: '#334155', bgGradient: 'from-slate-50 to-gray-100' },
  { key: 'app-controls', label: 'App Controls', sub: '/settings/app-permissions', accentColor: '#7C3AED', bgGradient: 'from-violet-50 to-purple-50' },
  { key: 'ui-controls', label: 'Dashboard Controls', sub: '/settings/ui-controls', accentColor: '#4F46E5', bgGradient: 'from-indigo-50 to-sky-50' },
  { key: 'app-installs', label: 'Mobile App Monitoring', sub: '/app-installs', accentColor: '#0EA5E9', bgGradient: 'from-sky-50 to-cyan-50' },
  { key: 'website-admin', label: 'Website Admin', sub: '/settings/website', accentColor: '#059669', bgGradient: 'from-emerald-50 to-teal-50' },
  { key: 'settings', label: 'Settings', sub: '/settings', accentColor: '#475569', bgGradient: 'from-slate-50 to-zinc-100' },
];

export const resolveSidebarVisualKey = (to: string): string => {
  const path = (to || '').toLowerCase();
  if (path === '/dashboard' || path === '/chairman') return 'dashboard';
  if (path === '/students' || path === '/teachers/students') return 'students';
  if (path === '/students/birthdays') return 'birthdays';
  if (path === '/students/promotion') return 'promotion';
  if (path.startsWith('/admissions')) return 'admissions';
  if (path === '/teachers') return 'teachers';
  if (path === '/classes' || path === '/teachers/classes') return 'classes';
  if (path.startsWith('/address-collection')) return 'address-data';
  if (path.startsWith('/student-feedback')) return 'student-feedback';
  if (path === '/subjects') return 'subjects';
  if (path === '/attendance') return 'student-attendance';
  if (path === '/attendance/missing-dates') return 'attendance-audit';
  if (path === '/homework') return 'homework';
  if (path === '/exams') return 'examination';
  if (path === '/competitive-exams') return 'online-exams';
  if (path === '/timetable') return 'timetable';
  if (path === '/reports') return 'reports';
  if (path.startsWith('/leave/gate-pass') || path === '/gate-pass') return 'gate-pass';
  if (path === '/hr') return 'hr-hub';
  if (path === '/leave') return 'leave';
  if (path === '/salary' || path === '/hr/salary') return 'salary';
  if (path === '/finance') return 'finance';
  if (path.startsWith('/finance/') || path === '/fee-payment' || path === '/collect-payment' || path === '/fee-reminder') return 'fee-payment';
  if (path === '/announcements') return 'announcements';
  if (path === '/messages') return 'messages';
  if (path.startsWith('/question-bank')) return 'question-bank';
  if (path === '/transport') return 'transport';
  if (path === '/hostel' || path.startsWith('/hostel/')) return 'hostel';
  if (path === '/office-tools') return 'office-tools';
  if (path === '/id-cards') return 'id-cards';
  if (path === '/staff-management') return 'staff-roles';
  if (path === '/settings/app-permissions') return 'app-controls';
  if (path === '/settings/ui-controls') return 'ui-controls';
  if (path === '/app-installs') return 'app-installs';
  if (path === '/settings/website') return 'website-admin';
  if (path === '/settings' || path === '/profile') return 'settings';
  return path.replace(/^\//, '').replace(/\//g, '-');
};

export const GLOBAL_VISUAL_SCOPES: VisualScopeMeta[] = [
  {
    scope: 'sidebar',
    title: 'Sidebar Menu Icons',
    description: 'Replace sidebar icons across Admin, Teacher, Student & Staff menus with crisp 3D square icons.',
    mode: 'icon-only',
    recommendedWidth: 128,
    recommendedHeight: 128,
    sizeLabel: '128 x 128 px',
    aspectLabel: '1:1 Square Icon',
    phase: 1,
    items: SIDEBAR_VISUAL_ITEMS,
  },
  {
    scope: 'finance-hub',
    title: 'Finance Hub Cards',
    description: 'All 14 Finance Hub cards (Collect Fee, Approvals, Fee Groups, Reports, Receipts).',
    mode: 'full-card',
    recommendedWidth: 520,
    recommendedHeight: 300,
    sizeLabel: '520 x 300 px',
    aspectLabel: '5-Col Hub Card',
    phase: 2,
    items: [
      { key: 'collect-payment', label: 'Collect Fee', sub: 'Search & Pay', accentColor: '#059669', bgGradient: 'from-emerald-50 to-green-50' },
      { key: 'finance/pending-approvals', label: 'Fee Approvals', sub: 'Verify UPI & payment proofs', accentColor: '#D97706', bgGradient: 'from-amber-50 to-yellow-50' },
      { key: 'payment-method', label: 'Payment Method', sub: 'Cash, UPI, Bank transfers', accentColor: '#2563EB', bgGradient: 'from-blue-50 to-indigo-50' },
      { key: 'fee-group', label: 'Fee Group', sub: 'Academic, Transport, Hostel', accentColor: '#7C3AED', bgGradient: 'from-violet-50 to-purple-50' },
      { key: 'fee-head', label: 'Fee Head', sub: 'Tuition, Admission, Books', accentColor: '#0284C7', bgGradient: 'from-sky-50 to-cyan-50' },
      { key: 'fee-concession', label: 'Fee Concession', sub: 'Sibling waiver, Merit scholarship', accentColor: '#DB2777', bgGradient: 'from-pink-50 to-rose-50' },
      { key: 'fee-structure', label: 'Fee Structure', sub: 'Class-wise fee configuration', accentColor: '#4F46E5', bgGradient: 'from-indigo-50 to-blue-50' },
      { key: 'student-fee-details', label: 'Student Fee Details', sub: 'Student balances & dues', accentColor: '#0D9488', bgGradient: 'from-teal-50 to-emerald-50' },
      { key: 'class-wise-fee-report', label: 'Class Wise Fee Report', sub: 'Class-wise collection status', accentColor: '#EA580C', bgGradient: 'from-orange-50 to-amber-50' },
      { key: 'daily-collection-report', label: "Today's Fee & Teacher", sub: "Today's paid students ledger", accentColor: '#16A34A', bgGradient: 'from-green-50 to-emerald-50' },
      { key: 'installment-report', label: 'Payment Installment Log', sub: 'Chronological payments checklist', accentColor: '#6D28D9', bgGradient: 'from-violet-50 to-purple-50' },
      { key: 'transaction', label: 'Transaction', sub: 'All payment transactions', accentColor: '#2563EB', bgGradient: 'from-blue-50 to-sky-50' },
      { key: 'receipt', label: 'Receipt', sub: 'Fee receipts & invoices', accentColor: '#E11D48', bgGradient: 'from-rose-50 to-pink-50' },
      { key: 'report', label: 'Report', sub: 'Financial analytics & reports', accentColor: '#475569', bgGradient: 'from-slate-50 to-gray-100' },
    ],
  },
  {
    scope: 'question-bank',
    title: 'Question Bank & AI Studio',
    description: '4 Question Bank hub cards + 5 Academic QB Quick Action tiles.',
    mode: 'full-card',
    recommendedWidth: 680,
    recommendedHeight: 360,
    sizeLabel: '680 x 360 px',
    aspectLabel: 'Wide Hub Card',
    phase: 2,
    items: [
      { key: 'saved-papers', label: 'Saved AI Papers', sub: 'Archive of saved papers', accentColor: '#0284C7', bgGradient: 'from-sky-50 to-blue-50' },
      { key: 'question-paper-generator', label: 'Question Paper Generator', sub: '80M / Board & Academic studio', accentColor: '#D97706', bgGradient: 'from-amber-50 to-yellow-50' },
      { key: 'mcq-generator', label: 'MCQ Paper Generator', sub: 'A4 LaTeX MCQ generator', accentColor: '#059669', bgGradient: 'from-emerald-50 to-green-50' },
      { key: 'academic-qb', label: 'Academic Question Bank', sub: 'School chapter & question bank', accentColor: '#7C3AED', bgGradient: 'from-violet-50 to-purple-50' },
      { key: 'aqb-add', label: 'Add New Question', sub: 'Create academic question', accentColor: '#2563EB', bgGradient: 'from-blue-50 to-indigo-50' },
      { key: 'aqb-builder', label: 'Create Question Paper', sub: 'Build paper from bank', accentColor: '#4F46E5', bgGradient: 'from-indigo-50 to-violet-50' },
      { key: 'aqb-import', label: 'Import Questions', sub: 'Bulk Excel/Word import', accentColor: '#0D9488', bgGradient: 'from-teal-50 to-emerald-50' },
      { key: 'aqb-browse', label: 'View Question Bank', sub: 'Search & filter bank', accentColor: '#EA580C', bgGradient: 'from-orange-50 to-amber-50' },
      { key: 'aqb-types', label: 'Manage Question Types', sub: 'MCQ, Short, Long settings', accentColor: '#64748B', bgGradient: 'from-slate-50 to-gray-100' },
    ],
  },
  {
    scope: 'online-exams',
    title: 'Online Exam Module',
    description: '6 Quick Action tiles + 6 Subject-Wise Question Bank tiles.',
    mode: 'full-card',
    recommendedWidth: 480,
    recommendedHeight: 320,
    sizeLabel: '480 x 320 px',
    aspectLabel: '3:2 Tile',
    phase: 2,
    items: [
      { key: 'create-exam', label: 'Create New Exam', sub: 'Online / class test', accentColor: '#4F46E5', bgGradient: 'from-indigo-50 to-blue-50' },
      { key: 'add-questions', label: 'Add Questions', sub: 'Competitive question bank', accentColor: '#059669', bgGradient: 'from-emerald-50 to-green-50' },
      { key: 'import-questions', label: 'Import Questions', sub: 'Bulk upload questions', accentColor: '#0284C7', bgGradient: 'from-sky-50 to-cyan-50' },
      { key: 'answer-keys', label: 'Answer Keys', sub: 'Solutions & keys', accentColor: '#D97706', bgGradient: 'from-amber-50 to-yellow-50' },
      { key: 'view-results', label: 'View Results', sub: 'Rankings & leaderboards', accentColor: '#7C3AED', bgGradient: 'from-violet-50 to-purple-50' },
      { key: 'reports', label: 'Reports', sub: 'Analytics & exports', accentColor: '#E11D48', bgGradient: 'from-rose-50 to-pink-50' },
      { key: 'subj-mathematics', label: 'Mathematics', sub: 'Subject question bank', accentColor: '#2563EB', bgGradient: 'from-blue-50 to-indigo-50' },
      { key: 'subj-physics', label: 'Physics', sub: 'Subject question bank', accentColor: '#7C3AED', bgGradient: 'from-violet-50 to-purple-50' },
      { key: 'subj-chemistry', label: 'Chemistry', sub: 'Subject question bank', accentColor: '#059669', bgGradient: 'from-emerald-50 to-teal-50' },
      { key: 'subj-biology', label: 'Biology', sub: 'Subject question bank', accentColor: '#16A34A', bgGradient: 'from-green-50 to-emerald-50' },
      { key: 'subj-english', label: 'English', sub: 'Subject question bank', accentColor: '#EA580C', bgGradient: 'from-orange-50 to-amber-50' },
      { key: 'subj-social', label: 'Social Studies', sub: 'Subject question bank', accentColor: '#0284C7', bgGradient: 'from-sky-50 to-blue-50' },
    ],
  },
  {
    scope: 'office-tools',
    title: 'Office Tools',
    description: '4 Office Tools certificate & talent test dashboard cards.',
    mode: 'full-card',
    recommendedWidth: 600,
    recommendedHeight: 360,
    sizeLabel: '600 x 360 px',
    aspectLabel: '5:3 Card',
    phase: 2,
    items: [
      { key: 'study-certificate', label: 'Study Certificate', sub: 'Student study certificates', accentColor: '#0284C7', bgGradient: 'from-sky-50 to-blue-50' },
      { key: 'academic-progress-card', label: 'Academic Progress Card', sub: 'Annual CCE progress card', accentColor: '#7C3AED', bgGradient: 'from-violet-50 to-purple-50' },
      { key: 'transfer-certificate', label: 'Transfer Certificate', sub: 'School leaving TCs', accentColor: '#059669', bgGradient: 'from-emerald-50 to-teal-50' },
      { key: 'ramanujan-talent-test', label: 'Ramanujan Talent Test', sub: 'Hall tickets, OMR & merit', accentColor: '#EA580C', bgGradient: 'from-orange-50 to-amber-50' },
    ],
  },
  {
    scope: 'reports-hub',
    title: 'Reports Hub Icons',
    description: 'Custom 3D icon badges for all 9 interactive report cards (preserves export controls & filters).',
    mode: 'icon-only',
    recommendedWidth: 256,
    recommendedHeight: 256,
    sizeLabel: '256 x 256 px',
    aspectLabel: '1:1 Square Icon',
    phase: 2,
    items: [
      { key: 'attendance', label: 'Attendance Ledger', sub: 'Monthly student attendance', accentColor: '#16A34A', bgGradient: 'from-green-50 to-emerald-50' },
      { key: 'grades', label: 'Grades Sheet', sub: 'Class-wise marks sheet', accentColor: '#2563EB', bgGradient: 'from-blue-50 to-indigo-50' },
      { key: 'toppers', label: 'School Toppers & Merit List', sub: 'Top rankers directory', accentColor: '#D97706', bgGradient: 'from-amber-50 to-yellow-50' },
      { key: 'fees', label: 'Fees Transaction History', sub: 'Paid fee receipts ledger', accentColor: '#059669', bgGradient: 'from-emerald-50 to-teal-50' },
      { key: 'defaulters', label: 'Fee Defaulters & Dues', sub: 'Pending dues report', accentColor: '#E11D48', bgGradient: 'from-rose-50 to-pink-50' },
      { key: 'students', label: 'Students Roster Directory', sub: 'Master student data export', accentColor: '#4F46E5', bgGradient: 'from-indigo-50 to-violet-50' },
      { key: 'staff-att', label: 'Staff Attendance Ledger', sub: 'Monthly staff register', accentColor: '#7C3AED', bgGradient: 'from-violet-50 to-purple-50' },
      { key: 'admissions', label: 'Admission Summary Report', sub: 'New admissions log', accentColor: '#0284C7', bgGradient: 'from-sky-50 to-cyan-50' },
      { key: 'gatepass', label: 'Gate Pass Activity Log', sub: 'Visitor & exit pass register', accentColor: '#EA580C', bgGradient: 'from-orange-50 to-amber-50' },
    ],
  },
  {
    scope: 'hr-hub',
    title: 'HR & Staff Hub',
    description: '9 Navigation Dock tiles + 5 Quick HR Tools links.',
    mode: 'icon-only',
    recommendedWidth: 256,
    recommendedHeight: 256,
    sizeLabel: '256 x 256 px',
    aspectLabel: '1:1 Square Icon',
    phase: 3,
    items: [
      { key: 'staff-directory', label: 'Staff Directory', sub: '/hr/staff', accentColor: '#4F46E5', bgGradient: 'from-indigo-50 to-blue-50' },
      { key: 'attendance', label: 'Attendance', sub: '/teacher-attendance', accentColor: '#059669', bgGradient: 'from-emerald-50 to-green-50' },
      { key: 'leaves', label: 'Leaves', sub: '/leave', accentColor: '#D97706', bgGradient: 'from-amber-50 to-yellow-50' },
      { key: 'payroll', label: 'Payroll', sub: '/hr/salary', accentColor: '#7C3AED', bgGradient: 'from-violet-50 to-purple-50' },
      { key: 'depts-docs', label: 'Depts & Docs', sub: '/hr/setup', accentColor: '#0284C7', bgGradient: 'from-sky-50 to-cyan-50' },
      { key: 'biometric', label: 'Biometric', sub: '/hr/biometric', accentColor: '#0D9488', bgGradient: 'from-teal-50 to-emerald-50' },
      { key: 'pf-esi', label: 'PF & ESI', sub: '/hr/pf-esi', accentColor: '#2563EB', bgGradient: 'from-blue-50 to-indigo-50' },
      { key: 'performance', label: 'Performance', sub: '/hr/performance', accentColor: '#EA580C', bgGradient: 'from-orange-50 to-amber-50' },
      { key: 'hr-reports', label: 'HR Reports', sub: '/hr/reports', accentColor: '#E11D48', bgGradient: 'from-rose-50 to-pink-50' },
    ],
  },
  {
    scope: 'transport',
    title: 'Transport & Fleet',
    description: '4 primary transport section cards (Vehicles, Routes, Crew, Allocations).',
    mode: 'full-card',
    recommendedWidth: 560,
    recommendedHeight: 320,
    sizeLabel: '560 x 320 px',
    aspectLabel: '16:9 Card',
    phase: 3,
    items: [
      { key: 'vehicles', label: 'Buses & Vehicles', sub: '/transport/vehicles', accentColor: '#4F46E5', bgGradient: 'from-indigo-50 to-blue-50' },
      { key: 'routes', label: 'Routes & Bus Stops', sub: '/transport/routes', accentColor: '#0284C7', bgGradient: 'from-sky-50 to-cyan-50' },
      { key: 'crew', label: 'Drivers & Helpers', sub: '/transport/crew', accentColor: '#059669', bgGradient: 'from-emerald-50 to-teal-50' },
      { key: 'students', label: 'Student Bus Allocation', sub: '/transport/students', accentColor: '#D97706', bgGradient: 'from-amber-50 to-yellow-50' },
    ],
  },
  {
    scope: 'hostel',
    title: 'Hostel & Mess',
    description: '3 primary hostel section cards (Allocations, Attendance, Gate Pass).',
    mode: 'full-card',
    recommendedWidth: 680,
    recommendedHeight: 340,
    sizeLabel: '680 x 340 px',
    aspectLabel: '2:1 Card',
    phase: 3,
    items: [
      { key: 'allocations', label: 'Allocations & Rooms', sub: '/hostel/allocations', accentColor: '#7C3AED', bgGradient: 'from-violet-50 to-purple-50' },
      { key: 'attendance', label: 'Hostel Attendance', sub: '/hostel/attendance', accentColor: '#059669', bgGradient: 'from-emerald-50 to-green-50' },
      { key: 'gate-pass', label: 'Gate Pass', sub: '/hostel/gate-pass', accentColor: '#EA580C', bgGradient: 'from-orange-50 to-amber-50' },
    ],
  },
  {
    scope: 'teacher-dashboard',
    title: 'Teacher Dashboard Tiles',
    description: '9 quick-action shortcut tiles shown on the Teacher portal home.',
    mode: 'full-card',
    recommendedWidth: 480,
    recommendedHeight: 320,
    sizeLabel: '480 x 320 px',
    aspectLabel: '3:2 Tile',
    phase: 3,
    items: [
      { key: 'mark-attendance', label: 'Mark Attendance', sub: 'Daily student register', accentColor: '#16A34A', bgGradient: 'from-green-50 to-emerald-50' },
      { key: 'add-homework', label: 'Add Homework', sub: 'Assign class homework', accentColor: '#D97706', bgGradient: 'from-amber-50 to-yellow-50' },
      { key: 'upload-material', label: 'Upload Material', sub: 'Share notes & PDFs', accentColor: '#7C3AED', bgGradient: 'from-violet-50 to-purple-50' },
      { key: 'syllabus', label: 'Syllabus', sub: 'Subject curriculum', accentColor: '#059669', bgGradient: 'from-emerald-50 to-teal-50' },
      { key: 'class-test', label: 'Class Test', sub: 'Online tests', accentColor: '#E11D48', bgGradient: 'from-rose-50 to-pink-50' },
      { key: 'marks-entry', label: 'Marks Entry', sub: 'Enter student exam marks', accentColor: '#0284C7', bgGradient: 'from-sky-50 to-cyan-50' },
      { key: 'timetable', label: 'Timetable', sub: 'Weekly teaching schedule', accentColor: '#4F46E5', bgGradient: 'from-indigo-50 to-blue-50' },
      { key: 'leave-request', label: 'Leave Request', sub: 'Apply & track leave', accentColor: '#2563EB', bgGradient: 'from-blue-50 to-sky-50' },
      { key: 'my-students', label: 'My Students', sub: 'Assigned class roster', accentColor: '#DB2777', bgGradient: 'from-pink-50 to-rose-50' },
    ],
  },
  {
    scope: 'student-dashboard',
    title: 'Student Dashboard Tiles',
    description: '10 quick-access tiles shown on the Student portal home.',
    mode: 'full-card',
    recommendedWidth: 480,
    recommendedHeight: 320,
    sizeLabel: '480 x 320 px',
    aspectLabel: '3:2 Tile',
    phase: 3,
    items: [
      { key: 'timetable', label: 'Timetable', sub: 'Class schedule', accentColor: '#0284C7', bgGradient: 'from-sky-50 to-blue-50' },
      { key: 'syllabus', label: 'Syllabus', sub: 'Subject topics', accentColor: '#059669', bgGradient: 'from-emerald-50 to-green-50' },
      { key: 'study-material', label: 'Study Material', sub: 'Notes & PDFs', accentColor: '#7C3AED', bgGradient: 'from-violet-50 to-purple-50' },
      { key: 'class-test', label: 'Class Test', sub: 'Online quizzes', accentColor: '#E11D48', bgGradient: 'from-rose-50 to-pink-50' },
      { key: 'results', label: 'Results', sub: 'Exam scores', accentColor: '#2563EB', bgGradient: 'from-blue-50 to-indigo-50' },
      { key: 'progress-card', label: 'Progress Card', sub: 'Report cards', accentColor: '#D97706', bgGradient: 'from-amber-50 to-yellow-50' },
      { key: 'gatepass', label: 'Gatepass', sub: 'Out-pass status', accentColor: '#EA580C', bgGradient: 'from-orange-50 to-amber-50' },
      { key: 'apply-leave', label: 'Apply Leave', sub: 'Leave application', accentColor: '#4F46E5', bgGradient: 'from-indigo-50 to-blue-50' },
      { key: 'message-teacher', label: 'Message to Teacher', sub: 'Direct teacher chat', accentColor: '#0D9488', bgGradient: 'from-teal-50 to-emerald-50' },
      { key: 'ptm-notices', label: 'PTM & Notices', sub: 'School announcements', accentColor: '#DB2777', bgGradient: 'from-pink-50 to-rose-50' },
    ],
  },
];

export const getVisualScopeMeta = (scope: VisualScopeId): VisualScopeMeta | undefined =>
  GLOBAL_VISUAL_SCOPES.find((s) => s.scope === scope);
