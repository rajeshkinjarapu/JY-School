export interface ExamHubCardMeta {
  key: string;
  label: string;
  sub: string;
  badgeText: string;
  bgGradient: string;
  borderClass: string;
  accentColor: string;
}

export interface ExamHubCardCustomItem {
  key: string;
  customImageUrl: string;
  showBadge?: boolean;
}

export const EXAM_HUB_CARDS_META: ExamHubCardMeta[] = [
  {
    key: 'exam-streams',
    label: 'Exam Streams',
    sub: 'JEE, Board, Navodaya, FA & SA',
    badgeText: 'EXAMS',
    bgGradient: 'bg-gradient-to-br from-[#F2EDFF] via-[#EDE9FE] to-[#DDD6FE]',
    borderClass: 'border-[#D8CEF6]',
    accentColor: '#4F46E5',
  },
  {
    key: 'admit-card',
    label: 'Admit Card',
    sub: 'Generate & print hall tickets',
    badgeText: 'HALL TICKETS',
    bgGradient: 'bg-gradient-to-br from-[#FFF8EB] via-[#FFEDD5] to-[#FED7AA]/75',
    borderClass: 'border-amber-200/80',
    accentColor: '#EA580C',
  },
  {
    key: 'hall-allocation',
    label: 'Exam Hall Allocation',
    sub: 'Rooms, seating & invigilator duties',
    badgeText: 'SEATING PLAN',
    bgGradient: 'bg-gradient-to-br from-[#EEF2FF] via-[#E0E7FF] to-[#C7D2FE]/70',
    borderClass: 'border-indigo-200/80',
    accentColor: '#0E2666',
  },
  {
    key: 'question-papers',
    label: 'Question Papers',
    sub: 'Manage papers & answer keys',
    badgeText: 'REPOSITORY',
    bgGradient: 'bg-gradient-to-br from-[#ECFEFF] via-[#E0F7FA] to-[#CFFAFE]',
    borderClass: 'border-cyan-200/80',
    accentColor: '#0284C7',
  },
  {
    key: 'marks-upload',
    label: 'Marks Upload',
    sub: 'Enter grid marks or upload Excel',
    badgeText: 'GRADEBOOK',
    bgGradient: 'bg-gradient-to-br from-[#ECFDF5] via-[#D1FAE5] to-[#A7F3D0]/70',
    borderClass: 'border-emerald-200/80',
    accentColor: '#059669',
  },
  {
    key: 'results-ranks',
    label: 'Results & Ranks',
    sub: 'Class merit lists & grade sheets',
    badgeText: 'MERIT LIST',
    bgGradient: 'bg-gradient-to-br from-[#EFF6FF] via-[#DBEAFE] to-[#BFDBFE]/80',
    borderClass: 'border-blue-200/80',
    accentColor: '#2563EB',
  },
  {
    key: 'progress-card',
    label: 'Progress Card',
    sub: 'Detailed A4 & JEE report cards',
    badgeText: 'REPORTS',
    bgGradient: 'bg-gradient-to-br from-[#FFF1F2] via-[#FFE4E6] to-[#FECDD3]/80',
    borderClass: 'border-rose-200/80',
    accentColor: '#E11D48',
  },
  {
    key: 'send-marks-sms',
    label: 'Send Marks SMS',
    sub: 'Dispatch DLT marks alerts to parents',
    badgeText: 'PARENT SMS',
    bgGradient: 'bg-gradient-to-br from-[#FDF2F8] via-[#FCE7F3] to-[#FBCFE8]/80',
    borderClass: 'border-pink-200/80',
    accentColor: '#DB2777',
  },
  {
    key: 'status-overview',
    label: 'Status Overview',
    sub: 'Track class-wise marks completion',
    badgeText: 'LIVE TRACKER',
    bgGradient: 'bg-gradient-to-br from-[#F5F3FF] via-[#EDE9FE] to-[#DDD6FE]',
    borderClass: 'border-violet-200/80',
    accentColor: '#6D28D9',
  },
  {
    key: 'exam-settings',
    label: 'Exam Settings',
    sub: 'Branding, grading scales & rules',
    badgeText: 'CONFIG',
    bgGradient: 'bg-gradient-to-br from-[#F0FDFA] via-[#CCFBF1] to-[#99F6E4]/60',
    borderClass: 'border-teal-200/80',
    accentColor: '#0F766E',
  },
];
