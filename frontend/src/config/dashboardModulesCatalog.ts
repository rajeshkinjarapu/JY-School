export interface DashboardModuleItem {
  slug: string;
  label: string;
  link: string;
  image: string;
  customIconUrl?: string;
  bg: string;
  category: string;
  isSubModule?: boolean;
  subtitle?: string;
}

export interface PastelPreset {
  key: string;
  label: string;
  bg: string;
  swatch: string;
}

export const PASTEL_BG_PRESETS: PastelPreset[] = [
  {
    key: 'blue',
    label: 'Royal Blue',
    bg: 'bg-[#EEF4FF] hover:bg-[#E0ECFF] border-[#D8E5FF]',
    swatch: '#3B82F6',
  },
  {
    key: 'purple',
    label: 'Violet',
    bg: 'bg-[#F3EEFF] hover:bg-[#E7DCFF] border-[#DFD2FF]',
    swatch: '#7C3AED',
  },
  {
    key: 'emerald',
    label: 'Emerald',
    bg: 'bg-[#EAFBF0] hover:bg-[#D5F7E1] border-[#C4F1D4]',
    swatch: '#10B981',
  },
  {
    key: 'amber',
    label: 'Amber',
    bg: 'bg-[#FFF6E5] hover:bg-[#FFECC7] border-[#FDE2B0]',
    swatch: '#F59E0B',
  },
  {
    key: 'rose',
    label: 'Rose',
    bg: 'bg-[#FFF0F2] hover:bg-[#FFE0E5] border-[#FFD3DB]',
    swatch: '#F43F5E',
  },
  {
    key: 'sky',
    label: 'Sky Cyan',
    bg: 'bg-[#E9F6FF] hover:bg-[#D3EEFF] border-[#BFE4FF]',
    swatch: '#0EA5E9',
  },
  {
    key: 'indigo',
    label: 'Indigo',
    bg: 'bg-[#EEF2FF] hover:bg-[#E0E7FF] border-[#CFD9FF]',
    swatch: '#4F46E5',
  },
  {
    key: 'slate',
    label: 'Slate',
    bg: 'bg-[#F1F5F9] hover:bg-[#E2E8F0] border-[#CBD5E1]',
    swatch: '#64748B',
  },
];

export const DEFAULT_DASHBOARD_MODULES: DashboardModuleItem[] = [
  { slug: 'admissions', label: 'Admissions', image: '/module-icons/admissions.png?v=2', bg: 'bg-[#EEF4FF] hover:bg-[#E0ECFF] border-[#D8E5FF]', link: '/admissions', category: 'Students & Faculty' },
  { slug: 'students', label: 'Students', image: '/module-icons/students.png?v=2', bg: 'bg-[#F3EEFF] hover:bg-[#E7DCFF] border-[#DFD2FF]', link: '/students', category: 'Students & Faculty' },
  { slug: 'attendance', label: 'Attendance', image: '/module-icons/attendance.png?v=2', bg: 'bg-[#EAFBF0] hover:bg-[#D5F7E1] border-[#C4F1D4]', link: '/attendance', category: 'Attendance & Exams' },
  { slug: 'fee-details', label: 'Fee Details', image: '/module-icons/fee-details.png?v=2', bg: 'bg-[#FFF6E5] hover:bg-[#FFECC7] border-[#FDE2B0]', link: '/finance?tab=student-fee-details', category: 'Finance & Accounts', isSubModule: true },
  { slug: 'examinations', label: 'Examinations', image: '/module-icons/examinations.png?v=2', bg: 'bg-[#FFF0F2] hover:bg-[#FFE0E5] border-[#FFD3DB]', link: '/exams', category: 'Attendance & Exams' },
  { slug: 'timetable', label: 'Timetable', image: '/module-icons/timetable.png?v=2', bg: 'bg-[#E9F6FF] hover:bg-[#D3EEFF] border-[#BFE4FF]', link: '/timetable', category: 'Attendance & Exams' },
  { slug: 'question-bank', label: 'Question Bank', image: '/module-icons/question-bank.png?v=2', bg: 'bg-[#F5EEFF] hover:bg-[#E9DAFF] border-[#DFC7FF]', link: '/question-bank', category: 'Question Bank' },
  { slug: 'staff-hr', label: 'Staff / HR', image: '/module-icons/staff-hr.png?v=2', bg: 'bg-[#EEF2FF] hover:bg-[#E0E7FF] border-[#CFD9FF]', link: '/hr', category: 'HR & Operations' },
  { slug: 'gate-pass', label: 'Gate Pass', image: '/module-icons/gate-pass.png?v=2', bg: 'bg-[#FFF3E8] hover:bg-[#FFE6D0] border-[#FAD7BA]', link: '/gate-pass', category: 'HR & Operations' },
  { slug: 'transport', label: 'Transport', image: '/module-icons/transport.png?v=2', bg: 'bg-[#E8F9FC] hover:bg-[#CFF3FA] border-[#BBEBF5]', link: '/transport', category: 'HR & Operations' },
  { slug: 'hostel', label: 'Hostel', image: '/module-icons/hostel.png?v=2', bg: 'bg-[#FAEFFF] hover:bg-[#F3DFFF] border-[#E9CAFF]', link: '/hostel', category: 'HR & Operations' },
  { slug: 'finance', label: 'Finance', image: '/module-icons/finance.png?v=2', bg: 'bg-[#E9FCF2] hover:bg-[#D0F8E3] border-[#BDEFD5]', link: '/finance', category: 'Finance & Accounts' },
  { slug: 'reports', label: 'Reports', image: '/module-icons/reports.png?v=2', bg: 'bg-[#EFF5FF] hover:bg-[#DDEAFF] border-[#CBE0FF]', link: '/reports', category: 'Finance & Accounts' },
  { slug: 'settings', label: 'Settings', image: '/module-icons/settings.png?v=2', bg: 'bg-[#F1F5F9] hover:bg-[#E2E8F0] border-[#CBD5E1]', link: '/settings', category: 'Admin & Controls' },
];

export const MASTER_DASHBOARD_CATALOG: DashboardModuleItem[] = [
  ...DEFAULT_DASHBOARD_MODULES,

  // Students & Faculty (Main + Sub-Modules)
  { slug: 'teachers', label: 'Teachers', link: '/teachers', image: '', bg: PASTEL_BG_PRESETS[6].bg, category: 'Students & Faculty', subtitle: 'Faculty roster & profiles' },
  { slug: 'classes', label: 'Classes', link: '/classes', image: '', bg: PASTEL_BG_PRESETS[2].bg, category: 'Students & Faculty', subtitle: 'Class & section management' },
  { slug: 'subjects', label: 'Subjects', link: '/subjects', image: '', bg: PASTEL_BG_PRESETS[5].bg, category: 'Students & Faculty', subtitle: 'Curriculum subject list' },
  { slug: 'birthdays', label: 'Birthdays', link: '/students/birthdays', image: '', bg: PASTEL_BG_PRESETS[4].bg, category: 'Students & Faculty', isSubModule: true, subtitle: 'Today & upcoming student birthdays' },
  { slug: 'promotion', label: 'Promotion', link: '/students/promotion', image: '', bg: PASTEL_BG_PRESETS[1].bg, category: 'Students & Faculty', isSubModule: true, subtitle: 'Promote students to next class' },
  { slug: 'address-data', label: 'Address Data', link: '/address-collection/admin', image: '', bg: PASTEL_BG_PRESETS[0].bg, category: 'Students & Faculty', isSubModule: true, subtitle: 'Student address verification' },
  { slug: 'student-feedback', label: 'Feedback', link: '/student-feedback/admin', image: '', bg: PASTEL_BG_PRESETS[3].bg, category: 'Students & Faculty', isSubModule: true, subtitle: 'Teacher feedback review' },

  // Attendance & Exams (Sub-Modules)
  { slug: 'attendance-audit', label: 'Att. Audit', link: '/attendance/missing-dates', image: '', bg: PASTEL_BG_PRESETS[4].bg, category: 'Attendance & Exams', isSubModule: true, subtitle: 'Missing attendance dates' },
  { slug: 'homework', label: 'Homework', link: '/homework', image: '', bg: PASTEL_BG_PRESETS[3].bg, category: 'Attendance & Exams', isSubModule: true, subtitle: 'Class homework assignments' },
  { slug: 'online-exam', label: 'Online Exam', link: '/competitive-exams', image: '', bg: PASTEL_BG_PRESETS[0].bg, category: 'Attendance & Exams', isSubModule: true, subtitle: 'Online tests & OMR quizzes' },

  // Question Bank (Sub-Modules)
  { slug: 'mcq-generator', label: 'MCQ Generator', link: '/question-bank/mcq-generator', image: '', bg: PASTEL_BG_PRESETS[1].bg, category: 'Question Bank', isSubModule: true, subtitle: 'Create LaTeX MCQ exam papers' },
  { slug: 'academic-qb', label: 'Academic QB', link: '/question-bank/academic', image: '', bg: PASTEL_BG_PRESETS[5].bg, category: 'Question Bank', isSubModule: true, subtitle: 'Academic question repository' },
  { slug: 'academic-builder', label: 'Paper Builder', link: '/question-bank/academic/builder', image: '', bg: PASTEL_BG_PRESETS[6].bg, category: 'Question Bank', isSubModule: true, subtitle: 'Build formatted academic papers' },
  { slug: 'saved-papers', label: 'Saved Papers', link: '/question-bank/saved-papers', image: '', bg: PASTEL_BG_PRESETS[2].bg, category: 'Question Bank', isSubModule: true, subtitle: 'All saved & printed papers' },

  // Office Tools & Certificates (Main + Sub-Modules)
  { slug: 'office-tools', label: 'Office Tools', link: '/office-tools', image: '', bg: PASTEL_BG_PRESETS[0].bg, category: 'Office Tools', subtitle: 'Certificates & event studio' },
  { slug: 'ramanujan-talent-test', label: 'Talent Test', link: '/office-tools/ramanujan-talent-test', image: '', bg: PASTEL_BG_PRESETS[1].bg, category: 'Office Tools', isSubModule: true, subtitle: 'Ramanujan Talent Test Studio' },
  { slug: 'enroll-school-students', label: 'Enroll Event', link: '/office-tools/ramanujan-talent-test/enroll', image: '', bg: PASTEL_BG_PRESETS[2].bg, category: 'Office Tools', isSubModule: true, subtitle: '1-click student event enrollment' },
  { slug: 'event-registrations', label: 'Event List', link: '/office-tools/ramanujan-talent-test/registrations', image: '', bg: PASTEL_BG_PRESETS[5].bg, category: 'Office Tools', isSubModule: true, subtitle: 'Talent test candidates & hall tickets' },
  { slug: 'slip-test', label: 'Slip Test', link: '/office-tools/slip-test', image: '', bg: PASTEL_BG_PRESETS[3].bg, category: 'Office Tools', isSubModule: true, subtitle: 'Manual slip test print studio' },
  { slug: 'academic-progress-card', label: 'Progress Card', link: '/office-tools/academic-progress-card', image: '', bg: PASTEL_BG_PRESETS[4].bg, category: 'Office Tools', isSubModule: true, subtitle: 'Official report card builder' },
  { slug: 'study-certificate', label: 'Study Cert', link: '/office-tools/study-certificate', image: '', bg: PASTEL_BG_PRESETS[6].bg, category: 'Office Tools', isSubModule: true, subtitle: 'Generate study certificates' },
  { slug: 'transfer-certificate', label: 'Transfer Cert', link: '/office-tools/transfer-certificate', image: '', bg: PASTEL_BG_PRESETS[7].bg, category: 'Office Tools', isSubModule: true, subtitle: 'Issue student TC & records' },
  { slug: 'id-cards', label: 'ID Cards', link: '/id-cards', image: '', bg: PASTEL_BG_PRESETS[0].bg, category: 'Office Tools', subtitle: 'Student & staff ID card generator' },

  // Finance & Accounts (Sub-Modules)
  { slug: 'collect-fee', label: 'Collect Fee', link: '/collect-payment', image: '', bg: PASTEL_BG_PRESETS[2].bg, category: 'Finance & Accounts', isSubModule: true, subtitle: 'Quick fee payment counter' },
  { slug: 'pending-approvals', label: 'Fee Approvals', link: '/finance/pending-approvals', image: '', bg: PASTEL_BG_PRESETS[3].bg, category: 'Finance & Accounts', isSubModule: true, subtitle: 'Verify student online payments' },
  { slug: 'fee-payment', label: 'Fee Records', link: '/fee-payment', image: '', bg: PASTEL_BG_PRESETS[5].bg, category: 'Finance & Accounts', isSubModule: true, subtitle: 'Payment history & receipts' },

  // Transport, Hostel & HR (Sub-Modules)
  { slug: 'transport-routes', label: 'Bus Routes', link: '/transport/routes', image: '', bg: PASTEL_BG_PRESETS[5].bg, category: 'HR & Operations', isSubModule: true, subtitle: 'School bus routes & stops' },
  { slug: 'transport-vehicles', label: 'Vehicles', link: '/transport/vehicles', image: '', bg: PASTEL_BG_PRESETS[3].bg, category: 'HR & Operations', isSubModule: true, subtitle: 'Fleet & driver tracking' },
  { slug: 'hostel-allocations', label: 'Hostel Rooms', link: '/hostel/allocations', image: '', bg: PASTEL_BG_PRESETS[1].bg, category: 'HR & Operations', isSubModule: true, subtitle: 'Room & bed allocations' },
  { slug: 'hostel-gate-pass', label: 'Hostel Pass', link: '/hostel/gate-pass', image: '', bg: PASTEL_BG_PRESETS[4].bg, category: 'HR & Operations', isSubModule: true, subtitle: 'Hosteller out-pass approvals' },

  // Communication & Admin (Main + Sub-Modules)
  { slug: 'announcements', label: 'Circulars', link: '/announcements', image: '', bg: PASTEL_BG_PRESETS[0].bg, category: 'Admin & Controls', subtitle: 'School notices & circulars' },
  { slug: 'messages', label: 'Messages', link: '/messages', image: '', bg: PASTEL_BG_PRESETS[2].bg, category: 'Admin & Controls', subtitle: 'Staff & parent messaging' },
  { slug: 'staff-roles', label: 'Staff Roles', link: '/staff-management', image: '', bg: PASTEL_BG_PRESETS[6].bg, category: 'Admin & Controls', isSubModule: true, subtitle: 'RBAC & account permissions' },
  { slug: 'app-controls', label: 'App Controls', link: '/settings/app-permissions', image: '', bg: PASTEL_BG_PRESETS[1].bg, category: 'Admin & Controls', isSubModule: true, subtitle: 'Mobile app layout & access' },
  { slug: 'app-installs', label: 'App Installs', link: '/app-installs', image: '', bg: PASTEL_BG_PRESETS[5].bg, category: 'Admin & Controls', isSubModule: true, subtitle: 'Live mobile adoption status' },
  { slug: 'website-admin', label: 'Website Studio', link: '/settings/website', image: '', bg: PASTEL_BG_PRESETS[3].bg, category: 'Admin & Controls', isSubModule: true, subtitle: 'School public website editor' },
];
