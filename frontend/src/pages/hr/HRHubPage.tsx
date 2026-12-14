import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CalendarCheck,
  ClipboardCheck,
  Clock,
  DollarSign,
  FileText,
  FolderOpen,
  GraduationCap,
  IdCard,
  Megaphone,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface HROverviewData {
  totalStaff: number;
  teachingCount: number;
  nonTeachingCount: number;
  presentToday: number;
  attendanceMarkedToday: number;
  pendingLeaves: number;
  currentMonth: number;
  currentYear: number;
  totalPayroll: number;
  paidSlips: number;
  totalSlips: number;
  departmentsCount: number;
  designationsCount: number;
  documentsCount: number;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const HRHubPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<HROverviewData>({
    totalStaff: 0,
    teachingCount: 0,
    nonTeachingCount: 0,
    presentToday: 0,
    attendanceMarkedToday: 0,
    pendingLeaves: 0,
    currentMonth: new Date().getMonth() + 1,
    currentYear: new Date().getFullYear(),
    totalPayroll: 0,
    paidSlips: 0,
    totalSlips: 0,
    departmentsCount: 0,
    designationsCount: 0,
    documentsCount: 0,
  });

  const loadOverview = async (showToast = false) => {
    try {
      setLoading(true);
      const res: any = await api.get('/api/hr/overview');
      if (res?.data) setOverview(res.data);
      if (showToast) toast.success('HR overview refreshed');
    } catch {
      toast.error('Failed to load HR overview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const modules = [
    {
      num: '01',
      title: 'Staff Management',
      subtitle: 'Teaching & Non-Teaching Roster, Profiles, Documents, Categories & Departments',
      icon: Users,
      accentBg: 'bg-[#EEF2FF]',
      accentBorder: 'border-indigo-200',
      iconBg: 'bg-indigo-600 text-white',
      badge: `${overview.totalStaff} Staff`,
      primaryPath: '/hr/staff',
      links: [
        { label: 'Staff Directory', path: '/hr/staff' },
        { label: 'Add Teacher', path: '/teachers/new' },
        { label: 'Staff ID Cards', path: '/id-cards' },
        { label: 'Documents Vault', path: '/hr/setup?tab=DOCUMENTS' },
        { label: 'Depts & Designations', path: '/hr/setup?tab=DEPARTMENTS' },
      ],
    },
    {
      num: '02',
      title: 'Staff Attendance',
      subtitle: 'Daily Attendance, Manual Marking, Monthly Register & Audit Reports',
      icon: CalendarCheck,
      accentBg: 'bg-[#E7F9EE]',
      accentBorder: 'border-emerald-200',
      iconBg: 'bg-emerald-600 text-white',
      badge: `${overview.presentToday} Present Today`,
      primaryPath: '/teacher-attendance',
      links: [
        { label: 'Daily Attendance', path: '/teacher-attendance' },
        { label: 'Biometric & Late Entry', path: '/hr/biometric' },
        { label: 'Monthly Matrix', path: '/teacher-attendance' },
        { label: 'Attendance Report', path: '/hr/reports?type=ATTENDANCE' },
      ],
    },
    {
      num: '03',
      title: 'Leave Management',
      subtitle: 'Apply Leave, Leave Types, Approval Queue, Leave Balance & History',
      icon: ClipboardCheck,
      accentBg: 'bg-[#FEF6DC]',
      accentBorder: 'border-amber-200',
      iconBg: 'bg-amber-500 text-white',
      badge: `${overview.pendingLeaves} Pending`,
      primaryPath: '/leave',
      links: [
        { label: 'Leave Requests', path: '/leave' },
        { label: 'Approve / Reject', path: '/leave' },
        { label: 'Leave Types & Balance', path: '/leave' },
        { label: 'Leave Report', path: '/hr/reports?type=LEAVE' },
      ],
    },
    {
      num: '04',
      title: 'Payroll & Salary',
      subtitle: 'Salary Structure, Monthly Payroll Run, Allowances, Deductions & Salary Slips',
      icon: Wallet,
      accentBg: 'bg-[#EAF3FF]',
      accentBorder: 'border-blue-200',
      iconBg: 'bg-[#0B63CE] text-white',
      badge: `${overview.paidSlips}/${overview.totalSlips} Paid`,
      primaryPath: '/hr/salary',
      links: [
        { label: 'Monthly Payroll', path: '/hr/salary' },
        { label: 'Salary Structure', path: '/hr/salary' },
        { label: 'PF / ESI Challan', path: '/hr/pf-esi' },
        { label: 'Salary Report', path: '/hr/reports?type=SALARY' },
      ],
    },
    {
      num: '05',
      title: 'Staff Performance',
      subtitle: 'Performance Evaluation, Teacher Academic Score, Work Reports & Appraisals',
      icon: TrendingUp,
      accentBg: 'bg-[#F3E8FF]',
      accentBorder: 'border-purple-200',
      iconBg: 'bg-purple-600 text-white',
      badge: 'Live',
      primaryPath: '/hr/performance',
      links: [
        { label: 'Performance & Appraisals', path: '/hr/performance' },
        { label: 'Faculty Directory', path: '/teachers' },
        { label: 'Staff Roles (RBAC)', path: '/staff-management' },
      ],
    },
    {
      num: '06',
      title: 'Staff Requests & Comm.',
      subtitle: 'Staff Notices, Internal Messages, Complaints & Experience Certificates',
      icon: MessageSquare,
      accentBg: 'bg-[#FEECEF]',
      accentBorder: 'border-rose-200',
      iconBg: 'bg-rose-600 text-white',
      badge: 'Active',
      primaryPath: '/hr/communication',
      links: [
        { label: 'Staff Notices & Grievances', path: '/hr/communication' },
        { label: 'Resignations & Exp. Cert', path: '/hr/resignations' },
        { label: 'Staff Messages', path: '/messages' },
        { label: 'Gate Pass Requests', path: '/leave/gate-pass' },
      ],
    },
    {
      num: '07',
      title: 'HR Reports Center',
      subtitle: 'Staff Details, Attendance, Salary, Leave, Department-wise & Joining Reports',
      icon: BarChart3,
      accentBg: 'bg-slate-100',
      accentBorder: 'border-slate-300',
      iconBg: 'bg-slate-800 text-white',
      badge: '6 Reports',
      primaryPath: '/hr/reports',
      links: [
        { label: 'Staff Details Report', path: '/hr/reports?type=STAFF_DETAILS' },
        { label: 'Attendance Report', path: '/hr/reports?type=ATTENDANCE' },
        { label: 'Salary Report', path: '/hr/reports?type=SALARY' },
        { label: 'Department-wise', path: '/hr/reports?type=DEPARTMENT_WISE' },
      ],
    },
  ];

  const monthLabel = MONTH_NAMES[(overview.currentMonth || 1) - 1] || 'Dec';

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="HR & Staff Management"
        icon={<Briefcase className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/hr/staff?add=1')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-black shadow-xs transition cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add New Staff
            </button>
            <button
              type="button"
              onClick={() => navigate('/hr/setup')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold transition cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5" />
              Depts &amp; Docs
            </button>
            <button
              type="button"
              onClick={() => loadOverview(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="max-w-[1440px] mx-auto p-4 sm:p-6 space-y-6">
        {/* 1. 4 Pastel KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => navigate('/hr/staff')}
            className="text-left px-5 py-4 rounded-2xl bg-[#EAF3FF] border border-[#CFE2FF] shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center gap-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/80 border border-blue-200/70 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6 text-[#0B63CE]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#1E3A8A]">Total Active Staff</div>
              <div className="text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums leading-tight mt-0.5">
                {overview.totalStaff}
              </div>
              <div className="text-[11px] font-semibold text-blue-700 mt-0.5">
                {overview.teachingCount} Teaching · {overview.nonTeachingCount} Non-Teaching
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/teacher-attendance')}
            className="text-left px-5 py-4 rounded-2xl bg-[#E7F9EE] border border-[#BBF7D0] shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center gap-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/80 border border-emerald-200/80 flex items-center justify-center shrink-0">
              <UserCheck className="w-6 h-6 text-[#059669]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#064E3B]">Present Today</div>
              <div className="text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums leading-tight mt-0.5">
                {overview.presentToday}
              </div>
              <div className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                {overview.attendanceMarkedToday} marked today
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/leave')}
            className="text-left px-5 py-4 rounded-2xl bg-[#FEF6DC] border border-[#FDE68A] shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center gap-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/80 border border-amber-200/80 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6 text-[#D97706]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#78350F]">Pending Leave Requests</div>
              <div className="text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums leading-tight mt-0.5">
                {overview.pendingLeaves}
              </div>
              <div className="text-[11px] font-semibold text-amber-800 mt-0.5">
                Tap to review &amp; approve
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/hr/salary')}
            className="text-left px-5 py-4 rounded-2xl bg-[#EEF2FF] border border-indigo-200 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center gap-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/80 border border-indigo-200/80 flex items-center justify-center shrink-0">
              <DollarSign className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <div className="text-xs font-bold text-indigo-900">
                Payroll ({monthLabel} {overview.currentYear})
              </div>
              <div className="text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums leading-tight mt-0.5">
                ₹{Number(overview.totalPayroll || 0).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] font-semibold text-indigo-700 mt-0.5">
                {overview.paidSlips}/{overview.totalSlips} slips paid
              </div>
            </div>
          </button>
        </div>

        {/* 2. Quick Utility Strip */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800">
              <Building2 className="w-3.5 h-3.5 text-indigo-600" />
              {overview.departmentsCount} Departments
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800">
              <Award className="w-3.5 h-3.5 text-emerald-600" />
              {overview.designationsCount} Designations
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800">
              <FolderOpen className="w-3.5 h-3.5 text-amber-600" />
              {overview.documentsCount} Staff Documents
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/hr/setup?tab=DOCUMENTS')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold cursor-pointer transition"
            >
              <FileText className="w-3.5 h-3.5" />
              Documents Vault
            </button>
            <button
              type="button"
              onClick={() => navigate('/hr/reports')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold cursor-pointer transition"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              All HR Reports
            </button>
          </div>
        </div>

        {/* 3. Complete 7-Module Grid (01 to 07) */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.num}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all flex flex-col overflow-hidden"
              >
                {/* Card Header */}
                <div className={`px-5 py-4 ${mod.accentBg} border-b ${mod.accentBorder} flex items-start justify-between gap-3`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-11 h-11 rounded-2xl ${mod.iconBg} flex items-center justify-center shrink-0 shadow-xs`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-black uppercase tracking-wider text-slate-500">
                        Module {mod.num}
                      </div>
                      <h2 className="text-base font-black text-slate-900 truncate">
                        {mod.title}
                      </h2>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white/90 border border-slate-200 text-[11px] font-black text-slate-700 shrink-0">
                    {mod.badge}
                  </span>
                </div>

                {/* Card Body & Quick Links */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <p className="text-xs font-medium text-slate-500 leading-relaxed">
                    {mod.subtitle}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {mod.links.map((lnk) => (
                      <button
                        key={lnk.label}
                        type="button"
                        onClick={() => navigate(lnk.path)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 text-[11px] font-bold transition cursor-pointer"
                      >
                        {lnk.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(mod.primaryPath)}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#0B63CE] hover:bg-[#0952AD] text-white text-xs font-black flex items-center justify-center gap-2 transition cursor-pointer shadow-2xs"
                  >
                    <span>Open {mod.title}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default HRHubPage;
