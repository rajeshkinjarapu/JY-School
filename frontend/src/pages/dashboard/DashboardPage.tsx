import React, { useEffect, useRef, useState } from 'react';
import { formatExamOptionLabel } from '../../utils/formatters';
import { createPortal } from 'react-dom';
import { useAuth } from '../../hooks/useAuth';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar } from '../../components/UI/Avatar';
import api from '../../api/axios';
import { SCHOOL_NAME, SCHOOL_SHORT_NAME } from '../../config/branding';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { AccountantDashboard } from './AccountantDashboard';
import { TransportDashboard } from '../transport/TransportDashboard';
import {
  StudentExecutiveDashboard,
  TeacherExecutiveDashboard,
} from '../../components/Dashboard/RoleDashboardViews';
import { useQuery } from '@tanstack/react-query';
import {
  Users, GraduationCap, School, Wallet, CalendarDays, CalendarCheck,
  FileText, Award, ArrowUpRight, Clock, Activity,
  PieChart as PieChartIcon, TrendingUp, BarChart3,
  BookOpen, CheckCircle2, XCircle, Megaphone, Star, Check,
  ChevronRight, Zap, Target, BookMarked, UserCheck, PenTool, CreditCard, Key, UserPlus, Sparkles, User,
  Bus, BedDouble, Settings, LayoutGrid, BellRing, ClipboardList
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, BarChart, Bar, Legend
} from 'recharts';
import { getPhotoUrl } from '../../utils/photo';
import { useAcademicYear } from '../../contexts/AcademicYearContext';

/* ─────────────────────────────────────────────────────────── */
export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.role === 'GROUP_CHAIRMAN') {
      navigate('/chairman', { replace: true });
    } else if (user?.role === 'SECURITY') {
      navigate('/gate-pass', { replace: true });
    }
  }, [user, navigate]);

  const roleMap: Record<string, string> = {
    super_admin: 'admin',
    admin: 'admin',
    teacher: 'teacher',
    student: 'student',
    parent: 'parent',
    accountant: 'accountant',
  };

  const endpoint = roleMap[user?.role?.toLowerCase() || ''] || 'admin';
  const { selectedYear } = useAcademicYear();
  const tenantScope = user?.tenant?.id || user?.tenant?.schoolCode || 'primary';
  const dashboardCacheKey = `jy_dashboard_cache_${tenantScope}_${endpoint}_${selectedYear || 'all'}`;

  const { data, isLoading: loading } = useQuery({
    queryKey: ['dashboard', tenantScope, endpoint, selectedYear],
    queryFn: async () => {
      const res = await api.get(`/api/dashboard/${endpoint}`, {
        params: { academicYear: selectedYear }
      });
      const payload = res.data || res;
      try {
        localStorage.setItem(dashboardCacheKey, JSON.stringify(payload));
      } catch { }
      return payload;
    },
    initialData: () => {
      try {
        const cached = localStorage.getItem(dashboardCacheKey);
        return cached ? JSON.parse(cached) : undefined;
      } catch {
        return undefined;
      }
    },
    initialDataUpdatedAt: 0, // Immediately render cached dashboard while background refresh updates seamlessly
    enabled: !!user && user.role !== 'ACCOUNTANT' && user.role !== 'TRANSPORT_MANAGER' && user.role !== 'SECURITY',
    staleTime: 1000 * 60 * 2, // 2 minutes fresh cache
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  if (user?.role === 'ACCOUNTANT') return <AccountantDashboard />;
  if (user?.role === 'TRANSPORT_MANAGER') return <TransportDashboard />;
  if (user?.role === 'SECURITY') return <LoadingSpinner size="lg" className="h-[70vh]" />;

  if (loading) return <LoadingSpinner size="lg" className="h-[70vh]" />;
  if (!data)
    return <p className="text-center py-12 text-gray-400">Failed to load. Please refresh.</p>;

  const isAdminRole = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  return (
    <div
      className={
        isAdminRole
          ? 'dashboard-page-shell bg-[#F4F7FC] animate-fade-in-up'
          : 'space-y-4 sm:space-y-5 p-3 sm:p-5 lg:p-6 bg-[#F4F7FC] min-h-screen animate-fade-in-up pb-10'
      }
    >
      {(user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN') ? (
        <AdminView data={data} user={user} />
      ) : user?.role === 'TEACHER' ? (
        <TeacherExecutiveDashboard data={data} user={user} />
      ) : user?.role === 'STUDENT' ? (
        <StudentExecutiveDashboard data={data} user={user} />
      ) : (
        <WelcomeBanner
          name={user?.name || ''}
          role={user?.role || ''}
          photoUrl={user?.photoUrl}
          schoolName={user?.tenant && !user.tenant.isPrimary ? user.tenant.schoolName : SCHOOL_SHORT_NAME}
        />
      )}
    </div>
  );
};

/* ── Welcome Banner (For Teacher & Student) ───────────────── */
const WelcomeBanner: React.FC<{ name: string; role: string; photoUrl?: string; schoolName?: string }> = ({ name, role, photoUrl, schoolName }) => {
  const h = new Date().getHours();
  const greeting = h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
  const emoji = h < 12 ? '🌅' : h < 17 ? '☀️' : '🌙';
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });
  const roleLabel: Record<string, string> = {
    TEACHER: 'Teacher', STUDENT: 'Student', ACCOUNTANT: 'Accountant',
  };

  const displayRole = roleLabel[role] || role;

  return (
    <div className="relative w-full overflow-hidden rounded-[1.2rem] sm:rounded-2xl bg-white border border-indigo-50 shadow-sm">
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-400/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-64 h-64 bg-fuchsia-400/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

      <div className="relative z-10 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 w-full sm:w-auto">
          <div className="shrink-0 relative">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl p-[2px] bg-gradient-to-tr from-indigo-400 to-purple-400 shadow-sm">
              <div className="w-full h-full rounded-xl overflow-hidden bg-white flex items-center justify-center border-[2px] border-white">
                {getPhotoUrl(photoUrl) ? (
                  <img src={getPhotoUrl(photoUrl)} alt="Profile" className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextElementSibling?.classList.remove('hidden'); }} />
                ) : null}
                <span className={`text-sm sm:text-base font-black text-indigo-600 ${getPhotoUrl(photoUrl) ? 'hidden' : ''}`}>
                  {name ? name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() : emoji}
                </span>
              </div>
            </div>
            <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-400 border-2 border-white rounded-full shadow-sm" />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-indigo-600 text-[9px] sm:text-[10px] font-black uppercase tracking-wider mb-0.5 flex items-center gap-1.5">
              {greeting} <span className="text-[12px]">{emoji}</span>
            </p>
            <h1 className="text-lg sm:text-xl font-black text-slate-800 tracking-tight truncate leading-tight mb-1">
              {name}
            </h1>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100 tracking-wide">
                {schoolName || SCHOOL_SHORT_NAME} - {displayRole}
              </span>
            </div>
          </div>
        </div>

        <div className="flex w-full sm:w-auto items-center justify-end border-t border-slate-100 sm:border-0 pt-3 sm:pt-0 mt-1 sm:mt-0">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100 shadow-sm">
            <CalendarDays className="w-3.5 h-3.5 text-indigo-500" />
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-700 tracking-wide">{today}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── Shared helpers ─────────────────────────────────────── */
interface StatCardProps {
  label: string; value: string | number; icon: React.ElementType;
  gradient: string; glow: string; link?: string; sub?: string;
  badge?: string; badgeColor?: string; onClick?: () => void;
}
const StatCard: React.FC<StatCardProps> = ({ label, value, icon: Icon, gradient, glow, link, sub, badge, badgeColor, onClick }) => {
  const iconColor = gradient.includes('#6366f1') ? '#6366f1'
    : gradient.includes('#10b981') ? '#10b981'
      : gradient.includes('#f59e0b') ? '#d97706'
        : gradient.includes('#f43f5e') ? '#e11d48'
          : gradient.includes('#06b6d4') ? '#0891b2' : '#8b5cf6';

  const inner = (
    <div className="group relative overflow-hidden rounded-[1.2rem] p-3 sm:p-4 transition-all duration-500 hover:-translate-y-1 cursor-pointer shadow-md border border-white/20"
      style={{ background: gradient, boxShadow: '0 8px 24px -8px rgba(0,0,0,0.12)' }}>
      <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl opacity-10 group-hover:opacity-20 transition-opacity duration-500 rounded-bl-full"
        style={{ backgroundImage: `linear-gradient(to bottom left, ${iconColor}, transparent)` }} />
      <div className="absolute top-0 left-0 right-0 h-1 opacity-80 group-hover:opacity-100 transition-opacity bg-white/30" />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-1.5 md:mb-3">
          <div className="p-1.5 md:p-2.5 rounded-lg md:rounded-[0.8rem] bg-white/20 shadow-inner backdrop-blur-md border border-white/30"
            style={{ boxShadow: `0 4px 12px ${glow}` }}>
            <Icon className="w-3.5 h-3.5 md:w-5 md:h-5 text-white drop-shadow-md" />
          </div>
          {badge && (
            <span className="text-[7px] sm:text-[8px] font-black px-1.5 py-0.5 rounded-full border shadow-sm"
              style={{ background: badgeColor ? badgeColor + '15' : '#ecfdf5', color: badgeColor || '#065f46', borderColor: badgeColor ? badgeColor + '30' : '#a7f3d0' }}>
              {badge}
            </span>
          )}
          {link && !badge && (
            <div className="p-1 md:p-1.5 rounded-full bg-white/20 group-hover:bg-white/30 transition-colors border border-white/20">
              <ArrowUpRight className="w-2.5 h-2.5 md:w-3.5 md:h-3.5 text-white" />
            </div>
          )}
        </div>
        <p className="text-[8px] sm:text-[9px] md:text-[10px] font-black text-white/80 uppercase tracking-wider mb-0.5 md:mb-1 truncate">{label}</p>
        <p className="text-lg sm:text-xl md:text-2xl font-black text-white tracking-tight leading-none drop-shadow-md">{value}</p>
        {sub && <p className="text-[7px] sm:text-[8px] md:text-[9px] text-white/90 mt-1 font-bold flex items-center gap-1 sm:gap-1.5 opacity-90 truncate"><span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-white/80 shrink-0" />{sub}</p>}
      </div>
    </div>
  );
  if (onClick) {
    return <div onClick={onClick}>{inner}</div>;
  }
  return link ? <Link to={link}>{inner}</Link> : inner;
};

const SectionHeader: React.FC<{
  title: string; subtitle?: string; icon: React.ElementType;
  iconColor?: string; action?: React.ReactNode;
}> = ({ title, subtitle, icon: Icon, iconColor = '#6366f1', action }) => (
  <div className="flex items-center justify-between mb-4">
    <div className="flex items-center gap-2.5">
      <div className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl" style={{ background: iconColor + '18' }}>
        <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: iconColor }} />
      </div>
      <div>
        <h3 className="text-sm sm:text-base font-black text-slate-900 leading-tight">{title}</h3>
        {subtitle && <p className="text-[10px] sm:text-xs text-slate-400 font-medium mt-0.5">{subtitle}</p>}
      </div>
    </div>
    {action}
  </div>
);

const ChartCard: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`rounded-[1.5rem] p-4 sm:p-5 relative overflow-hidden bg-white/70 backdrop-blur-xl border-[2px] border-indigo-200/50 ring-2 ring-white/60 transition-all duration-300 hover:shadow-xl hover:bg-white/90 group ${className}`}
    style={{
      boxShadow: '0 10px 30px -5px rgba(99, 102, 241, 0.10)',
    }}>
    <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-400/20 to-purple-400/20 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700" />
    <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-pink-400/20 to-rose-400/20 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700" />
    <div className="relative z-10">
      {children}
    </div>
  </div>
);

const TT = { borderRadius: '14px', border: 'none', boxShadow: '0 8px 32px rgba(0,0,0,0.12)', fontSize: '12px', fontWeight: 600 };
const COLORS = ['#6366f1', '#10b981', '#f43f5e', '#f59e0b', '#06b6d4'];

interface ModuleIconVisualProps {
  image: string;
  label: string;
  icon: React.ElementType;
  iconColor: string;
}

const ModuleIconVisual: React.FC<ModuleIconVisualProps> = ({ image, label, icon: Icon, iconColor }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div className="w-9 h-9 rounded-xl bg-white/85 border border-white shadow-2xs flex items-center justify-center group-hover:scale-110 transition-transform">
        <Icon className={`w-5 h-5 ${iconColor}`} strokeWidth={2.1} />
      </div>
    );
  }

  return (
    <div className="w-11 h-11 flex items-center justify-center shrink-0">
      <img
        src={image}
        alt={label}
        loading="eager"
        onError={() => setImgFailed(true)}
        className="w-11 h-11 object-contain drop-shadow-[0_3px_6px_rgba(15,23,42,0.14)] group-hover:scale-110 group-hover:-translate-y-0.5 transition-transform duration-200"
      />
    </div>
  );
};

/* ── Admin View (100% Exact Match to Pastel Reference Design) ── */
interface ActionCardData {
  label: string;
  value: string | number;
  icon: React.ElementType;
  cardBg: string;
  iconBg: string;
  valueColor: string;
  arrowColor: string;
  link: string;
}

const AdminView: React.FC<{ data: any; user?: any }> = ({ data, user }) => {
  const shellRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [viewportLayout, setViewportLayout] = useState<{
    scale: number;
    canvasWidth: number | null;
    scaledHeight: number | null;
  }>({ scale: 1, canvasWidth: null, scaledHeight: null });

  useEffect(() => {
    const CANONICAL_WIDTH = 1140;

    const updateLayout = () => {
      const shellEl = shellRef.current;
      const canvasEl = canvasRef.current;
      if (!shellEl || !canvasEl) return;

      const availWidth = shellEl.clientWidth;
      const availHeight = shellEl.clientHeight;
      if (availWidth <= 0) return;

      const isDesktopViewport = window.innerWidth >= 1024;
      const rawWidthScale = availWidth / CANONICAL_WIDTH;
      const naturalHeight = canvasEl.offsetHeight || canvasEl.scrollHeight || 0;
      const rawHeightScale =
        isDesktopViewport && availHeight > 120 && naturalHeight > 0
          ? availHeight / naturalHeight
          : 1;

      const rawScale = Math.min(rawWidthScale, rawHeightScale, 1);
      const clampedScale = Math.max(0.22, Math.floor(rawScale * 1000) / 1000);

      // Expand canonical width slightly when scaled down by height so it still fills 100% width
      const nextCanvasWidth =
        clampedScale < 0.999
          ? Math.max(CANONICAL_WIDTH, Math.floor(availWidth / clampedScale))
          : null;

      const nextScaledHeight =
        naturalHeight > 0 ? Math.ceil(naturalHeight * clampedScale) : null;

      setViewportLayout((prev) => {
        if (
          Math.abs(prev.scale - clampedScale) < 0.002 &&
          prev.canvasWidth === nextCanvasWidth &&
          Math.abs((prev.scaledHeight ?? 0) - (nextScaledHeight ?? 0)) <= 2
        ) {
          return prev;
        }
        return {
          scale: clampedScale,
          canvasWidth: nextCanvasWidth,
          scaledHeight: nextScaledHeight,
        };
      });
    };

    updateLayout();
    const rafId = window.requestAnimationFrame(updateLayout);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
          window.requestAnimationFrame(updateLayout);
        })
        : null;

    if (resizeObserver) {
      if (shellRef.current) resizeObserver.observe(shellRef.current);
      if (canvasRef.current) resizeObserver.observe(canvasRef.current);
    }
    window.addEventListener('resize', updateLayout);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateLayout);
    };
  }, [data]);

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const roleTitleMap: Record<string, string> = {
    SUPER_ADMIN: 'Super Admin',
    ADMIN: 'Admin',
    TEACHER: 'Teacher',
    STUDENT: 'Student',
    ACCOUNTANT: 'Accountant',
    PARENT: 'Parent',
  };
  const roleDisplay = roleTitleMap[user?.role || ''] || user?.role || 'Super Admin';

  const totalStudentsCount = data.totalStudents ?? 0;
  const totalTeachersCount = data.totalTeachers ?? 0;
  const totalClassesCount = data.totalClasses ?? 0;
  const totalRevenueFormatted = data.totalRevenue !== undefined && data.totalRevenue !== null
    ? `₹${Number(data.totalRevenue).toLocaleString('en-IN')}`
    : '₹0';
  const appInstallsStr = `${data.totalAppInstalls ?? 0} / ${totalStudentsCount}`;

  // Live Attendance metrics from real database
  const studentAtt = data.studentAttendance;
  const isStudentAttMarked = studentAtt ? studentAtt.isMarked : (data.attendanceToday !== undefined && data.attendanceToday > 0);
  const displayAttendancePct = totalStudentsCount > 0 ? (studentAtt ? studentAtt.percentage : (data.attendanceToday || 0)) : 0;
  const presentCount = totalStudentsCount > 0 ? (studentAtt ? studentAtt.present : (isStudentAttMarked ? Math.round(totalStudentsCount * (displayAttendancePct / 100)) : 0)) : 0;
  const absentCount = totalStudentsCount > 0 ? (studentAtt ? studentAtt.absent : (isStudentAttMarked ? Math.max(0, totalStudentsCount - presentCount) : 0)) : 0;
  const leaveCount = totalStudentsCount > 0 ? (studentAtt ? studentAtt.leave : 0) : 0;

  const teacherAtt = data.teacherAttendance;
  const isTeacherAttMarked = teacherAtt ? teacherAtt.isMarked : false;
  const teacherPresentCount = teacherAtt ? teacherAtt.present : 0;
  const teacherTotalCount = teacherAtt ? (teacherAtt.totalTeachers || totalTeachersCount) : totalTeachersCount;
  const teacherAttendancePct = teacherAtt ? teacherAtt.percentage : 0;

  const monthlySeries = Array.isArray(data.monthlyFeeCollection) ? data.monthlyFeeCollection : [];
  const thisMonthRevenue = monthlySeries.length > 0 ? Number(monthlySeries[monthlySeries.length - 1]?.amount || 0) : 0;
  const totalExamsCount = Number(data.totalExams ?? 0);
  const pendingApprovalsCount = Number(data.pendingApprovalsCount ?? 0);

  const topKpis = [
    {
      label: 'Total Students',
      value: totalStudentsCount.toLocaleString('en-IN'),
      icon: Users,
      gradient: 'from-[#1D4ED8] via-[#2563EB] to-[#0284C7]',
      link: '/students',
    },
    {
      label: 'Total Teachers',
      value: totalTeachersCount.toLocaleString('en-IN'),
      icon: GraduationCap,
      gradient: 'from-[#5B21B6] via-[#7C3AED] to-[#6366F1]',
      link: '/teachers',
    },
    {
      label: 'Total Classes',
      value: totalClassesCount.toLocaleString('en-IN'),
      icon: School,
      gradient: 'from-[#047857] via-[#059669] to-[#10B981]',
      link: '/classes',
    },
    {
      label: 'Total Income',
      value: totalRevenueFormatted,
      icon: Wallet,
      gradient: 'from-[#EA580C] via-[#F97316] to-[#F59E0B]',
      link: '/finance?tab=transaction',
    },
    {
      label: 'Collect Payment',
      value: 'Collect Fee →',
      icon: CreditCard,
      gradient: 'from-[#BE123C] via-[#E11D48] to-[#F43F5E]',
      link: '/collect-payment',
    },
  ];

  const schoolModules = [
    { label: 'Admissions', image: '/module-icons/admissions.png', icon: UserPlus, bg: 'bg-[#EEF4FF] hover:bg-[#E0ECFF] border-[#D8E5FF]', iconColor: 'text-[#2563EB]', link: '/admissions' },
    { label: 'Students', image: '/module-icons/students.png', icon: Users, bg: 'bg-[#F3EEFF] hover:bg-[#E7DCFF] border-[#DFD2FF]', iconColor: 'text-[#6D28D9]', link: '/students' },
    { label: 'Attendance', image: '/module-icons/attendance.png', icon: CalendarCheck, bg: 'bg-[#EAFBF0] hover:bg-[#D5F7E1] border-[#C4F1D4]', iconColor: 'text-[#16A34A]', link: '/attendance' },
    { label: 'Fee Details', image: '/module-icons/fee-details.png', icon: Wallet, bg: 'bg-[#FFF6E5] hover:bg-[#FFECC7] border-[#FDE2B0]', iconColor: 'text-[#D97706]', link: '/finance?tab=student-fee-details' },
    { label: 'Examinations', image: '/module-icons/examinations.png', icon: ClipboardList, bg: 'bg-[#FFF0F2] hover:bg-[#FFE0E5] border-[#FFD3DB]', iconColor: 'text-[#E11D48]', link: '/exams' },
    { label: 'Timetable', image: '/module-icons/timetable.png', icon: CalendarDays, bg: 'bg-[#E9F6FF] hover:bg-[#D3EEFF] border-[#BFE4FF]', iconColor: 'text-[#0284C7]', link: '/timetable' },
    { label: 'Question Bank', image: '/module-icons/question-bank.png', icon: BookOpen, bg: 'bg-[#F5EEFF] hover:bg-[#E9DAFF] border-[#DFC7FF]', iconColor: 'text-[#7C3AED]', link: user?.role === 'SUPER_ADMIN' ? '/question-bank' : '/question-bank/academic' },
    { label: 'Staff / HR', image: '/module-icons/staff-hr.png', icon: UserCheck, bg: 'bg-[#EEF2FF] hover:bg-[#E0E7FF] border-[#CFD9FF]', iconColor: 'text-[#4F46E5]', link: '/hr' },
    { label: 'Gate Pass', image: '/module-icons/gate-pass.png', icon: BellRing, bg: 'bg-[#FFF3E8] hover:bg-[#FFE6D0] border-[#FAD7BA]', iconColor: 'text-[#EA580C]', link: '/gate-pass' },
    { label: 'Transport', image: '/module-icons/transport.png', icon: Bus, bg: 'bg-[#E8F9FC] hover:bg-[#CFF3FA] border-[#BBEBF5]', iconColor: 'text-[#0891B2]', link: '/transport' },
    { label: 'Hostel', image: '/module-icons/hostel.png', icon: BedDouble, bg: 'bg-[#FAEFFF] hover:bg-[#F3DFFF] border-[#E9CAFF]', iconColor: 'text-[#9333EA]', link: '/hostel' },
    { label: 'Finance', image: '/module-icons/finance.png', icon: TrendingUp, bg: 'bg-[#E9FCF2] hover:bg-[#D0F8E3] border-[#BDEFD5]', iconColor: 'text-[#059669]', link: '/finance' },
    { label: 'Reports', image: '/module-icons/reports.png', icon: BarChart3, bg: 'bg-[#EFF5FF] hover:bg-[#DDEAFF] border-[#CBE0FF]', iconColor: 'text-[#1D4ED8]', link: '/reports' },
    { label: 'Settings', image: '/module-icons/settings.png', icon: Settings, bg: 'bg-[#F1F5F9] hover:bg-[#E2E8F0] border-[#CBD5E1]', iconColor: 'text-[#475569]', link: '/settings' },
  ];

  const displaySchoolName =
    user?.tenant && !user.tenant.isPrimary && user.tenant.schoolName
      ? user.tenant.schoolName
      : SCHOOL_SHORT_NAME;

  const recentPayments = (data.recentPayments && data.recentPayments.length > 0)
    ? data.recentPayments.slice(0, 4).map((p: any) => {
      const classObj = p.student?.class;
      const className = classObj?.name
        ? `${classObj.name}${classObj.section ? ` - ${classObj.section}` : ''}`
        : (p.student?.className || (p.student?.rollNo ? `ID: ${p.student.rollNo}` : 'Student'));
      return {
        name: p.student?.user?.name || p.student?.name || 'Student',
        stream: className,
        date: p.paymentDate
          ? new Date(p.paymentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
          : 'Today',
        amount: `₹${Number(p.amountPaid || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
        status: 'Paid',
        avatar: getPhotoUrl(p.student?.user?.photoUrl || p.student?.photoUrl),
      };
    })
    : [];

  return (
    <div ref={shellRef} className="w-full h-full overflow-x-hidden">
      <div
        style={{
          width: '100%',
          height: viewportLayout.scaledHeight ? `${viewportLayout.scaledHeight}px` : 'auto',
          position: 'relative',
        }}
      >
        <div
          ref={canvasRef}
          className="dashboard-admin-view space-y-3.5"
          style={{
            width: viewportLayout.canvasWidth ? `${viewportLayout.canvasWidth}px` : '100%',
            transform: viewportLayout.scale < 0.999 ? `scale(${viewportLayout.scale})` : undefined,
            transformOrigin: 'top left',
          }}
        >
          {/* ── 1. Elevated Executive Identity Hero Banner ── */}
          <div className="relative w-full rounded-[20px] overflow-hidden bg-gradient-to-r from-[#EBF3FF] via-[#F4EBFF] to-[#FFF0F6] px-6 py-4 shadow-[0_8px_22px_-6px_rgba(79,70,229,0.14)] border border-indigo-200/75 text-slate-800">
            <div className="absolute -right-12 -top-12 w-56 h-56 bg-gradient-to-br from-rose-300/30 to-amber-200/30 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -left-12 -bottom-12 w-56 h-56 bg-gradient-to-tr from-sky-300/30 to-indigo-300/30 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-13 h-13 rounded-2xl p-[2.5px] bg-gradient-to-tr from-[#3B82F6] via-[#8B5CF6] to-[#EC4899] shadow-md">
                    <div className="w-full h-full rounded-[13px] overflow-hidden bg-white flex items-center justify-center border border-white">
                      {user?.photoUrl ? (
                        <img
                          src={getPhotoUrl(user.photoUrl)}
                          alt={user.name || 'User'}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                          }}
                        />
                      ) : null}
                      <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-black text-xl ${user?.photoUrl ? 'hidden' : ''}`}>
                        {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                      </div>
                    </div>
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full shadow-xs" title="Active" />
                </div>

                <div className="min-w-0">
                  <h1 className="text-[22px] font-black tracking-tight text-slate-900 leading-tight truncate">
                    {user?.name || 'Administrator'}
                  </h1>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#DB2777] text-[11px] font-bold text-white shadow-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-white/90" />
                      <span>{displaySchoolName} - {roleDisplay}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl bg-white/90 border border-indigo-200/80 text-slate-800 shadow-xs">
                <CalendarDays className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-extrabold tracking-wide text-slate-800">{todayFormatted}</span>
              </div>
            </div>
          </div>

          {/* ── 2. Top 5 Vibrant Gradient KPI Cards ── */}
          <div className="grid grid-cols-5 gap-3.5">
            {topKpis.map((kpi) => {
              const valStr = String(kpi.value);
              const isActionText = valStr.includes('Collect');
              const isCompactNum = valStr.length > 8;
              return (
                <Link
                  key={kpi.label}
                  to={kpi.link}
                  className={`group relative overflow-hidden rounded-[18px] px-4 py-3.5 bg-gradient-to-br ${kpi.gradient} text-white shadow-[0_10px_22px_-8px_rgba(15,23,42,0.32)] hover:shadow-[0_14px_28px_-8px_rgba(15,23,42,0.4)] hover:-translate-y-0.5 transition-all duration-300 flex items-center gap-3`}
                >
                  <div className="absolute inset-x-0 top-0 h-[45%] bg-gradient-to-b from-white/20 to-transparent pointer-events-none" />
                  <kpi.icon className="absolute -right-2 -bottom-2 w-16 h-16 text-white/10 pointer-events-none group-hover:scale-110 transition-transform" />

                  <div className="relative z-10 w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0 shadow-inner group-hover:scale-105 transition-transform">
                    <kpi.icon className="w-5.5 h-5.5 text-white" strokeWidth={2.2} />
                  </div>

                  <div className="relative z-10 min-w-0 flex-1">
                    <p
                      className={`font-black tracking-tight leading-tight truncate ${isActionText
                        ? 'text-[17px]'
                        : isCompactNum
                          ? 'text-[19px]'
                          : 'text-[23px]'
                        }`}
                    >
                      {kpi.value}
                    </p>
                    <p className="text-[11.5px] font-bold text-white/90 tracking-tight truncate mt-0.5">
                      {kpi.label}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* ── 3. School Modules (14 Pastel Quick-Launch Tiles in 7x2 Grid) ── */}
          <div className="bg-white rounded-[20px] p-4 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.08)] border border-slate-200/80">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white flex items-center justify-center shadow-xs">
                  <LayoutGrid className="w-4 h-4" />
                </div>
                <h2 className="text-[15px] font-black text-slate-800 tracking-tight">School Modules</h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#EEF4FF] border border-[#D8E5FF] text-[11px] font-bold italic text-[#2563EB]">
                Manage Your School Operations
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2.5">
              {schoolModules.map((mod) => (
                <Link
                  key={mod.label}
                  to={mod.link}
                  className={`group rounded-2xl border px-2 py-2.5 flex flex-col items-center justify-center gap-1 text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${mod.bg}`}
                >
                  <ModuleIconVisual
                    image={mod.image}
                    label={mod.label}
                    icon={mod.icon}
                    iconColor={mod.iconColor}
                  />
                  <span className="text-[12px] font-extrabold text-slate-800 tracking-tight leading-tight">
                    {mod.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* ── 4. Bottom 3 Executive Boxes (Compact Attendance + Wider Recent Payments + Campus Overview) ── */}
          <div
            className="dashboard-bottom-grid grid gap-4 items-stretch"
            style={{ gridTemplateColumns: '3.45fr 4.75fr 3.8fr' }}
          >
            {/* Box 1: Today's Attendance (Compact & Polished Pastel Card Layout) */}
            <div className="bg-white rounded-[20px] overflow-hidden shadow-[0_8px_24px_-6px_rgba(2,132,199,0.14)] border border-sky-100 flex flex-col">
              <div className="bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#2563EB] px-4 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-white/20 border border-white/25 text-white flex items-center justify-center">
                    <CalendarCheck className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-black text-white tracking-tight flex items-center gap-1.5">
                    <span>Today&apos;s Attendance</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                  </h2>
                </div>
                <Link
                  to="/attendance"
                  className="px-2.5 py-1 rounded-full bg-white hover:bg-sky-50 text-[11px] font-extrabold text-slate-800 shadow-2xs transition-colors shrink-0"
                >
                  Details →
                </Link>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5 bg-gradient-to-b from-white to-sky-50/35">
                <div className="flex items-center gap-3 my-auto">
                  {/* Donut Gauge with Soft Halo */}
                  <div className="relative w-[104px] h-[104px] flex items-center justify-center shrink-0 rounded-full bg-sky-50/70 p-1 ring-1 ring-sky-100">
                    <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
                      <defs>
                        <linearGradient id="attendanceGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#16A34A" />
                          <stop offset="55%" stopColor="#10B981" />
                          <stop offset="100%" stopColor="#0D9488" />
                        </linearGradient>
                      </defs>
                      <circle cx="50" cy="50" r="39" stroke="#E2E8F0" strokeWidth="10" fill="transparent" />
                      <circle
                        cx="50"
                        cy="50"
                        r="39"
                        stroke="url(#attendanceGradient)"
                        strokeWidth="10"
                        strokeDasharray="245.04"
                        strokeDashoffset={245.04 * (1 - (displayAttendancePct / 100))}
                        strokeLinecap="round"
                        fill="transparent"
                        className="transition-all duration-1000 ease-out"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-[21px] font-black text-slate-900 tracking-tight leading-none">
                        {displayAttendancePct}%
                      </span>
                      <span className="text-[8.5px] font-extrabold uppercase tracking-wider text-emerald-700 mt-1 px-1.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/70">
                        Present
                      </span>
                    </div>
                  </div>

                  {/* Pastel Status Pills */}
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#EBFBF2] border border-[#C6F4D8]">
                      <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#15803D]">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        Present
                      </span>
                      <span className="font-black text-[#14532D] text-xs tabular-nums">{presentCount}</span>
                    </div>
                    <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#FFF0F2] border border-[#FFD6DC]">
                      <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#BE123C]">
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                        Absent
                      </span>
                      <span className="font-black text-[#881337] text-xs tabular-nums">{absentCount}</span>
                    </div>
                    <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#FFF8EB] border border-[#FDE5B8]">
                      <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#B45309]">
                        <span className="w-2 h-2 rounded-full bg-amber-500" />
                        On Leave
                      </span>
                      <span className="font-black text-[#78350F] text-xs tabular-nums">{leaveCount}</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Total & Marked Summary Pill */}
                <div className="px-3 py-1.5 rounded-xl bg-[#EEF4FF] border border-[#D8E6FF] flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#1E3A8A]">
                    Marked: <strong>{studentAtt?.totalMarked ?? (presentCount + absentCount + leaveCount)}</strong>
                  </span>
                  <span className="font-extrabold text-[#1D4ED8] tabular-nums">
                    Total: {totalStudentsCount} Students
                  </span>
                </div>
              </div>
            </div>

            {/* Box 2: Recent Payments (Wider Room + Purple Signature Header) */}
            <div className="dashboard-payment-card bg-white rounded-[20px] overflow-hidden shadow-[0_8px_24px_-6px_rgba(91,33,182,0.12)] border border-indigo-100 flex flex-col">
              <div className="bg-gradient-to-r from-[#5B21B6] via-[#6D28D9] to-[#7C3AED] px-4 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-white/20 border border-white/25 text-white flex items-center justify-center">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-black text-white tracking-tight">Recent Payments</h2>
                </div>
                <Link
                  to="/fee-payment"
                  className="px-3 py-1 rounded-full bg-white hover:bg-indigo-50 text-[11px] font-extrabold text-slate-800 shadow-2xs transition-colors"
                >
                  View All →
                </Link>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between">
                {recentPayments.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-xs text-slate-400 font-semibold py-6">
                    No fee payments recorded yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {recentPayments.map((p: any, idx: number) => (
                      <div key={idx} className="py-2 first:pt-0.5 last:pb-0.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-full overflow-hidden bg-indigo-50 border border-indigo-200/80 shrink-0 flex items-center justify-center">
                            {p.avatar ? (
                              <img src={p.avatar} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-xs font-black text-indigo-700">{p.name.charAt(0)}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-800 truncate">{p.name}</p>
                            <p className="text-[10px] text-slate-500 font-semibold truncate">
                              {p.stream} • {p.date}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs font-black text-slate-900 tabular-nums">{p.amount}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]">
                            {p.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Box 3: Campus Overview (Teal Signature Header + 4 Live Pastel Metric Tiles) */}
            <div className="bg-white rounded-[20px] overflow-hidden shadow-[0_8px_24px_-6px_rgba(13,148,136,0.12)] border border-teal-100 flex flex-col">
              <div className="bg-gradient-to-r from-[#0F766E] via-[#0D9488] to-[#059669] px-4 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-white/20 border border-white/25 text-white flex items-center justify-center">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-black text-white tracking-tight">Campus Overview</h2>
                </div>
                <Link
                  to="/teacher-attendance"
                  className="px-3 py-1 rounded-full bg-white hover:bg-teal-50 text-[11px] font-extrabold text-slate-800 shadow-2xs transition-colors"
                >
                  Staff Att. →
                </Link>
              </div>

              <div className="p-3.5 flex-1 grid grid-cols-2 gap-2.5">
                {/* Sub-card 1: Staff Attendance */}
                <Link
                  to="/teacher-attendance"
                  className="rounded-2xl bg-[#EBFBF2] hover:bg-[#DCF7E8] border border-[#C6F4D8] p-3 flex flex-col justify-between transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#15803D]">Staff Present</span>
                    <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </div>
                  </div>
                  <div className="mt-1">
                    <p className="text-xl font-black text-[#14532D] leading-tight tabular-nums">
                      {isTeacherAttMarked ? `${teacherPresentCount}/${teacherTotalCount}` : `0/${teacherTotalCount}`}
                    </p>
                    <p className="text-[10.5px] font-bold text-[#15803D]/90 mt-0.5">
                      {isTeacherAttMarked ? `${teacherAttendancePct}% Today` : 'Mark Attendance →'}
                    </p>
                  </div>
                </Link>

                {/* Sub-card 2: This Month Collection */}
                <Link
                  to="/finance?tab=transaction"
                  className="rounded-2xl bg-[#EEF4FF] hover:bg-[#E0ECFF] border border-[#D8E6FF] p-3 flex flex-col justify-between transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1D4ED8]">This Month</span>
                    <div className="w-6 h-6 rounded-full bg-[#2563EB] text-white flex items-center justify-center">
                      <TrendingUp className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="mt-1">
                    <p className="text-lg font-black text-[#1E3A8A] leading-tight truncate tabular-nums">
                      ₹{thisMonthRevenue.toLocaleString('en-IN')}
                    </p>
                    <p className="text-[10.5px] font-bold text-[#2563EB]/90 mt-0.5">Monthly Income</p>
                  </div>
                </Link>

                {/* Sub-card 3: Total Exams */}
                <Link
                  to="/exams"
                  className="rounded-2xl bg-[#FFF8EB] hover:bg-[#FFEFD2] border border-[#FDE5B8] p-3 flex flex-col justify-between transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#B45309]">Examinations</span>
                    <div className="w-6 h-6 rounded-full bg-[#F59E0B] text-white flex items-center justify-center">
                      <FileText className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="mt-1">
                    <p className="text-xl font-black text-[#92400E] leading-tight tabular-nums">{totalExamsCount}</p>
                    <p className="text-[10.5px] font-bold text-[#D97706]/90 mt-0.5">Total Exams</p>
                  </div>
                </Link>

                {/* Sub-card 4: Pending UPI or App Installs */}
                <Link
                  to={pendingApprovalsCount > 0 ? '/finance/pending-approvals' : '/app-installs'}
                  className={`rounded-2xl p-3 flex flex-col justify-between transition-colors border ${pendingApprovalsCount > 0
                    ? 'bg-[#FFF0F2] hover:bg-[#FFE2E7] border-[#FFD6DC]'
                    : 'bg-[#F5EEFF] hover:bg-[#EBE0FF] border-[#DFC7FF]'
                    }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider ${pendingApprovalsCount > 0 ? 'text-[#BE123C]' : 'text-[#6D28D9]'
                        }`}
                    >
                      {pendingApprovalsCount > 0 ? 'Pending UPI' : 'App Installs'}
                    </span>
                    <div
                      className={`w-6 h-6 rounded-full text-white flex items-center justify-center ${pendingApprovalsCount > 0 ? 'bg-[#E11D48]' : 'bg-[#7C3AED]'
                        }`}
                    >
                      {pendingApprovalsCount > 0 ? <Clock className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
                    </div>
                  </div>
                  <div className="mt-1">
                    <p
                      className={`text-xl font-black leading-tight tabular-nums ${pendingApprovalsCount > 0 ? 'text-[#881337]' : 'text-[#4C1D95]'
                        }`}
                    >
                      {pendingApprovalsCount > 0 ? pendingApprovalsCount : appInstallsStr}
                    </p>
                    <p
                      className={`text-[10.5px] font-bold mt-0.5 ${pendingApprovalsCount > 0 ? 'text-[#E11D48]' : 'text-[#7C3AED]/90'
                        }`}
                    >
                      {pendingApprovalsCount > 0 ? 'Verify Approvals →' : 'Mobile Active'}
                    </p>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── Teacher View ───────────────────────────────────────── */
const TeacherView: React.FC<{ data: any }> = ({ data }) => {
  const navigate = useNavigate();
  const [showMarksModal, setShowMarksModal] = React.useState(false);
  const [modalMode, setModalMode] = React.useState<'MARKS' | 'RESULTS'>('MARKS');
  const [exams, setExams] = React.useState<any[]>([]);
  const [selectedExamId, setSelectedExamId] = React.useState('');
  const [selectedClassId, setSelectedClassId] = React.useState('');
  const [loadingExams, setLoadingExams] = React.useState(false);

  const handleOpenMarksModal = async (mode: 'MARKS' | 'RESULTS' = 'MARKS') => {
    setModalMode(mode);
    setShowMarksModal(true);
    setLoadingExams(true);
    try {
      const res = await api.get('/api/exams?limit=5000');
      setExams(res.data?.data || res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingExams(false);
    }
  };

  const handleGoToMarks = () => {
    if (selectedExamId && selectedClassId) {
      if (modalMode === 'MARKS') {
        navigate(`/exams/${selectedExamId}/entry?classId=${selectedClassId}`);
      } else {
        navigate(`/exams?tab=results&examId=${selectedExamId}&classId=${selectedClassId}`);
      }
    }
  };

  const { rate = 0, present = 0, absent = 0, total = 0 } = data.todayAttendanceSummary || {};
  const { teacherProfile, myAttendance, pendingSalary, recentHomework } = data;
  const classBarData = (data.assignedClasses || []).map((c: any) => ({ name: c.className, students: c.studentCount }));

  const selectedExam = exams.find(e => e.id === selectedExamId);

  return (
    <div className="space-y-7">
      {/* Teacher Quick Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
        {[
          { label: 'Daily Attendance', value: 'Mark', icon: UserCheck, gradient: 'linear-gradient(135deg,#0ea5e9 0%,#2563eb 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'Students Attendance', link: '/attendance' },
          { label: 'Total Students', value: data.totalStudents || 0, icon: Users, gradient: 'linear-gradient(135deg,#8b5cf6 0%,#6d28d9 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'Across all classes', link: '/students' },
          { label: 'Answer Key', value: 'Manage', icon: Key, gradient: 'linear-gradient(135deg,#f43f5e 0%,#be123c 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'Update answers', link: '/answer-key' },
          { label: 'My Timetable', value: 'View', icon: School, gradient: 'linear-gradient(135deg,#f59e0b 0%,#d97706 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'Weekly Schedule', link: '/timetable' },
          { label: 'Marks Entry', value: 'Enter', icon: PenTool, gradient: 'linear-gradient(135deg,#ec4899 0%,#e11d48 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'Update grades', onClick: () => handleOpenMarksModal('MARKS') },
          { label: 'Results', value: 'View', icon: Award, gradient: 'linear-gradient(135deg,#10b981 0%,#059669 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'View all results', onClick: () => handleOpenMarksModal('RESULTS') },
          { label: 'Result Cards', value: 'View', icon: FileText, gradient: 'linear-gradient(135deg,#14b8a6 0%,#0f766e 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'Progress Cards', link: '/exams?tab=jee-progress-card' },
          { label: 'Fee Reminder', value: 'Send', icon: CreditCard, gradient: 'linear-gradient(135deg,#f43f5e 0%,#be123c 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'WhatsApp fee dues', link: '/fee-reminder' },
          { label: 'Leave Apply', value: 'Apply', icon: FileText, gradient: 'linear-gradient(135deg,#06b6d4 0%,#2563eb 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'Request leave', link: '/leave' },
          { label: 'My Salary', value: pendingSalary ? `₹${pendingSalary.netSalary}` : 'All Paid', icon: Wallet, gradient: 'linear-gradient(135deg,#f43f5e 0%,#e11d48 100%)', glow: 'rgba(255,255,255,0.2)', sub: pendingSalary ? 'Pending' : 'No dues', link: '/salary' },
          { label: 'Announcements', value: 'View', icon: Megaphone, gradient: 'linear-gradient(135deg,#8b5cf6 0%,#6d28d9 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'Notice Board', link: '/announcements' },
          { label: 'Messages', value: 'Chat', icon: Megaphone, gradient: 'linear-gradient(135deg,#10b981 0%,#059669 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'Real-time Messaging', link: '/messages' },
        ].map((stat, i) => <StatCard key={i} {...(stat as StatCardProps)} />)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Timetable */}
        <ChartCard className="border border-slate-100">
          <SectionHeader title="Today's Schedule" subtitle={new Date().toLocaleDateString('en-IN', { weekday: 'long' })} icon={CalendarDays} iconColor="#06b6d4" />
          <div className="space-y-3 max-h-[240px] overflow-y-auto pr-1">
            {data.timetableToday?.length > 0 ? data.timetableToday.map((slot: any, idx: number) => (
              <div key={idx} className="relative flex gap-3">
                {idx < data.timetableToday.length - 1 && <div className="absolute left-[18px] top-10 bottom-[-12px] w-px bg-slate-100" />}
                <div className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center z-10" style={{ background: 'rgba(6,182,212,0.12)' }}>
                  <Clock className="w-4 h-4 text-cyan-600" />
                </div>
                <div className="pb-3 pt-1 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-slate-800 leading-tight">{slot.subject.name}</p>
                    <span className="shrink-0 text-[10px] font-black px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700">{slot.startTime}</span>
                  </div>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">{slot.class.name}-{slot.class.section} · ends {slot.endTime}</p>
                </div>
              </div>
            )) : <p className="text-sm text-slate-400 text-center py-8">No classes scheduled today.</p>}
          </div>
        </ChartCard>

        {/* Recent Homework */}
        <ChartCard className="lg:col-span-2">
          <SectionHeader title="Recent Homework" subtitle="Latest assignments given" icon={BookOpen} iconColor="#8b5cf6"
            action={<Link to="/homework" className="flex items-center gap-1 text-xs font-bold text-purple-600 hover:text-purple-700">View All <ChevronRight className="w-3.5 h-3.5" /></Link>} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentHomework?.length > 0 ? recentHomework.slice(0, 4).map((hw: any) => (
              <div key={hw.id} className="p-4 rounded-[1.2rem] border border-slate-100 bg-slate-50/50 hover:bg-white transition-colors hover:shadow-lg">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-700">{hw.class.name}-{hw.class.section}</span>
                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-full ${hw.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>{hw.status}</span>
                </div>
                <h4 className="text-sm font-bold text-slate-800 line-clamp-1">{hw.title}</h4>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-xs font-semibold text-slate-500">{hw.subject.name}</span>
                  <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                    <CalendarDays className="w-3 h-3" /> Due: {new Date(hw.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </span>
                </div>
              </div>
            )) : <div className="col-span-2 text-center py-10 text-slate-400 text-sm">No homework assigned recently.</div>}
          </div>
        </ChartCard>
      </div>

      {data.announcements?.length > 0 && (
        <ChartCard>
          <SectionHeader title="Announcements" subtitle="For teachers" icon={Megaphone} iconColor="#f59e0b"
            action={<Link to="/announcements" className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1">View All <ChevronRight className="w-3.5 h-3.5" /></Link>} />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.announcements.slice(0, 3).map((a: any, i: number) => {
              const c = COLORS[i % COLORS.length];
              return (
                <div key={a.id} className="p-4 rounded-xl" style={{ background: c + '08', border: `1px solid ${c}20` }}>
                  <div className="flex items-center gap-2 mb-2">
                    <Star className="w-3.5 h-3.5" style={{ color: c }} />
                    <span className="text-[10px] font-black uppercase tracking-wider" style={{ color: c }}>
                      {new Date(a.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-800 line-clamp-1">{a.title}</h4>
                  <p className="text-xs text-slate-400 line-clamp-2 mt-1">{a.content}</p>
                </div>
              );
            })}
          </div>
        </ChartCard>
      )}

      {showMarksModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-gray-950/45 backdrop-blur-sm" style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh' }}>
          <div className="absolute inset-0" onClick={() => setShowMarksModal(false)} />
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 relative z-10 border border-gray-100">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <PenTool className="w-5 h-5 text-indigo-600" /> Select Exam & Class
            </h3>

            {loadingExams ? (
              <div className="py-8 flex justify-center"><LoadingSpinner size="md" /></div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Exam</label>
                  <select
                    value={selectedExamId}
                    onChange={e => { setSelectedExamId(e.target.value); setSelectedClassId(''); }}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-gray-800 font-semibold"
                  >
                    <option value="" className="text-xs font-medium">-- Choose Exam --</option>
                    {exams.map(e => <option key={e.id} value={e.id} className="text-xs font-medium">{formatExamOptionLabel(e.name)}</option>)}
                  </select>
                </div>

                {selectedExam && (
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Class</label>
                    <select
                      value={selectedClassId}
                      onChange={e => setSelectedClassId(e.target.value)}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-gray-800 font-semibold"
                    >
                      <option value="">-- Choose Class --</option>
                      {(selectedExam.classes || []).map((c: any) => (
                        <option key={c.id} value={c.id}>{c.name}-{c.section}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-50 mt-6">
                  <button onClick={() => setShowMarksModal(false)} className="px-4 py-2 text-sm font-bold text-gray-600 hover:bg-gray-50 rounded-xl">Cancel</button>
                  <button
                    onClick={handleGoToMarks}
                    disabled={!selectedExamId || !selectedClassId}
                    className="px-6 py-2 bg-indigo-600 text-white text-sm font-bold rounded-xl hover:bg-indigo-700 disabled:opacity-50"
                  >
                    Proceed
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

/* ── Student View ───────────────────────────────────────── */
const StudentView: React.FC<{ data: any }> = ({ data }) => {
  const navigate = useNavigate();
  const attPct = data.attendancePercentage || 0;
  const feeStatus = data.feeStatus?.status || 'NO_FEES';
  const attColor = attPct >= 80 ? '#10b981' : attPct >= 60 ? '#f59e0b' : '#f43f5e';

  return (
    <div className="space-y-7">
      {/* Student Quick Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
        {[
          { label: 'Attendance', value: `${attPct}%`, icon: UserCheck, gradient: 'linear-gradient(135deg,#0ea5e9 0%,#2563eb 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'Last 30 days', link: '/student/attendance' },
          { label: 'Latest Score', value: data.recentMarks?.length > 0 ? `${Math.round((data.recentMarks[0].marksObtained / data.recentMarks[0].maxMarks) * 100)}%` : 'N/A', icon: Award, gradient: 'linear-gradient(135deg,#8b5cf6 0%,#6d28d9 100%)', glow: 'rgba(255,255,255,0.2)', sub: data.recentMarks?.[0]?.examName || 'No results yet', link: '/exams' },
          { label: 'Fee Status', value: feeStatus === 'PAID' ? 'Paid' : feeStatus === 'PARTIAL' ? 'Partial' : 'Pending', icon: CreditCard, gradient: feeStatus === 'PAID' ? 'linear-gradient(135deg,#10b981 0%,#059669 100%)' : 'linear-gradient(135deg,#f59e0b 0%,#d97706 100%)', glow: 'rgba(255,255,255,0.2)', sub: feeStatus === 'PAID' ? 'All dues cleared' : 'Payment pending', link: '/finance' },
          { label: 'My Timetable', value: 'View', icon: School, gradient: 'linear-gradient(135deg,#ec4899 0%,#e11d48 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'Weekly Schedule', link: '/timetable' },
          { label: 'Admit Cards', value: 'View', icon: BookMarked, gradient: 'linear-gradient(135deg,#14b8a6 0%,#0f766e 100%)', glow: 'rgba(255,255,255,0.2)', sub: 'Download admit cards', link: '/student/admit-cards' },
        ].map((stat, i) => <StatCard key={i} {...(stat as StatCardProps)} />)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Today's Classes */}
        <ChartCard className="border border-slate-100">
          <SectionHeader title="Today's Classes" subtitle={new Date().toLocaleDateString('en-IN', { weekday: 'long' })} icon={CalendarDays} iconColor="#06b6d4" />
          <div className="space-y-3 max-h-[240px] overflow-y-auto pr-1">
            {data.timetableToday?.length > 0 ? data.timetableToday.map((slot: any, idx: number) => (
              <div key={idx} className="relative flex gap-3">
                {idx < data.timetableToday.length - 1 && <div className="absolute left-[18px] top-10 bottom-[-12px] w-px bg-slate-100" />}
                <div className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center z-10" style={{ background: 'rgba(6,182,212,0.12)' }}>
                  <BookOpen className="w-4 h-4 text-cyan-600" />
                </div>
                <div className="pb-3 pt-1 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-slate-800 leading-tight">{slot.subject.name}</p>
                    <span className="shrink-0 text-[10px] font-black px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700">{slot.startTime}</span>
                  </div>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">{slot.teacher?.user?.name || 'N/A'} · ends {slot.endTime}</p>
                </div>
              </div>
            )) : <p className="text-sm text-slate-400 text-center py-8">No classes scheduled today.</p>}
          </div>
        </ChartCard>

        {/* Academic Performance */}
        <ChartCard className="lg:col-span-2">
          <SectionHeader title="Recent Results" subtitle="Latest examination scores" icon={Award} iconColor="#8b5cf6"
            action={<Link to="/exams" className="flex items-center gap-1 text-xs font-bold text-purple-600 hover:text-purple-700">Full Report <ChevronRight className="w-3.5 h-3.5" /></Link>} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.recentMarks?.length > 0 ? data.recentMarks.slice(0, 4).map((m: any, i: number) => {
              const isAB = m.remarks === 'AB';
              const pct = isAB ? 0 : Math.round((m.marksObtained / m.maxMarks) * 100);
              const gc = isAB ? '#f43f5e' : (pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : '#f43f5e');
              return (
                <div key={i} className="p-4 rounded-[1.2rem] border border-slate-100 bg-slate-50/50 hover:bg-white transition-colors hover:shadow-lg">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-700">{m.examName}</span>
                    <span className="text-[10px] font-black px-2.5 py-1 rounded-full" style={{ background: gc + '20', color: gc }}>{m.grade || (isAB ? 'F' : `${pct}%`)}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-800 line-clamp-1">{m.subjectName}</h4>
                  <div className="flex justify-between items-center mt-3">
                    <span className="text-xs font-semibold text-slate-500">Score</span>
                    <span className="text-[14px] font-black" style={{ color: gc }}>
                      {isAB ? 'AB' : `${m.marksObtained}/${m.maxMarks}`} {!isAB && <span className="text-[10px] text-slate-400 font-medium ml-0.5">({pct}%)</span>}
                    </span>
                  </div>
                </div>
              );
            }) : <div className="col-span-2 text-center py-10 text-slate-400 text-sm">No grades recorded yet.</div>}
          </div>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {data.admitCards?.length > 0 && (
          <ChartCard>
            <SectionHeader title="Admit Cards" subtitle="Available to download" icon={BookMarked} iconColor="#ec4899" />
            <div className="space-y-3">
              {data.admitCards.slice(0, 3).map((exam: any) => (
                <div key={exam.id} className="flex gap-3.5 p-3 rounded-xl hover:bg-slate-50 group cursor-pointer transition-colors border border-transparent hover:border-slate-100" onClick={() => navigate(`/admit-card-view/${exam.id}`)}>
                  <div className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center bg-pink-50 text-pink-500">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-slate-800 group-hover:text-pink-600 transition-colors line-clamp-1">{exam.name}</h4>
                    <p className="text-xs text-slate-400 mt-0.5 font-medium">Tap to View & Download</p>
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>
        )}

        {data.upcomingExams?.length > 0 && (
          <ChartCard>
            <SectionHeader title="Upcoming Exams" subtitle="Scheduled examinations" icon={Target} iconColor="#f43f5e" />
            <div className="space-y-3">
              {data.upcomingExams.slice(0, 3).map((ex: any) => {
                const daysLeft = Math.ceil((new Date(ex.examDate).getTime() - Date.now()) / 86400000);
                const urgency = daysLeft <= 3 ? '#f43f5e' : daysLeft <= 7 ? '#f59e0b' : '#6366f1';
                return (
                  <div key={ex.id} className="flex gap-3.5 p-3 rounded-xl hover:bg-slate-50 group cursor-pointer transition-colors border border-transparent hover:border-slate-100">
                    <div className="shrink-0 w-10 h-10 rounded-xl flex flex-col items-center justify-center" style={{ background: urgency + '18' }}>
                      <span className="text-[9px] font-black uppercase" style={{ color: urgency }}>
                        {new Date(ex.examDate).toLocaleDateString('en-IN', { month: 'short' })}
                      </span>
                      <span className="text-sm font-black" style={{ color: urgency }}>{new Date(ex.examDate).getDate()}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-slate-800 line-clamp-1">{ex.name}</h4>
                      <p className="text-xs text-slate-400 mt-0.5 font-medium">
                        {daysLeft <= 0 ? 'Today' : `${daysLeft} day${daysLeft > 1 ? 's' : ''} left`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </ChartCard>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
