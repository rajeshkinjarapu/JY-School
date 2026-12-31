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

export type AppModuleScope = 'student' | 'teacher' | 'admin' | 'super_admin';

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
  { slug: 'my-classes', label: 'My Classes', link: 'my-classes', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Academics', subtitle: 'Timetable & periods' },
  { slug: 'attendance', label: 'Attendance', link: 'attendance', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Academics', subtitle: 'Monthly progress' },
  { slug: 'homework', label: 'Homework', link: 'homework', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Academics', subtitle: 'Pending & completed' },
  { slug: 'syllabus', label: 'Syllabus', link: 'syllabus', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Academics', subtitle: 'Chapters & units' },
  { slug: 'exams', label: 'Exams & Results', link: 'exams', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Academics', subtitle: 'Marks & report card' },
  { slug: 'pay-fee', label: 'Pay Fee', link: 'pay-fee', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Finance', subtitle: 'Pay & receipt' },
  { slug: 'gallery', label: 'Gallery', link: 'gallery', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'School Life', subtitle: 'Events & photos' },
  { slug: 'message-teacher', label: 'Message to Teacher', link: 'message-teacher', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'School Life', subtitle: 'Feedback & queries' },
  { slug: 'ptm', label: 'PTM', link: 'ptm', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'School Life', subtitle: 'Parent-teacher meeting' },
];

export const STUDENT_APP_CATALOG: AppModuleItem[] = [
  ...DEFAULT_STUDENT_APP_MODULES,
  { slug: 'assignment', label: 'Assignment', link: 'assignment', bg: 'bg-[#F1F5F9] border-[#CBD5E1]', category: 'Academics', subtitle: 'Submissions' },
  { slug: 'transport', label: 'Transport', link: 'transport', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'School Life', subtitle: 'Bus & routes' },
  { slug: 'notices', label: 'Notice Board', link: 'notices', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'School Life', subtitle: 'Circulars' },
  { slug: 'id-card', label: 'ID Card', link: 'id-card', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'School Life', subtitle: 'Digital ID card' },
  { slug: 'leave', label: 'Apply Leave', link: 'leave', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'School Life', subtitle: 'Request & status' },
];

/* Teacher app home defaults */
export const DEFAULT_TEACHER_APP_MODULES: AppModuleItem[] = [
  { slug: 'mark-attendance', label: 'Mark Attendance', link: 'mark-attendance', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Daily', subtitle: 'Class attendance' },
  { slug: 'my-students', label: 'My Students', link: 'my-students', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Daily', subtitle: 'Class roster' },
  { slug: 'timetable', label: 'Timetable', link: 'timetable', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Daily', subtitle: 'Today periods' },
  { slug: 'homework', label: 'Homework', link: 'homework', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Academics', subtitle: 'Assign & review' },
  { slug: 'marks-entry', label: 'Marks Entry', link: 'marks-entry', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Academics', subtitle: 'Upload marks' },
  { slug: 'results', label: 'Results', link: 'results', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Academics', subtitle: 'Report cards' },
  { slug: 'question-papers', label: 'Question Papers', link: 'question-papers', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Academics', subtitle: 'MCQ & papers' },
  { slug: 'leave-apply', label: 'Leave Requests', link: 'leave-apply', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'Operations', subtitle: 'Apply & track' },
  { slug: 'announcements', label: 'Announcements', link: 'announcements', bg: 'bg-[#F1F5F9] border-[#CBD5E1]', category: 'Operations', subtitle: 'Circulars & alerts' },
];

export const TEACHER_APP_CATALOG: AppModuleItem[] = [
  ...DEFAULT_TEACHER_APP_MODULES,
  { slug: 'progress-card', label: 'Progress Card', link: 'progress-card', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Academics', subtitle: 'Student reports' },
  { slug: 'classes', label: 'Classes', link: 'classes', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Daily', subtitle: 'Sections & roster' },
  { slug: 'messages', label: 'Messages', link: 'messages', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'Operations', subtitle: 'Parent chats' },
  { slug: 'salary', label: 'My Salary', link: 'salary', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Operations', subtitle: 'Payslips & history' },
  { slug: 'talent-test', label: 'Talent Test', link: 'talent-test', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Academics', subtitle: 'Quiz & tests' },
  { slug: 'exams', label: 'Exams', link: 'exams', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Academics', subtitle: 'Exam schedules' },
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

export const APP_MODULE_DEFAULTS: Record<AppModuleScope, AppModuleItem[]> = {
  student: DEFAULT_STUDENT_APP_MODULES,
  teacher: DEFAULT_TEACHER_APP_MODULES,
  admin: DEFAULT_ADMIN_APP_MODULES,
  super_admin: DEFAULT_SUPER_ADMIN_APP_MODULES,
};

export const APP_MODULE_CATALOG: Record<AppModuleScope, AppModuleItem[]> = {
  student: STUDENT_APP_CATALOG,
  teacher: TEACHER_APP_CATALOG,
  admin: ADMIN_APP_CATALOG,
  super_admin: [...ADMIN_APP_CATALOG],
};

export const APP_MODULE_SCOPE_LABELS: Record<AppModuleScope, string> = {
  student: 'Student App',
  teacher: 'Teacher App',
  admin: 'Admin App',
  super_admin: 'Super Admin App',
};
