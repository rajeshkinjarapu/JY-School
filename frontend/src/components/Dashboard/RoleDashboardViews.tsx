import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarCheck, BookOpen, Wallet, Trophy, Calendar, Layers, Download,
  ClipboardList, BarChart3, Award, IdCard, CalendarPlus, MessageSquare,
  Users, CloudUpload, PenTool, FileCheck2, Megaphone, Clock, ChevronRight,
  School, CalendarDays, GraduationCap, FileText, X
} from 'lucide-react';
import api from '../../api/axios';
import { getPhotoUrl } from '../../utils/photo';
import { formatExamOptionLabel } from '../../utils/formatters';
import { LoadingSpinner } from '../UI/LoadingSpinner';
import { useModuleVisuals } from '../../contexts/GlobalVisualsContext';

/* ── Shared Architectural School Campus Illustration + Curved Gold Ribbon Banner ── */
export interface CampusHeroBannerProps {
  name: string;
  subtitle: string;
  photoUrl?: string | null;
  emoji?: string;
  headingPrefix?: string;
  hideAvatar?: boolean;
  titleRightBadge?: React.ReactNode;
  titleNoUppercase?: boolean;
}

export const CampusHeroBanner: React.FC<CampusHeroBannerProps> = ({
  name,
  subtitle,
  photoUrl,
  emoji = '👋',
  headingPrefix = 'Welcome,',
  hideAvatar = false,
  titleRightBadge,
  titleNoUppercase = false,
}) => {
  const resolvedPhoto = getPhotoUrl(photoUrl);
  const initials = (name || 'U')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="relative w-full overflow-hidden rounded-[1.25rem] bg-[#0B2A74] shadow-[0_10px_28px_-10px_rgba(11,42,116,0.38)] border border-blue-200/40 min-h-[140px] sm:min-h-[164px] flex items-center">
      {/* Right-side Sunny Architectural School Building Illustration */}
      <div className="hidden md:block absolute inset-y-0 right-0 w-[56%] overflow-hidden pointer-events-none select-none">
        <svg viewBox="0 0 720 260" preserveAspectRatio="xMidYMid slice" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="campusSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor="#BAE6FD" />
              <stop offset="100%" stopColor="#F0F9FF" />
            </linearGradient>
            <linearGradient id="campusLawnGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4ADE80" />
              <stop offset="100%" stopColor="#16A34A" />
            </linearGradient>
          </defs>
          {/* Sky & Soft Clouds */}
          <rect width="720" height="260" fill="url(#campusSkyGrad)" />
          <ellipse cx="420" cy="48" rx="68" ry="18" fill="#FFFFFF" opacity="0.72" />
          <ellipse cx="610" cy="38" rx="52" ry="14" fill="#FFFFFF" opacity="0.65" />

          {/* Manicured Lawn */}
          <rect y="198" width="720" height="62" fill="url(#campusLawnGrad)" />
          <rect y="194" width="720" height="6" fill="#E2E8F0" />

          {/* Lush Framing Trees */}
          <circle cx="145" cy="158" r="46" fill="#15803D" />
          <circle cx="170" cy="144" r="34" fill="#22C55E" />
          <circle cx="650" cy="152" r="52" fill="#15803D" />
          <circle cx="615" cy="142" r="38" fill="#22C55E" />

          {/* Main 2-Story School Building (Cream & Sandstone) */}
          <rect x="200" y="96" width="380" height="102" rx="4" fill="#FEF3C7" stroke="#E5D3B3" strokeWidth="1.5" />
          <rect x="200" y="92" width="380" height="8" fill="#B45309" />
          {/* Left & Right Wing Windows */}
          {[218, 250, 282, 474, 506, 538].map((wx) => (
            <g key={wx}>
              <rect x={wx} y="112" width="22" height="26" rx="2" fill="#1E3A8A" opacity="0.82" />
              <rect x={wx} y="152" width="22" height="28" rx="2" fill="#1E3A8A" opacity="0.82" />
              <rect x={wx + 2} y="114" width="18" height="22" rx="1" fill="#93C5FD" opacity="0.55" />
              <rect x={wx + 2} y="154" width="18" height="24" rx="1" fill="#93C5FD" opacity="0.55" />
            </g>
          ))}

          {/* Central Classical Portico & Pediment */}
          <polygon points="325,92 390,58 455,92" fill="#FFFBEB" stroke="#D97706" strokeWidth="2.5" />
          <rect x="330" y="92" width="120" height="106" fill="#FFFBEB" stroke="#E5D3B3" strokeWidth="1.5" />
          {/* Columns */}
          {[338, 360, 412, 434].map((cx) => (
            <rect key={cx} x={cx} y="96" width="8" height="102" fill="#FDE68A" />
          ))}
          {/* Central Glass Entrance */}
          <rect x="372" y="138" width="36" height="60" rx="3" fill="#0C4A6E" />
          <rect x="376" y="142" width="28" height="54" rx="2" fill="#7DD3FC" opacity="0.6" />
          {/* Walkway */}
          <polygon points="366,198 414,198 438,260 342,260" fill="#F1F5F9" />
        </svg>
      </div>

      {/* Royal Blue Left Gradient + Curved Gold Ribbon Transition */}
      <svg
        viewBox="0 0 1200 220"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="heroRoyalGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#081E59" />
            <stop offset="65%" stopColor="#123A98" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id="heroGoldCurve" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#EAB308" />
            <stop offset="50%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#FDE047" />
          </linearGradient>
        </defs>
        {/* Mobile covers full width cleanly; desktop sweeps smoothly into campus graphic */}
        <path
          d="M0,0 L800,0 C745,75 680,155 595,220 L0,220 Z"
          className="hidden md:block"
          fill="url(#heroRoyalGrad)"
        />
        <path
          d="M800,0 C745,75 680,155 595,220 L622,220 C705,155 765,75 816,0 Z"
          className="hidden md:block"
          fill="url(#heroGoldCurve)"
        />
        <rect width="1200" height="220" className="md:hidden" fill="url(#heroRoyalGrad)" />
      </svg>

      {/* Foreground Identity Content */}
      <div className="relative z-10 px-5 sm:px-7 py-4 sm:py-5 flex items-center gap-4 sm:gap-5 w-full md:w-[68%]">
        {!hideAvatar && (
          <div className="w-16 h-16 sm:w-[5.25rem] sm:h-[5.25rem] rounded-full border-[3px] border-white bg-white shadow-lg overflow-hidden shrink-0 flex items-center justify-center">
            {resolvedPhoto ? (
              <img
                src={resolvedPhoto}
                alt={name}
                className="w-full h-full object-cover object-top"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
              />
            ) : null}
            <span className={`text-lg sm:text-2xl font-black text-[#0B2A74] ${resolvedPhoto ? 'hidden' : ''}`}>
              {initials}
            </span>
          </div>
        )}

        <div className="min-w-0 flex-1 text-white">
          {headingPrefix && (
            <p className="text-xs sm:text-sm font-bold text-blue-100/95 leading-tight">{headingPrefix}</p>
          )}
          <h1 className={`text-lg sm:text-[1.65rem] font-black tracking-tight ${titleNoUppercase ? '' : 'uppercase'} leading-tight truncate mt-0.5 flex items-center gap-2.5`}>
            <span className="truncate">{name || 'User'}</span>
            {titleRightBadge || (emoji ? <span className="text-lg sm:text-2xl shrink-0">{emoji}</span> : null)}
          </h1>
          <p className="text-[11px] sm:text-xs font-semibold text-blue-100/90 mt-1.5 truncate">
            {subtitle}
          </p>
        </div>
      </div>
    </div>
  );
};

/* ── Shared Pastel KPI Card (Matches Exact Reference Cards) ── */
export interface PastelKpiProps {
  label: string;
  value: React.ReactNode;
  subLabel?: string;
  icon: React.FC<{ className?: string }>;
  cardCls: string;
  iconWrapCls: string;
  valueCls: string;
  onClick?: () => void;
}

export const PastelKpiCard: React.FC<PastelKpiProps> = ({
  label,
  value,
  subLabel,
  icon: Icon,
  cardCls,
  iconWrapCls,
  valueCls,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full text-left rounded-2xl border px-4 py-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center gap-3.5 cursor-pointer ${cardCls}`}
  >
    <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shrink-0 ${iconWrapCls}`}>
      <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
    </div>
    <div className="min-w-0 flex-1">
      <p className="text-[11px] sm:text-xs font-bold text-slate-600 truncate">{label}</p>
      <div className="flex items-baseline gap-1.5 flex-wrap mt-0.5">
        <span className={`text-lg sm:text-[1.35rem] font-black leading-none ${valueCls}`}>{value}</span>
        {subLabel && <span className="text-[11px] font-bold text-slate-600 leading-none">{subLabel}</span>}
      </div>
    </div>
  </button>
);

/* ── Shared Quick Action White Tile ── */
interface ShortcutTileProps {
  visualKey: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  iconColorCls: string;
  onClick: () => void;
  customUrl?: string;
}

const ActionShortcutTile: React.FC<ShortcutTileProps> = ({
  label,
  icon: Icon,
  iconColorCls,
  onClick,
  customUrl,
}) => {
  if (customUrl) {
    return (
      <button
        type="button"
        title={label}
        onClick={onClick}
        className="group relative overflow-hidden w-full bg-white border border-slate-200/85 hover:border-blue-300 rounded-2xl shadow-[0_4px_14px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_24px_-8px_rgba(12,46,122,0.16)] hover:-translate-y-0.5 transition-all min-h-[104px] sm:min-h-[116px] cursor-pointer"
      >
        <img
          src={customUrl}
          alt={label}
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full bg-white hover:bg-blue-50/35 border border-slate-200/85 hover:border-blue-300 rounded-2xl px-3 py-4 sm:py-5 shadow-[0_4px_14px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_24px_-8px_rgba(12,46,122,0.16)] hover:-translate-y-0.5 transition-all flex flex-col items-center justify-center gap-2.5 text-center cursor-pointer group"
    >
      <div className={`transition-transform duration-200 group-hover:scale-110 ${iconColorCls}`}>
        <Icon className="w-7 h-7 sm:w-8 sm:h-8" />
      </div>
      <span className="text-xs sm:text-[13px] font-extrabold text-slate-800 tracking-tight leading-tight">
        {label}
      </span>
    </button>
  );
};

/* ═════════════════════════════════════════════════════════════════════════════
   1. STUDENT EXECUTIVE DASHBOARD (Exact Match to Student Reference Mockup)
═════════════════════════════════════════════════════════════════════════════ */
export const StudentExecutiveDashboard: React.FC<{ data: any; user: any }> = ({ data, user }) => {
  const navigate = useNavigate();
  const { getCustomUrl } = useModuleVisuals('student-dashboard');
  const student = data?.student || {};
  const displayName = student?.user?.name || user?.name || 'Student';
  const photoUrl = student?.user?.photoUrl || user?.photoUrl;
  const className = student?.class?.name || 'N/A';
  const section = student?.class?.section || 'A';
  const studentCode = student?.rollNo || student?.admissionNo || 'N/A';

  const attPct = Number(data?.attendancePercentage ?? 0);
  const hwPendingCount = Array.isArray(data?.recentHomework) ? data.recentHomework.length : 0;
  const totalDue = Number(data?.feeStatus?.totalDue || 0);
  const totalPaid = Number(data?.feeStatus?.totalPaid || 0);
  const pendingFeeAmount = Math.max(0, totalDue - totalPaid);

  const latestMark = Array.isArray(data?.recentMarks) && data.recentMarks.length > 0 ? data.recentMarks[0] : null;
  const latestPct = latestMark && Number(latestMark.maxMarks) > 0
    ? Math.round((Number(latestMark.marksObtained) / Number(latestMark.maxMarks)) * 100)
    : null;

  const studentShortcuts: Array<ShortcutTileProps> = [
    { visualKey: 'timetable', label: 'Timetable', icon: Calendar, iconColorCls: 'text-blue-600', onClick: () => navigate('/timetable') },
    { visualKey: 'syllabus', label: 'Syllabus', icon: Layers, iconColorCls: 'text-amber-500', onClick: () => navigate('/exams') },
    { visualKey: 'study-material', label: 'Study Material', icon: Download, iconColorCls: 'text-emerald-600', onClick: () => navigate('/homework') },
    { visualKey: 'class-test', label: 'Class Test', icon: ClipboardList, iconColorCls: 'text-purple-600', onClick: () => navigate('/competitive-exams') },
    { visualKey: 'results', label: 'Results', icon: BarChart3, iconColorCls: 'text-sky-600', onClick: () => navigate('/exams') },
    { visualKey: 'progress-card', label: 'Progress Card', icon: Award, iconColorCls: 'text-rose-600', onClick: () => navigate('/exams') },
    { visualKey: 'gatepass', label: 'Gatepass', icon: IdCard, iconColorCls: 'text-blue-500', onClick: () => navigate('/leave/gate-pass') },
    { visualKey: 'apply-leave', label: 'Apply Leave', icon: CalendarPlus, iconColorCls: 'text-amber-600', onClick: () => navigate('/leave') },
    { visualKey: 'message-teacher', label: 'Message to Teacher', icon: MessageSquare, iconColorCls: 'text-pink-600', onClick: () => navigate('/messages') },
    { visualKey: 'ptm-notices', label: 'PTM & Notices', icon: Users, iconColorCls: 'text-indigo-600', onClick: () => navigate('/announcements') },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Row 1: Curved Royal-Blue & Gold Welcome Hero Banner */}
      <CampusHeroBanner
        name={displayName}
        subtitle={`Class: ${className}  |  Section: ${section}  |  Student ID: ${studentCode}`}
        photoUrl={photoUrl}
        emoji="👋"
      />

      {/* Row 2: 4 Pastel KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <PastelKpiCard
          label="Attendance"
          value={`${attPct}%`}
          icon={CalendarCheck}
          cardCls="bg-[#ECFDF5] border-[#BBF7D0]"
          iconWrapCls="bg-[#D1FAE5] text-emerald-700"
          valueCls="text-emerald-700"
          onClick={() => navigate('/attendance')}
        />
        <PastelKpiCard
          label="Homework"
          value={hwPendingCount}
          subLabel={hwPendingCount === 1 ? 'Active' : 'Pending'}
          icon={BookOpen}
          cardCls="bg-[#FFF7ED] border-[#FED7AA]"
          iconWrapCls="bg-[#FFEDD5] text-orange-600"
          valueCls="text-rose-600"
          onClick={() => navigate('/homework')}
        />
        <PastelKpiCard
          label="Fees"
          value={pendingFeeAmount > 0 ? `₹ ${pendingFeeAmount.toLocaleString('en-IN')}` : 'Paid ✓'}
          subLabel={pendingFeeAmount > 0 ? 'Pending' : 'Cleared'}
          icon={Wallet}
          cardCls="bg-[#EFF6FF] border-[#BFDBFE]"
          iconWrapCls="bg-[#DBEAFE] text-sky-600"
          valueCls={pendingFeeAmount > 0 ? 'text-rose-600' : 'text-emerald-700'}
          onClick={() => navigate('/profile')}
        />
        <PastelKpiCard
          label="Last Exam"
          value={latestPct !== null ? `${latestPct}%` : 'No Exams'}
          subLabel={latestMark?.grade ? `Grade ${latestMark.grade}` : latestMark?.examName || undefined}
          icon={Trophy}
          cardCls="bg-[#F5F3FF] border-[#DDD6FE]"
          iconWrapCls="bg-[#EDE9FE] text-violet-700"
          valueCls="text-violet-800"
          onClick={() => navigate('/exams')}
        />
      </div>

      {/* Row 3: 5x2 Quick Module Action Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {studentShortcuts.map((item) => (
          <ActionShortcutTile
            key={item.label}
            {...item}
            customUrl={getCustomUrl(item.visualKey)}
          />
        ))}
      </div>

      {/* Row 4 (Below the Fold): Today's Classes + Admit Cards / Notices */}
      {(data?.timetableToday?.length > 0 || data?.announcements?.length > 0 || data?.admitCards?.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
          {data?.timetableToday?.length > 0 && (
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/85 p-4 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-blue-600" /> Today&apos;s Classes
                </h3>
                <Link to="/timetable" className="text-xs font-extrabold text-blue-600 hover:underline flex items-center gap-0.5">
                  Full Timetable <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {data.timetableToday.slice(0, 4).map((slot: any, idx: number) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 font-bold shrink-0">
                      {slot.startTime} – {slot.endTime}
                    </span>
                    <span className="font-bold text-slate-800 truncate flex-1">{slot.subject?.name || 'Subject'}</span>
                    <span className="text-[11px] font-semibold text-slate-500 shrink-0">{slot.teacher?.user?.name || ''}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(data?.announcements?.length > 0 || data?.admitCards?.length > 0) && (
            <div className={`${data?.timetableToday?.length > 0 ? 'lg:col-span-6' : 'lg:col-span-12'} bg-white rounded-2xl border border-slate-200/85 p-4 shadow-xs`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-amber-500" /> Recent Notices &amp; Admit Cards
                </h3>
                <Link to="/announcements" className="text-xs font-extrabold text-blue-600 hover:underline flex items-center gap-0.5">
                  View All <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="space-y-2">
                {(data.admitCards || []).slice(0, 2).map((exam: any) => (
                  <button
                    key={exam.id}
                    type="button"
                    onClick={() => navigate(`/admit-card-view/${exam.id}`)}
                    className="w-full p-2.5 rounded-xl bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-left cursor-pointer transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span className="text-xs font-bold text-slate-800 truncate">Admit Card Ready: {exam.name}</span>
                    </div>
                    <span className="text-[11px] font-extrabold text-emerald-700 shrink-0">Download &rarr;</span>
                  </button>
                ))}
                {(data.announcements || []).slice(0, 3).map((a: any) => (
                  <div key={a.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 truncate">{a.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">{a.content}</p>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                      {new Date(a.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ═════════════════════════════════════════════════════════════════════════════
   2. TEACHER EXECUTIVE DASHBOARD (Exact Match to Teacher Reference Mockup)
═════════════════════════════════════════════════════════════════════════════ */
export const TeacherExecutiveDashboard: React.FC<{ data: any; user: any }> = ({ data, user }) => {
  const navigate = useNavigate();
  const { getCustomUrl } = useModuleVisuals('teacher-dashboard');
  const [showMarksModal, setShowMarksModal] = useState(false);
  const [exams, setExams] = useState<any[]>([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [loadingExams, setLoadingExams] = useState(false);

  const profile = data?.teacherProfile || {};
  const displayName = profile?.name || user?.name || 'Teacher';
  const photoUrl = profile?.photoUrl || user?.photoUrl;
  const teacherCode = profile?.employeeId || 'N/A';
  const subjectTitle =
    profile?.specialization ||
    (Array.isArray(data?.assignedClasses) && data.assignedClasses[0]?.subjectName) ||
    profile?.qualification ||
    'Faculty';

  const totalStudents = Number(data?.totalStudents ?? 0);
  const assignedClassesCount = Array.isArray(data?.assignedClasses) ? data.assignedClasses.length : 0;
  const timetableToday = Array.isArray(data?.timetableToday) ? data.timetableToday : [];
  const todayAttRate = Number(data?.todayAttendanceSummary?.rate ?? 0);
  const announcements = Array.isArray(data?.announcements) ? data.announcements : [];

  const handleOpenMarksModal = async () => {
    setShowMarksModal(true);
    setLoadingExams(true);
    try {
      const res = await api.get('/api/exams');
      setExams(res.data?.data || res.data || []);
    } catch {
      // ignore quietly
    } finally {
      setLoadingExams(false);
    }
  };

  const selectedExam = exams.find((e) => e.id === selectedExamId);

  const handleGoToMarks = () => {
    if (selectedExamId && selectedClassId) {
      setShowMarksModal(false);
      navigate(`/exams/${selectedExamId}/entry?classId=${selectedClassId}`);
    }
  };

  const teacherShortcuts: Array<ShortcutTileProps> = [
    { visualKey: 'mark-attendance', label: 'Mark Attendance', icon: CalendarCheck, iconColorCls: 'text-blue-600', onClick: () => navigate('/attendance') },
    { visualKey: 'add-homework', label: 'Add Homework', icon: BookOpen, iconColorCls: 'text-amber-500', onClick: () => navigate('/homework/create') },
    { visualKey: 'upload-material', label: 'Upload Material', icon: CloudUpload, iconColorCls: 'text-purple-600', onClick: () => navigate('/homework') },
    { visualKey: 'syllabus', label: 'Syllabus', icon: Layers, iconColorCls: 'text-emerald-600', onClick: () => navigate('/competitive-exams') },
    { visualKey: 'class-test', label: 'Class Test', icon: FileCheck2, iconColorCls: 'text-rose-600', onClick: () => navigate('/competitive-exams') },
    { visualKey: 'marks-entry', label: 'Marks Entry', icon: BarChart3, iconColorCls: 'text-sky-600', onClick: handleOpenMarksModal },
    { visualKey: 'timetable', label: 'Timetable', icon: Calendar, iconColorCls: 'text-indigo-600', onClick: () => navigate('/timetable') },
    { visualKey: 'leave-request', label: 'Leave Request', icon: CalendarPlus, iconColorCls: 'text-blue-500', onClick: () => navigate('/leave') },
    { visualKey: 'my-students', label: 'My Students', icon: Users, iconColorCls: 'text-pink-600', onClick: () => navigate('/teachers/students') },
  ];

  const formatNoticeAge = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const mins = Math.max(1, Math.floor(diffMs / 60000));
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
    const days = Math.floor(hrs / 24);
    return `${days} day${days === 1 ? '' : 's'} ago`;
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Row 1: Curved Royal-Blue & Gold Welcome Hero Banner */}
      <CampusHeroBanner
        name={displayName}
        subtitle={`Teacher ID : ${teacherCode}  |  Subject : ${subjectTitle}`}
        photoUrl={photoUrl}
        emoji=""
      />

      {/* Row 2: 4 Pastel KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <PastelKpiCard
          label="My Students"
          value={totalStudents}
          icon={Users}
          cardCls="bg-[#EFF6FF] border-[#BFDBFE]"
          iconWrapCls="bg-[#DBEAFE] text-blue-600"
          valueCls="text-slate-900"
          onClick={() => navigate('/teachers/students')}
        />
        <PastelKpiCard
          label="Assigned Classes"
          value={assignedClassesCount}
          icon={BookOpen}
          cardCls="bg-[#ECFDF5] border-[#BBF7D0]"
          iconWrapCls="bg-[#D1FAE5] text-emerald-700"
          valueCls="text-slate-900"
          onClick={() => navigate('/teachers/classes')}
        />
        <PastelKpiCard
          label="Today's Classes"
          value={timetableToday.length}
          icon={CalendarDays}
          cardCls="bg-[#FFF7ED] border-[#FED7AA]"
          iconWrapCls="bg-[#FFEDD5] text-orange-600"
          valueCls="text-slate-900"
          onClick={() => navigate('/timetable')}
        />
        <PastelKpiCard
          label="Attendance (Today)"
          value={`${todayAttRate}%`}
          icon={GraduationCap}
          cardCls="bg-[#F5F3FF] border-[#DDD6FE]"
          iconWrapCls="bg-[#EDE9FE] text-violet-700"
          valueCls="text-slate-900"
          onClick={() => navigate('/attendance')}
        />
      </div>

      {/* Row 3: Split 3x3 Quick Grid (Left) + Today's Timetable & Recent Notices (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left 7 Cols: 3x3 Quick Action Grid */}
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {teacherShortcuts.map((item) => (
            <ActionShortcutTile
              key={item.label}
              {...item}
              customUrl={getCustomUrl(item.visualKey)}
            />
          ))}
        </div>

        {/* Right 5 Cols: Stacked Today's Timetable & Recent Notices */}
        <div className="lg:col-span-5 space-y-4">
          {/* Today's Timetable Card */}
          <div className="bg-white rounded-2xl border border-slate-200/85 p-4 sm:p-5 shadow-[0_4px_14px_-4px_rgba(15,23,42,0.06)]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-600" /> Today&apos;s Timetable
              </h3>
              <Link to="/timetable" className="text-xs font-extrabold text-blue-600 hover:underline flex items-center gap-0.5">
                Full Week <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {timetableToday.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {timetableToday.slice(0, 5).map((slot: any, idx: number) => (
                  <div key={idx} className="py-2.5 flex items-center gap-3 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 font-bold whitespace-nowrap shrink-0">
                      {slot.startTime} – {slot.endTime}
                    </span>
                    <span className="font-bold text-slate-800 truncate">
                      {slot.class?.name || 'Class'}{slot.class?.section ? ` – ${slot.class.section}` : ''}{' '}
                      <span className="text-slate-500 font-semibold">({slot.subject?.name || 'Subject'})</span>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center text-xs font-semibold text-slate-400">
                <Clock className="w-6 h-6 mx-auto mb-1.5 text-slate-300" />
                No classes scheduled for today.
              </div>
            )}
          </div>

          {/* Recent Notices Card */}
          <div className="bg-white rounded-2xl border border-slate-200/85 p-4 sm:p-5 shadow-[0_4px_14px_-4px_rgba(15,23,42,0.06)]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-amber-500" /> Recent Notices
              </h3>
              <Link to="/announcements" className="text-xs font-extrabold text-blue-600 hover:underline flex items-center gap-0.5">
                View All <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {announcements.length > 0 ? (
              <div className="space-y-2.5">
                {announcements.slice(0, 3).map((a: any, i: number) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => navigate('/announcements')}
                    className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50/75 hover:bg-blue-50/50 border border-slate-100 text-left transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        i % 2 === 0 ? 'bg-pink-50 text-pink-600 border border-pink-200/70' : 'bg-emerald-50 text-emerald-600 border border-emerald-200/70'
                      }`}>
                        <School className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-bold text-slate-800 truncate">{a.title}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                      {formatNoticeAge(a.createdAt)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="py-5 text-center text-xs font-semibold text-slate-400">
                No active notices right now.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Exam & Class Selection Modal for Marks Entry */}
      {showMarksModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-200/70 backdrop-blur-xs">
          <div className="absolute inset-0" onClick={() => setShowMarksModal(false)} />
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 relative z-10 border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <PenTool className="w-5 h-5 text-blue-600" /> Select Exam &amp; Class
              </h3>
              <button
                type="button"
                onClick={() => setShowMarksModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loadingExams ? (
              <div className="py-8 flex justify-center"><LoadingSpinner size="md" /></div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Exam</label>
                  <select
                    value={selectedExamId}
                    onChange={(e) => { setSelectedExamId(e.target.value); setSelectedClassId(''); }}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-semibold text-sm"
                  >
                    <option value="">-- Choose Exam --</option>
                    {exams.map((e) => (
                      <option key={e.id} value={e.id}>{formatExamOptionLabel(e.name)}</option>
                    ))}
                  </select>
                </div>

                {selectedExam && (
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Class</label>
                    <select
                      value={selectedClassId}
                      onChange={(e) => setSelectedClassId(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-semibold text-sm"
                    >
                      <option value="">-- Choose Class --</option>
                      {(selectedExam.classes || []).map((c: any) => (
                        <option key={c.id} value={c.id}>{c.name}-{c.section}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowMarksModal(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleGoToMarks}
                    disabled={!selectedExamId || !selectedClassId}
                    className="px-5 py-2 bg-[#0C2E7A] hover:bg-[#072268] text-white text-xs font-extrabold rounded-xl disabled:opacity-50 cursor-pointer"
                  >
                    Enter Marks
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
