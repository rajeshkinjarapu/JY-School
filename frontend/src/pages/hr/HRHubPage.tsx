import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CalendarCheck,
  ClipboardCheck,
  DollarSign,
  FileText,
  FolderOpen,
  MessageCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { getPhotoUrl } from '../../utils/photo';
import { useModuleVisuals } from '../../contexts/GlobalVisualsContext';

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

const HR_NAV_LINKS = [
  { visualKey: 'staff-directory', label: 'Staff Directory', path: '/hr/staff', icon: Users, badgeCls: 'bg-indigo-100 text-indigo-700', hoverCls: 'hover:border-indigo-300 hover:bg-indigo-50/70' },
  { visualKey: 'attendance', label: 'Attendance', path: '/teacher-attendance', icon: CalendarCheck, badgeCls: 'bg-emerald-100 text-emerald-700', hoverCls: 'hover:border-emerald-300 hover:bg-emerald-50/70' },
  { visualKey: 'leaves', label: 'Leaves', path: '/leave', icon: ClipboardCheck, badgeCls: 'bg-amber-100 text-amber-700', hoverCls: 'hover:border-amber-300 hover:bg-amber-50/70' },
  { visualKey: 'payroll', label: 'Payroll', path: '/hr/salary', icon: Wallet, badgeCls: 'bg-violet-100 text-violet-700', hoverCls: 'hover:border-violet-300 hover:bg-violet-50/70' },
  { visualKey: 'depts-docs', label: 'Depts & Docs', path: '/hr/setup', icon: FolderOpen, badgeCls: 'bg-sky-100 text-sky-700', hoverCls: 'hover:border-sky-300 hover:bg-sky-50/70' },
  { visualKey: 'biometric', label: 'Biometric', path: '/hr/biometric', icon: UserCheck, badgeCls: 'bg-teal-100 text-teal-700', hoverCls: 'hover:border-teal-300 hover:bg-teal-50/70' },
  { visualKey: 'pf-esi', label: 'PF & ESI', path: '/hr/pf-esi', icon: ShieldCheck, badgeCls: 'bg-rose-100 text-rose-700', hoverCls: 'hover:border-rose-300 hover:bg-rose-50/70' },
  { visualKey: 'performance', label: 'Performance', path: '/hr/performance', icon: TrendingUp, badgeCls: 'bg-purple-100 text-purple-700', hoverCls: 'hover:border-purple-300 hover:bg-purple-50/70' },
  { visualKey: 'hr-reports', label: 'HR Reports', path: '/hr/reports', icon: BarChart3, badgeCls: 'bg-blue-100 text-blue-700', hoverCls: 'hover:border-blue-300 hover:bg-blue-50/70' },
];

export const HRHubPage: React.FC = () => {
  const navigate = useNavigate();
  const { getCustomUrl } = useModuleVisuals('hr-hub');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [staffList, setStaffList] = useState<any[]>([]);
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

  const loadData = async (showToast = false) => {
    try {
      setLoading(true);
      const [overviewRes, teachersRes]: any[] = await Promise.all([
        api.get('/api/hr/overview').catch(() => null),
        api.get('/api/teachers?limit=250').catch(() => null),
      ]);
      if (overviewRes?.data) setOverview(overviewRes.data);
      const rawStaff = teachersRes?.data?.data ?? teachersRes?.data;
      if (Array.isArray(rawStaff)) setStaffList(rawStaff);
      if (showToast) toast.success('HR workspace refreshed');
    } catch {
      toast.error('Failed to load HR overview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredStaff = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return staffList;
    return staffList.filter((t) => {
      const name = String(t.user?.name || '').toLowerCase();
      const empId = String(t.employeeId || '').toLowerCase();
      const phone = String(t.user?.phone || '').toLowerCase();
      const spec = String(t.specialization || t.designation || '').toLowerCase();
      return name.includes(q) || empId.includes(q) || phone.includes(q) || spec.includes(q);
    });
  }, [staffList, searchTerm]);

  const monthLabel = MONTH_NAMES[(overview.currentMonth || 1) - 1] || 'Current';

  return (
    <div className="h-full flex flex-col bg-[#F4F7FC] text-slate-800 overflow-hidden">
      <PageHeader
        title="HR & Staff Management"
        icon={<Briefcase className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/hr/staff')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-black shadow-sm cursor-pointer transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Staff</span>
            </button>
            <button
              type="button"
              onClick={() => loadData(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold cursor-pointer transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        }
      />

      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4">
        {/* Full-Width Colourful HR Navigation Dock */}
        <div className="bg-white rounded-2xl border border-slate-200 p-2 grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2 shadow-2xs">
          {HR_NAV_LINKS.map((nav) => {
            const Icon = nav.icon;
            const customIconUrl = getCustomUrl(nav.visualKey);
            return (
              <button
                key={nav.path}
                type="button"
                onClick={() => navigate(nav.path)}
                className={`w-full flex items-center justify-center gap-2 px-2.5 py-2.5 rounded-xl text-xs font-extrabold text-slate-700 border border-slate-100 bg-slate-50/60 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-xs cursor-pointer ${nav.hoverCls}`}
              >
                {customIconUrl ? (
                  <img
                    src={customIconUrl}
                    alt={nav.label}
                    decoding="async"
                    className="w-6 h-6 rounded-lg object-cover shrink-0 border border-slate-200"
                  />
                ) : (
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${nav.badgeCls}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                )}
                <span className="truncate">{nav.label}</span>
              </button>
            );
          })}
        </div>

        {/* 4 Clean Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => navigate('/hr/staff')}
            className="text-left bg-white rounded-2xl border border-indigo-200/80 p-4 shadow-2xs hover:shadow-md transition cursor-pointer flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Active Staff</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{overview.totalStaff}</div>
              <div className="text-[11px] font-semibold text-indigo-600 mt-0.5">
                {overview.teachingCount} Teaching • {overview.nonTeachingCount} Non-Teaching
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/teacher-attendance')}
            className="text-left bg-white rounded-2xl border border-emerald-200/80 p-4 shadow-2xs hover:shadow-md transition cursor-pointer flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Present Today</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{overview.presentToday}</div>
              <div className="text-[11px] font-semibold text-emerald-600 mt-0.5">
                {overview.attendanceMarkedToday} marked today
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/leave')}
            className="text-left bg-white rounded-2xl border border-amber-200/80 p-4 shadow-2xs hover:shadow-md transition cursor-pointer flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Pending Leaves</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{overview.pendingLeaves}</div>
              <div className="text-[11px] font-semibold text-amber-600 mt-0.5">Tap to review queue</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/hr/salary')}
            className="text-left bg-white rounded-2xl border border-violet-200/80 p-4 shadow-2xs hover:shadow-md transition cursor-pointer flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Payroll ({monthLabel} {overview.currentYear})
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                ₹{Number(overview.totalPayroll || 0).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] font-semibold text-violet-600 mt-0.5">
                {overview.paidSlips}/{overview.totalSlips} slips paid
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
          </button>
        </div>

        {/* Live Staff Roster + Quick Tools */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left: Clean Active Staff Table */}
          <div className="xl:col-span-9 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black text-slate-900">Active Staff Directory</h2>
                <p className="text-[11px] text-slate-500">
                  {overview.departmentsCount} Departments • {overview.designationsCount} Designations • {overview.documentsCount} Documents
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search staff..."
                    className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <Link
                  to="/hr/staff"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-extrabold transition"
                >
                  <span>Full Directory</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[430px] overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                  <tr>
                    <th className="px-4 py-2.5 font-extrabold">Staff Member</th>
                    <th className="px-4 py-2.5 font-extrabold">Emp ID</th>
                    <th className="px-4 py-2.5 font-extrabold">Role / Specialization</th>
                    <th className="px-4 py-2.5 font-extrabold">Mobile</th>
                    <th className="px-4 py-2.5 font-extrabold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400 font-semibold">
                        No staff members match your search.
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.slice(0, 50).map((t) => {
                      const phone = String(t.user?.phone || '').trim();
                      const cleanWa = phone.replace(/\D/g, '');
                      const waUrl = cleanWa
                        ? `https://wa.me/${cleanWa.length === 10 ? `91${cleanWa}` : cleanWa}`
                        : '';
                      return (
                        <tr key={t.id} className="hover:bg-slate-50/80 transition">
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 font-black flex items-center justify-center overflow-hidden shrink-0">
                                {t.user?.photoUrl ? (
                                  <img
                                    src={getPhotoUrl(t.user.photoUrl)}
                                    alt={t.user?.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  String(t.user?.name || 'S').slice(0, 2).toUpperCase()
                                )}
                              </div>
                              <div className="font-extrabold text-slate-900">{t.user?.name || 'Staff'}</div>
                            </div>
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-600">{t.employeeId || '—'}</td>
                          <td className="px-4 py-2.5 font-semibold text-slate-700">
                            {t.specialization || t.designation || t.qualification || 'Faculty'}
                          </td>
                          <td className="px-4 py-2.5">
                            {phone ? (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-emerald-700 font-bold hover:underline"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>{phone}</span>
                              </a>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => navigate(`/teachers/${t.id}`)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-bold cursor-pointer transition"
                            >
                              Profile
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Compact HR Tools Sidebar */}
          <div className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">Quick HR Tools</h3>
            {[
              { label: 'Departments & Designations', path: '/hr/setup?tab=DEPARTMENTS', icon: Building2 },
              { label: 'Staff Documents Vault', path: '/hr/setup?tab=DOCUMENTS', icon: FolderOpen },
              { label: 'Exit & Experience Certs', path: '/hr/resignations', icon: FileText },
              { label: 'Staff Notices & Grievances', path: '/hr/communication', icon: MessageSquare },
              { label: 'Staff Performance & Appraisals', path: '/hr/performance', icon: Award },
            ].map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.path}
                  type="button"
                  onClick={() => navigate(tool.path)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200/80 hover:border-indigo-200 flex items-center justify-between gap-2 text-xs font-bold text-slate-800 hover:text-indigo-700 cursor-pointer transition"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Icon className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span className="truncate">{tool.label}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HRHubPage;
