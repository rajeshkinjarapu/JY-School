export interface AppModuleItem {
  slug: string;
  label: string;
  link: string;
  image?: string;
  customIconUrl?: string;
  bg: string;
  category: string;
  subtitle?: string;
}

export type AppModuleScope =
  | 'student'
  | 'teacher'
  | 'admin'
  | 'super_admin'
  | 'security'
  | 'front_office'
  | 'accountant';

export interface PastelPreset {
  key: string;
  label: string;
  bg: string;
  swatch: string;
}

export const APP_PASTEL_PRESETS: PastelPreset[] = [
  { key: 'blue', label: 'Royal Blue', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', swatch: '#3B82F6' },
  { key: 'purple', label: 'Violet', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', swatch: '#7C3AED' },
  { key: 'emerald', label: 'Emerald', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', swatch: '#10B981' },
  { key: 'amber', label: 'Amber', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', swatch: '#F59E0B' },
  { key: 'rose', label: 'Rose', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', swatch: '#F43F5E' },
  { key: 'sky', label: 'Sky Cyan', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', swatch: '#0EA5E9' },
  { key: 'indigo', label: 'Indigo', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', swatch: '#4F46E5' },
  { key: 'slate', label: 'Slate', bg: 'bg-[#F1F5F9] border-[#CBD5E1]', swatch: '#64748B' },
];

/* Student app home — default 9 tiles */
export const DEFAULT_STUDENT_APP_MODULES: AppModuleItem[] = [
  { slug: 'my-classes', label: 'My Classes', link: 'my-classes', image: 'app icons/classes.png', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Academics', subtitle: 'Timetable & periods' },
  { slug: 'attendance', label: 'Attendance', link: 'attendance', image: 'app icons/mark attendance.png', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Academics', subtitle: 'Monthly progress' },
  { slug: 'homework', label: 'Homework', link: 'homework', image: 'app icons/home work.png', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Academics', subtitle: 'Pending & completed' },
  { slug: 'syllabus', label: 'Syllabus', link: 'syllabus', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Academics', subtitle: 'Chapters & units' },
  { slug: 'exams', label: 'Exams & Results', link: 'exams', image: 'app icons/results.png', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Academics', subtitle: 'Marks & report card' },
  { slug: 'pay-fee', label: 'Pay Fee', link: 'pay-fee', image: 'app icons/collect fee.png', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Finance', subtitle: 'Pay & receipt' },
  { slug: 'gallery', label: 'Gallery', link: 'gallery', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'School Life', subtitle: 'Events & photos' },
  { slug: 'message-teacher', label: 'Message to Teacher', link: 'message-teacher', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'School Life', subtitle: 'Feedback & queries' },
  { slug: 'ptm', label: 'PTM', link: 'ptm', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'School Life', subtitle: 'Parent-teacher meeting' },
];

export const STUDENT_APP_CATALOG: AppModuleItem[] = [
  ...DEFAULT_STUDENT_APP_MODULES,
  { slug: 'assignment', label: 'Assignment', link: 'assignment', image: 'app icons/home work.png', bg: 'bg-[#F1F5F9] border-[#CBD5E1]', category: 'Academics', subtitle: 'Submissions' },
  { slug: 'timetable', label: 'Timetable', link: 'timetable', image: 'app icons/timetable.png', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Academics', subtitle: 'Daily schedule' },
  { slug: 'transport', label: 'Transport', link: 'transport', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'School Life', subtitle: 'Bus & routes' },
  { slug: 'notices', label: 'Notice Board', link: 'notices', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'School Life', subtitle: 'Circulars' },
  { slug: 'id-card', label: 'ID Card', link: 'id-card', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'School Life', subtitle: 'Digital ID card' },
  { slug: 'leave', label: 'Apply Leave', link: 'leave', image: 'app icons/leave apply.png', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'School Life', subtitle: 'Request & status' },
];

/* Teacher app home defaults */
export const DEFAULT_TEACHER_APP_MODULES: AppModuleItem[] = [
  { slug: 'mark-attendance', label: 'Mark Attendance', link: 'mark-attendance', image: 'app icons/mark attendance.png', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Daily', subtitle: 'Class attendance' },
  { slug: 'my-students', label: 'My Students', link: 'my-students', image: 'app icons/my studens.png', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Daily', subtitle: 'Class roster' },
  { slug: 'timetable', label: 'Timetable', link: 'timetable', image: 'app icons/timetable.png', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Daily', subtitle: 'Today periods' },
  { slug: 'homework', label: 'Homework', link: 'homework', image: 'app icons/home work.png', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Academics', subtitle: 'Assign & review' },
  { slug: 'marks-entry', label: 'Marks Entry', link: 'marks-entry', image: 'app icons/marks entry.png', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Academics', subtitle: 'Upload marks' },
  { slug: 'results', label: 'Results', link: 'results', image: 'app icons/results.png', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Academics', subtitle: 'Report cards' },
  { slug: 'question-papers', label: 'Question Papers', link: 'question-papers', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Academics', subtitle: 'MCQ & papers' },
  { slug: 'leave-apply', label: 'Leave Requests', link: 'leave-apply', image: 'app icons/leave apply.png', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'Operations', subtitle: 'Apply & track' },
  { slug: 'announcements', label: 'Announcements', link: 'announcements', bg: 'bg-[#F1F5F9] border-[#CBD5E1]', category: 'Operations', subtitle: 'Circulars & alerts' },
];

export const TEACHER_APP_CATALOG: AppModuleItem[] = [
  ...DEFAULT_TEACHER_APP_MODULES,
  { slug: 'progress-card', label: 'Progress Card', link: 'progress-card', image: 'app icons/progress card.png', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Academics', subtitle: 'Student reports' },
  { slug: 'classes', label: 'Classes', link: 'classes', image: 'app icons/classes.png', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Daily', subtitle: 'Sections & roster' },
  { slug: 'messages', label: 'Messages', link: 'messages', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'Operations', subtitle: 'Parent chats' },
  { slug: 'salary', label: 'My Salary', link: 'salary', image: 'app icons/my salary.png', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Operations', subtitle: 'Payslips & history' },
  { slug: 'talent-test', label: 'Talent Test', link: 'talent-test', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Academics', subtitle: 'Quiz & tests' },
  { slug: 'exams', label: 'Exams', link: 'exams', image: 'app icons/online exam.png', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Academics', subtitle: 'Exam schedules' },
];

/* Shared Management 9 default tiles (matches Admin & Super Admin mobile home!) */
export const DEFAULT_ADMIN_APP_MODULES: AppModuleItem[] = [
  { slug: 'students', label: 'Students', link: 'students', image: 'app icons/my studens.png', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Management', subtitle: 'Student directory' },
  { slug: 'teachers', label: 'Teachers', link: 'teachers', image: 'app icons/teachers.png', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Management', subtitle: 'Faculty records' },
  { slug: 'classes', label: 'Classes', link: 'classes', image: 'app icons/classes.png', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Management', subtitle: 'Sections & rooms' },
  { slug: 'admissions', label: 'Admissions', link: 'admissions', image: 'app icons/admissions.png', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'Management', subtitle: 'New enquiries' },
  { slug: 'collect-fee', label: 'Collect Fee', link: 'collect-fee', image: 'app icons/collect fee.png', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Finance', subtitle: 'Quick fee counter' },
  { slug: 'results', label: 'Results', link: 'results', image: 'app icons/results.png', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Academics', subtitle: 'Marks & ranks' },
  { slug: 'progress-card', label: 'Progress Card', link: 'progress-card', image: 'app icons/progress card.png', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Academics', subtitle: 'Printable cards' },
  { slug: 'transactions', label: 'Transactions', link: 'transactions', image: 'app icons/transactions.png', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Finance', subtitle: 'Receipts & ledger' },
  { slug: 'staff-attendance', label: 'Staff Attendance', link: 'staff-attendance', image: 'app icons/staff attendance.png', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Management', subtitle: 'Daily staff status' },
];

export const ADMIN_APP_CATALOG: AppModuleItem[] = [
  ...DEFAULT_ADMIN_APP_MODULES,
  { slug: 'attendance', label: 'Student Attendance', link: 'attendance', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Management', subtitle: 'Daily summary' },
  { slug: 'fees', label: 'Fee Overview', link: 'fees', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Finance', subtitle: 'Dues & summary' },
  { slug: 'reports', label: 'Finance Reports', link: 'reports', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Finance', subtitle: 'Analytics & P&L' },
  { slug: 'salary', label: 'Staff Payroll', link: 'salary', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Finance', subtitle: 'Salaries & slips' },
  { slug: 'exams', label: 'Examinations', link: 'exams', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Academics', subtitle: 'Exam hub' },
  { slug: 'timetable', label: 'Timetable', link: 'timetable', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Academics', subtitle: 'Class schedules' },
  { slug: 'question-papers', label: 'Question Bank', link: 'question-papers', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Academics', subtitle: 'Papers & MCQs' },
  { slug: 'transport', label: 'Transport', link: 'transport', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Operations', subtitle: 'Routes & buses' },
  { slug: 'announcements', label: 'Announcements', link: 'announcements', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Operations', subtitle: 'Broadcast notices' },
  { slug: 'leave', label: 'Leave Approvals', link: 'leave', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Operations', subtitle: 'Pending requests' },
  { slug: 'gate-pass', label: 'Gate Pass', link: 'gate-pass', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'Operations', subtitle: 'Visitor & outpass' },
  { slug: 'id-card', label: 'ID Cards', link: 'id-card', bg: 'bg-[#F1F5F9] border-[#CBD5E1]', category: 'Operations', subtitle: 'Print templates' },
  { slug: 'messages', label: 'Messages', link: 'messages', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'Operations', subtitle: 'Direct inbox' },
  { slug: 'payment-settings', label: 'Payment Setup', link: 'payment-settings', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'System', subtitle: 'UPI & gateways' },
  { slug: 'app-installs', label: 'App Installs', link: 'app-installs', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'System', subtitle: 'Active devices' },
];

export const DEFAULT_SUPER_ADMIN_APP_MODULES: AppModuleItem[] = DEFAULT_ADMIN_APP_MODULES.map((m) => ({ ...m }));

/* Security Officer App defaults & catalog */
export const DEFAULT_SECURITY_APP_MODULES: AppModuleItem[] = [
  { slug: 'gate-pass', label: 'Gate Pass', link: 'gate-pass', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Gate Ops', subtitle: 'Verify & approve' },
  { slug: 'scan-pass', label: 'QR Scanner', link: 'scan-pass', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Gate Ops', subtitle: 'Scan exit pass' },
  { slug: 'visitors', label: 'Visitors', link: 'visitors', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Gate Ops', subtitle: 'Entry log & photo' },
  { slug: 'manual-entry', label: 'Manual Entry', link: 'manual-entry', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Gate Ops', subtitle: 'Quick walk-in' },
  { slug: 'incidents', label: 'Incidents', link: 'incidents', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Safety', subtitle: 'Report issues' },
  { slug: 'emergency', label: 'Emergency', link: 'emergency', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Safety', subtitle: 'SOS & alerts' },
  { slug: 'watchlist', label: 'Watchlist', link: 'watchlist', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Safety', subtitle: 'Flagged persons' },
  { slug: 'broadcast', label: 'Broadcast', link: 'broadcast', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'Campus', subtitle: 'Alert staff' },
  { slug: 'shifts', label: 'Shift Log', link: 'shifts', bg: 'bg-[#F1F5F9] border-[#CBD5E1]', category: 'Campus', subtitle: 'Handover & duty' },
];

export const SECURITY_APP_CATALOG: AppModuleItem[] = [
  ...DEFAULT_SECURITY_APP_MODULES,
  { slug: 'lockdown', label: 'Lockdown', link: 'lockdown', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Safety', subtitle: 'Campus alert' },
  { slug: 'cctv', label: 'CCTV Feeds', link: 'cctv', bg: 'bg-[#F1F5F9] border-[#CBD5E1]', category: 'Safety', subtitle: 'Gate cameras' },
  { slug: 'analytics', label: 'Analytics', link: 'analytics', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Campus', subtitle: 'Daily gate stats' },
  { slug: 'students', label: 'Directory', link: 'students', image: 'app icons/my studens.png', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Campus', subtitle: 'Student lookup' },
  { slug: 'announcements', label: 'Notices', link: 'announcements', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Campus', subtitle: 'Circulars' },
  { slug: 'leave', label: 'Apply Leave', link: 'leave', image: 'app icons/leave apply.png', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Campus', subtitle: 'Request & status' },
];

/* Front Office & Reception App defaults & catalog */
export const DEFAULT_FRONT_OFFICE_APP_MODULES: AppModuleItem[] = [
  { slug: 'admission-enquiry', label: 'Admission Enquiry', link: 'admission-enquiry', image: 'app icons/admissions.png', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'Desk', subtitle: 'Leads & follow-ups' },
  { slug: 'visitor-book', label: 'Visitor Book', link: 'visitor-book', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Desk', subtitle: 'Check-in & out' },
  { slug: 'phone-call-log', label: 'Phone Call Log', link: 'phone-call-log', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Desk', subtitle: 'Incoming & outgoing' },
  { slug: 'postal-receive', label: 'Postal Receive', link: 'postal-receive', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Postal', subtitle: 'Inward courier' },
  { slug: 'postal-dispatch', label: 'Postal Dispatch', link: 'postal-dispatch', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Postal', subtitle: 'Outward mail' },
  { slug: 'complaint-register', label: 'Complaints', link: 'complaint-register', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Desk', subtitle: 'Log & resolve' },
  { slug: 'front-office-setup', label: 'Office Setup', link: 'front-office-setup', bg: 'bg-[#F1F5F9] border-[#CBD5E1]', category: 'System', subtitle: 'Purposes & sources' },
];

export const FRONT_OFFICE_APP_CATALOG: AppModuleItem[] = [
  ...DEFAULT_FRONT_OFFICE_APP_MODULES,
  { slug: 'admissions', label: 'Admissions', link: 'admissions', image: 'app icons/admissions.png', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'Desk', subtitle: 'Registration list' },
  { slug: 'students', label: 'Students', link: 'students', image: 'app icons/my studens.png', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Desk', subtitle: 'Student directory' },
  { slug: 'gate-pass', label: 'Gate Pass', link: 'gate-pass', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Desk', subtitle: 'Issue & view' },
  { slug: 'announcements', label: 'Announcements', link: 'announcements', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Desk', subtitle: 'Broadcast notices' },
  { slug: 'messages', label: 'Messages', link: 'messages', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'Desk', subtitle: 'Direct inbox' },
];

/* Accountant / Finance Portal defaults & catalog */
export const DEFAULT_ACCOUNTANT_APP_MODULES: AppModuleItem[] = [
  { slug: 'collect-fee', label: 'Collect Fee', link: 'collect-fee', image: 'app icons/collect fee.png', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Finance', subtitle: 'Record new payment' },
  { slug: 'daily-collection', label: "Today's Collection", link: 'daily-collection', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Finance', subtitle: 'Daily paid report' },
  { slug: 'transactions', label: 'Transactions', link: 'transactions', image: 'app icons/transactions.png', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Finance', subtitle: 'Receipts & ledger' },
  { slug: 'installments', label: 'Installments', link: 'installments', image: 'app icons/installments.png', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Finance', subtitle: 'Due schedules' },
  { slug: 'fee-reminder', label: 'Fee Reminder', link: 'fee-reminder', image: 'app icons/fee remainder.png', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Finance', subtitle: 'Pending alerts' },
  { slug: 'salary', label: 'Staff Payroll', link: 'salary', image: 'app icons/my salary.png', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Payroll', subtitle: 'Salaries & slips' },
  { slug: 'fees', label: 'Fee Overview', link: 'fees', image: 'app icons/collect fee.png', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Finance', subtitle: 'Summary & dues' },
  { slug: 'reports', label: 'Finance Reports', link: 'reports', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'Reports', subtitle: 'Analytics & export' },
  { slug: 'payment-settings', label: 'Payment Setup', link: 'payment-settings', bg: 'bg-[#F1F5F9] border-[#CBD5E1]', category: 'System', subtitle: 'UPI & bank info' },
];

export const ACCOUNTANT_APP_CATALOG: AppModuleItem[] = [
  ...DEFAULT_ACCOUNTANT_APP_MODULES,
  { slug: 'students', label: 'Students', link: 'students', image: 'app icons/my studens.png', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Directory', subtitle: 'Student accounts' },
  { slug: 'announcements', label: 'Announcements', link: 'announcements', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'System', subtitle: 'Notices' },
  { slug: 'leave', label: 'Leave', link: 'leave', image: 'app icons/leave apply.png', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'System', subtitle: 'My leave' },
];

export const APP_MODULE_DEFAULTS: Record<AppModuleScope, AppModuleItem[]> = {
  student: DEFAULT_STUDENT_APP_MODULES,
  teacher: DEFAULT_TEACHER_APP_MODULES,
  admin: DEFAULT_ADMIN_APP_MODULES,
  super_admin: DEFAULT_SUPER_ADMIN_APP_MODULES,
  security: DEFAULT_SECURITY_APP_MODULES,
  front_office: DEFAULT_FRONT_OFFICE_APP_MODULES,
  accountant: DEFAULT_ACCOUNTANT_APP_MODULES,
};

export const APP_MODULE_CATALOG: Record<AppModuleScope, AppModuleItem[]> = {
  student: STUDENT_APP_CATALOG,
  teacher: TEACHER_APP_CATALOG,
  admin: ADMIN_APP_CATALOG,
  super_admin: [...ADMIN_APP_CATALOG],
  security: SECURITY_APP_CATALOG,
  front_office: FRONT_OFFICE_APP_CATALOG,
  accountant: ACCOUNTANT_APP_CATALOG,
};

export const APP_MODULE_SCOPE_LABELS: Record<AppModuleScope, string> = {
  student: 'Student App',
  teacher: 'Teacher App',
  admin: 'Admin App',
  super_admin: 'Super Admin App',
  security: 'Security App',
  front_office: 'Front Office App',
  accountant: 'Accountant App',
};
