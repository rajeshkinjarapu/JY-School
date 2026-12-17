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

export type AppModuleScope = 'student' | 'teacher' | 'admin';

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

/* Student app home — Image-2 exact 9 tiles */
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

/* Extra student options admins can pin */
export const STUDENT_APP_CATALOG: AppModuleItem[] = [
  ...DEFAULT_STUDENT_APP_MODULES,
  { slug: 'assignment', label: 'Assignment', link: 'assignment', bg: 'bg-[#F1F5F9] border-[#CBD5E1]', category: 'Academics', subtitle: 'Submissions' },
  { slug: 'transport', label: 'Transport', link: 'transport', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'School Life', subtitle: 'Bus & routes' },
  { slug: 'notices', label: 'Notice Board', link: 'notices', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'School Life', subtitle: 'Circulars' },
  { slug: 'id-card', label: 'ID Card', link: 'id-card', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'School Life', subtitle: 'Download ID' },
  { slug: 'leave', label: 'Apply Leave', link: 'leave', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'School Life', subtitle: 'Request & status' },
];

/* Teacher app home defaults */
export const DEFAULT_TEACHER_APP_MODULES: AppModuleItem[] = [
  { slug: 'mark-attendance', label: 'Mark Attendance', link: 'mark-attendance', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Daily', subtitle: 'Class attendance' },
  { slug: 'my-students', label: "My Students", link: 'my-students', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Daily', subtitle: 'Class roster' },
  { slug: 'timetable', label: 'Timetable', link: 'timetable', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Daily', subtitle: 'Today periods' },
  { slug: 'homework', label: 'Homework', link: 'homework', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Academics', subtitle: 'Assign & grade' },
  { slug: 'marks-entry', label: 'Marks Entry', link: 'marks-entry', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Academics', subtitle: 'Upload marks' },
  { slug: 'results', label: 'Results', link: 'results', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Academics', subtitle: 'Report cards' },
  { slug: 'question-papers', label: 'Question Papers', link: 'question-papers', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Academics', subtitle: 'MCQ generator' },
  { slug: 'leave-apply', label: 'Apply Leave', link: 'leave-apply', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'More', subtitle: 'Request leave' },
  { slug: 'announcements', label: 'Announcements', link: 'announcements', bg: 'bg-[#F1F5F9] border-[#CBD5E1]', category: 'More', subtitle: 'Notices' },
];

/* Admin app home defaults */
export const DEFAULT_ADMIN_APP_MODULES: AppModuleItem[] = [
  { slug: 'students', label: 'Students', link: 'students', bg: 'bg-[#EAF1FF] border-[#D6E4FF]', category: 'Management', subtitle: 'Directory' },
  { slug: 'teachers', label: 'Teachers', link: 'teachers', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Management', subtitle: 'Faculty' },
  { slug: 'attendance', label: 'Attendance', link: 'attendance', bg: 'bg-[#EAFBF0] border-[#C4F1D4]', category: 'Management', subtitle: 'Overview' },
  { slug: 'fees', label: 'Fees', link: 'fees', bg: 'bg-[#E9F6FF] border-[#BFE4FF]', category: 'Finance', subtitle: 'Collection' },
  { slug: 'exams', label: 'Examinations', link: 'exams', bg: 'bg-[#FFF0F2] border-[#FFD3DB]', category: 'Academics', subtitle: 'Results' },
  { slug: 'timetable', label: 'Timetable', link: 'timetable', bg: 'bg-[#FFF6E5] border-[#FDE2B0]', category: 'Academics', subtitle: 'Schedule' },
  { slug: 'transport', label: 'Transport', link: 'transport', bg: 'bg-[#EEF2FF] border-[#CFD9FF]', category: 'Operations', subtitle: 'Routes & buses' },
  { slug: 'announcements', label: 'Announcements', link: 'announcements', bg: 'bg-[#F1F5F9] border-[#CBD5E1]', category: 'Operations', subtitle: 'Broadcast' },
  { slug: 'reports', label: 'Reports', link: 'reports', bg: 'bg-[#F3EEFF] border-[#DFD2FF]', category: 'Operations', subtitle: 'Analytics' },
];

export const APP_MODULE_DEFAULTS: Record<AppModuleScope, AppModuleItem[]> = {
  student: DEFAULT_STUDENT_APP_MODULES,
  teacher: DEFAULT_TEACHER_APP_MODULES,
  admin: DEFAULT_ADMIN_APP_MODULES,
};

export const APP_MODULE_CATALOG: Record<AppModuleScope, AppModuleItem[]> = {
  student: STUDENT_APP_CATALOG,
  teacher: [...DEFAULT_TEACHER_APP_MODULES],
  admin: [...DEFAULT_ADMIN_APP_MODULES],
};

export const APP_MODULE_SCOPE_LABELS: Record<AppModuleScope, string> = {
  student: 'Student App',
  teacher: 'Teacher App',
  admin: 'Admin App',
};
