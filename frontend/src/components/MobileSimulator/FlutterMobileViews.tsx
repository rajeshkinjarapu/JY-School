import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BadgeCheck,
  BarChart3,
  BookOpen,
  Calendar,
  ChevronRight,
  CreditCard,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Megaphone,
  MessageSquare,
  Phone,
  Receipt,
  RefreshCw,
  School,
  Search,
  Settings,
  TrendingUp,
  UserPlus,
  Wallet,
} from 'lucide-react';
import api from '../../api/axios';
import { getPhotoUrl } from '../../utils/photo';

export type NativeMobileViewKey =
  | 'exam'
  | 'finance'
  | 'students'
  | 'teachers'
  | 'classes'
  | 'admissions'
  | 'transactions'
  | 'announcements';

interface CommonProps {
  large?: boolean;
  onNavigate: (title: string, route: string, nativeKey?: NativeMobileViewKey) => void;
}

const formatInr = (n: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);

const resolveAppIcon = (filename: string): string => {
  const apiPath = `/app-icons/${encodeURIComponent(filename)}`;
  return getPhotoUrl(apiPath) || apiPath;
};

const MiniIconImg: React.FC<{
  filename?: string;
  fallback: React.ElementType;
  color: string;
  sizeClass: string;
}> = ({ filename, fallback: Icon, color, sizeClass }) => {
  const [failed, setFailed] = useState(false);
  if (!filename || failed) {
    return <Icon className={sizeClass} style={{ color }} />;
  }
  return (
    <img
      src={resolveAppIcon(filename)}
      alt=""
      className="w-full h-full object-cover"
      onError={() => setFailed(true)}
    />
  );
};

const LoadingState: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-500">
    <RefreshCw className="w-5 h-5 text-indigo-600 animate-spin" />
    <span className="text-[10px] font-bold">{label}</span>
  </div>
);

/* ─────────────────────────── EXAM HUB (ExaminationDashboardScreen) ─────────────────────────── */
export const FlutterExamHubView: React.FC<CommonProps> = ({ large, onNavigate }) => {
  const cards: Array<{
    title: string;
    icon: React.ElementType;
    asset?: string;
    color: string;
    route: string;
    native?: NativeMobileViewKey;
  }> = [
    { title: 'Examination', icon: Calendar, color: '#4F46E5', route: '/exams' },
    { title: 'Admit Cards', icon: BadgeCheck, color: '#0EA5E9', route: '/teacher/admit-cards' },
    { title: 'Question Papers', icon: FileText, asset: 'question papers.png', color: '#F59E0B', route: '/question-bank' },
    { title: 'Marks Entry', icon: FileSpreadsheet, asset: 'marks entry.png', color: '#10B981', route: '/exams' },
    { title: 'Results', icon: Award, asset: 'results.png', color: '#8B5CF6', route: '/exams' },
    { title: 'Progress Cards', icon: BookOpen, asset: 'progress card.png', color: '#F43F5E', route: '/exams/progress-card-settings' },
    { title: 'Answer Key', icon: KeyRound, asset: 'answer key.png', color: '#F59E0B', route: '/question-bank/saved-papers' },
    { title: 'Slip Tests', icon: FileCheck2, color: '#06B6D4', route: '/office-tools/slip-test' },
    { title: 'Send Marks SMS', icon: MessageSquare, color: '#EC4899', route: '/announcements' },
    { title: 'Overview', icon: BarChart3, asset: 'overview.png', color: '#F97316', route: '/exams' },
    { title: 'Settings', icon: Settings, asset: 'settings.png', color: '#64748B', route: '/exams/customize-cards' },
    { title: 'Online Exam', icon: FileText, asset: 'online exam.png', color: '#4F46E5', route: '/competitive-exams' },
  ];

  return (
    <div className={`h-full overflow-y-auto bg-[#F4F7FC] ${large ? 'p-3' : 'p-2'}`}>
      <div className={`grid grid-cols-2 ${large ? 'gap-2.5' : 'gap-2'}`}>
        {cards.map((c) => (
          <button
            key={c.title}
            type="button"
            onClick={() => onNavigate(c.title, c.route, c.native)}
            className={`group flex flex-col items-center justify-center ${large ? 'p-3 rounded-2xl' : 'p-2 rounded-xl'} bg-white border border-slate-200/80 shadow-xs hover:border-indigo-300 active:scale-[0.97] transition cursor-pointer outline-none`}
            style={{ boxShadow: `0 3px 10px ${c.color}18` }}
          >
            <div
              className={`${large ? 'w-12 h-12 rounded-2xl mb-2' : 'w-9 h-9 rounded-xl mb-1.5'} overflow-hidden flex items-center justify-center shrink-0`}
              style={{ backgroundColor: `${c.color}16`, border: `1.5px solid ${c.color}30` }}
            >
              <MiniIconImg
                filename={c.asset}
                fallback={c.icon}
                color={c.color}
                sizeClass={large ? 'w-6 h-6' : 'w-[18px] h-[18px]'}
              />
            </div>
            <span className={`${large ? 'text-[10.5px]' : 'text-[8.5px]'} font-extrabold text-slate-800 text-center leading-tight line-clamp-2`}>
              {c.title}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

/* ─────────────────────────── FINANCE HUB (FinanceScreen) ─────────────────────────── */
export const FlutterFinanceHubView: React.FC<CommonProps> = ({ large, onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [totalCollected, setTotalCollected] = useState(0);
  const [todayCollected, setTodayCollected] = useState(0);
  const [pendingDues, setPendingDues] = useState(0);
  const [totalExpected, setTotalExpected] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const [payRes, structRes, dashRes] = await Promise.allSettled([
          api.get('/api/fees/payments?limit=500'),
          api.get('/api/fees/structures'),
          api.get('/api/dashboard/admin'),
        ]);
        if (!active) return;

        let collected = 0;
        let todaySum = 0;
        let expected = 0;
        const todayStr = new Date().toISOString().slice(0, 10);

        if (payRes.status === 'fulfilled') {
          const raw = (payRes.value as any)?.data?.data || (payRes.value as any)?.data || [];
          const list: any[] = Array.isArray(raw) ? raw : [];
          for (const p of list) {
            const amt = Number(p.amountPaid ?? 0) || 0;
            collected += amt;
            const dStr = String(p.paymentDate || p.createdAt || '').slice(0, 10);
            if (dStr === todayStr) todaySum += amt;
          }
        }
        if (structRes.status === 'fulfilled') {
          const raw = (structRes.value as any)?.data?.data || (structRes.value as any)?.data || [];
          const list: any[] = Array.isArray(raw) ? raw : [];
          for (const s of list) {
            expected += Number(s.amount ?? 0) || 0;
          }
        }
        if (dashRes.status === 'fulfilled') {
          const d = (dashRes.value as any)?.data?.data || (dashRes.value as any)?.data || {};
          if (d.totalRevenue != null) collected = Number(d.totalRevenue) || collected;
        }
        setTotalCollected(collected);
        setTodayCollected(todaySum);
        setTotalExpected(expected);
        setPendingDues(Math.max(0, expected - collected));
      } catch {
        // Ignore
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const rate = totalExpected > 0 ? Math.min(100, Math.round((totalCollected / totalExpected) * 100)) : 0;

  const actions: Array<{
    title: string;
    subtitle: string;
    icon: React.ElementType;
    color: string;
    route: string;
    native?: NativeMobileViewKey;
  }> = [
    { title: 'Collect Fee', subtitle: 'Record payment', icon: Wallet, color: '#10B981', route: '/collect-payment' },
    { title: 'Transactions', subtitle: 'Receipts & logs', icon: Receipt, color: '#F59E0B', route: '/fee-payment', native: 'transactions' },
    { title: 'Pending Fees', subtitle: 'Approvals & dues', icon: CreditCard, color: '#EF4444', route: '/finance/pending-approvals' },
    { title: 'Reports', subtitle: 'Finance analytics', icon: TrendingUp, color: '#6366F1', route: '/reports' },
    { title: 'Fee Setup', subtitle: 'Groups & heads', icon: Settings, color: '#0EA5E9', route: '/finance' },
    { title: 'Staff Payroll', subtitle: 'Salaries & slips', icon: School, color: '#8B5CF6', route: '/hr/salary' },
  ];

  if (loading) return <LoadingState label="Loading finance..." />;

  return (
    <div className={`h-full overflow-y-auto bg-[#F4F7FC] ${large ? 'p-3 space-y-3' : 'p-2 space-y-2'}`}>
      {/* Flutter Navy Revenue Hero Card */}
      <div className={`bg-gradient-to-br from-[#00114F] via-[#0B1F54] to-[#1E3A8A] ${large ? 'rounded-2xl p-3.5' : 'rounded-xl p-2.5'} text-white shadow-md`}>
        <div className="flex items-center justify-between mb-1">
          <span className={`${large ? 'text-[9px]' : 'text-[7px]'} font-bold uppercase tracking-wider text-slate-300`}>
            Total Collected
          </span>
          <span className={`${large ? 'text-[9px]' : 'text-[7px]'} font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300`}>
            {rate}% Rate
          </span>
        </div>
        <div className={`${large ? 'text-[22px]' : 'text-[17px]'} font-black tracking-tight text-white leading-none mb-2`}>
          {formatInr(totalCollected)}
        </div>
        <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden mb-2.5">
          <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${rate}%` }} />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div className="rounded-lg bg-white/10 px-2 py-1">
            <div className={`${large ? 'text-[7.5px]' : 'text-[6px]'} text-sky-200 font-semibold`}>Today</div>
            <div className={`${large ? 'text-[11px]' : 'text-[9px]'} font-black`}>{formatInr(todayCollected)}</div>
          </div>
          <div className="rounded-lg bg-white/10 px-2 py-1">
            <div className={`${large ? 'text-[7.5px]' : 'text-[6px]'} text-rose-200 font-semibold`}>Pending</div>
            <div className={`${large ? 'text-[11px]' : 'text-[9px]'} font-black`}>{formatInr(pendingDues)}</div>
          </div>
        </div>
      </div>

      {/* Flutter 2-Column Finance Quick Tiles */}
      <div className={`${large ? 'text-[11px]' : 'text-[8.5px]'} font-black text-slate-800 px-0.5`}>
        Quick Actions
      </div>
      <div className={`grid grid-cols-2 ${large ? 'gap-2' : 'gap-1.5'}`}>
        {actions.map((a) => {
          const Icon = a.icon;
          return (
            <button
              key={a.title}
              type="button"
              onClick={() => onNavigate(a.title, a.route, a.native)}
              className={`flex flex-col items-start text-left ${large ? 'p-2.5 rounded-2xl' : 'p-2 rounded-xl'} bg-white border border-slate-200 shadow-xs hover:border-indigo-300 active:scale-[0.97] transition cursor-pointer outline-none`}
            >
              <div
                className={`${large ? 'w-8 h-8 rounded-xl mb-1.5' : 'w-[26px] h-[26px] rounded-lg mb-1'} flex items-center justify-center`}
                style={{ backgroundColor: `${a.color}18` }}
              >
                <Icon className={large ? 'w-4 h-4' : 'w-3.5 h-3.5'} style={{ color: a.color }} />
              </div>
              <div className={`${large ? 'text-[10.5px]' : 'text-[8.5px]'} font-black text-slate-900 leading-tight truncate w-full`}>
                {a.title}
              </div>
              <div className={`${large ? 'text-[8px]' : 'text-[6.5px]'} text-slate-500 font-medium truncate w-full`}>
                {a.subtitle}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ─────────────────────────── STUDENTS LIST (StudentsScreen) ─────────────────────────── */
export const FlutterStudentsListView: React.FC<CommonProps> = ({ large, onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<any[]>([]);
  const [q, setQ] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res: any = await api.get('/api/students?limit=200');
        const raw = res?.data?.data || res?.data || [];
        if (active) setStudents(Array.isArray(raw) ? raw : []);
      } catch {
        if (active) setStudents([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return students;
    return students.filter((st) => {
      const name = String(st.user?.name || st.name || '').toLowerCase();
      const roll = String(st.rollNo || '').toLowerCase();
      const cls = `${st.class?.name || ''} ${st.class?.section || ''}`.toLowerCase();
      return name.includes(s) || roll.includes(s) || cls.includes(s);
    });
  }, [students, q]);

  return (
    <div className="h-full flex flex-col bg-[#F4F7FC]">
      <div className={`shrink-0 ${large ? 'p-2.5' : 'p-2'} bg-white border-b border-slate-200 flex items-center gap-1.5`}>
        <div className="relative flex-1">
          <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search student..."
            className={`w-full pl-6 pr-2 ${large ? 'py-1.5 text-[10.5px]' : 'py-1 text-[8.5px]'} rounded-lg bg-[#F8FAFC] border border-slate-200 outline-none focus:border-indigo-500`}
          />
        </div>
        <span className="px-1.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[8px] font-black shrink-0">
          {filtered.length}
        </span>
      </div>

      <div className={`flex-1 overflow-y-auto ${large ? 'p-2.5 space-y-2' : 'p-1.5 space-y-1.5'}`}>
        {loading ? (
          <LoadingState label="Loading students..." />
        ) : filtered.length === 0 ? (
          <div className="text-center py-8 text-[9.5px] text-slate-500 font-semibold">No students found</div>
        ) : (
          filtered.slice(0, 60).map((st) => {
            const name = st.user?.name || st.name || 'Student';
            const cls = st.class ? `${st.class.name || ''}${st.class.section ? `-${st.class.section}` : ''}` : '';
            const photo = getPhotoUrl(st.user?.photoUrl || st.photoUrl);
            const phone = st.user?.phone || st.phone;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onNavigate(name, `/students/${st.id}`)}
                className={`w-full flex items-center gap-2 ${large ? 'p-2.5 rounded-2xl' : 'p-1.5 rounded-xl'} bg-white border border-slate-200/80 shadow-xs hover:border-indigo-300 text-left cursor-pointer outline-none`}
              >
                <div className={`${large ? 'w-9 h-9 rounded-xl' : 'w-7 h-7 rounded-lg'} bg-indigo-50 text-indigo-700 font-black text-[10px] overflow-hidden shrink-0 flex items-center justify-center border border-indigo-100`}>
                  {photo ? (
                    <img src={photo} alt="" className="w-full h-full object-cover" />
                  ) : (
                    name[0]?.toUpperCase() || 'S'
                  )}
                </div>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className={`${large ? 'text-[10.5px]' : 'text-[8.5px]'} font-extrabold text-slate-900 truncate`}>
                    {name}
                  </div>
                  <div className={`${large ? 'text-[8.5px]' : 'text-[6.8px]'} text-slate-500 font-medium truncate`}>
                    {[cls, st.rollNo ? `Roll ${st.rollNo}` : ''].filter(Boolean).join(' • ') || 'Student'}
                  </div>
                </div>
                {phone ? (
                  <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                ) : (
                  <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

/* ─────────────────────────── TEACHERS LIST (TeachersScreen) ─────────────────────────── */
export const FlutterTeachersListView: React.FC<CommonProps> = ({ large, onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [q, setQ] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res: any = await api.get('/api/teachers?limit=200');
        const raw = res?.data?.data || res?.data || [];
        if (active) setTeachers(Array.isArray(raw) ? raw : []);
      } catch {
        if (active) setTeachers([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return teachers;
    return teachers.filter((t) => {
      const hay = `${t.user?.name || ''} ${t.employeeId || ''} ${t.specialization || ''} ${t.qualification || ''}`.toLowerCase();
      return hay.includes(s);
    });
  }, [teachers, q]);

  return (
    <div className="h-full flex flex-col bg-[#F4F7FC]">
      <div className={`shrink-0 ${large ? 'p-2.5' : 'p-2'} bg-white border-b border-slate-200 flex items-center gap-1.5`}>
        <div className="relative flex-1">
          <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search teacher..."
            className={`w-full pl-6 pr-2 ${large ? 'py-1.5 text-[10.5px]' : 'py-1 text-[8.5px]'} rounded-lg bg-[#F8FAFC] border border-slate-200 outline-none focus:border-emerald-500`}
          />
        </div>
        <span className="px-1.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[8px] font-black shrink-0">
          {filtered.length}
        </span>
      </div>

      <div className={`flex-1 overflow-y-auto ${large ? 'p-2.5 space-y-2' : 'p-1.5 space-y-1.5'}`}>
        {loading ? (
          <LoadingState label="Loading teachers..." />
        ) : filtered.length === 0 ? (
          <div className="text-center py-8 text-[9.5px] text-slate-500 font-semibold">No teachers found</div>
        ) : (
          filtered.map((t) => {
            const name = t.user?.name || t.name || 'Teacher';
            const photo = getPhotoUrl(t.user?.photoUrl || t.photoUrl);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onNavigate(name, `/teachers/${t.id}`)}
                className={`w-full flex items-center gap-2 ${large ? 'p-2.5 rounded-2xl' : 'p-1.5 rounded-xl'} bg-white border border-slate-200/80 shadow-xs hover:border-emerald-300 text-left cursor-pointer outline-none`}
              >
                <div className={`${large ? 'w-9 h-9 rounded-xl' : 'w-7 h-7 rounded-lg'} bg-emerald-50 text-emerald-700 font-black text-[10px] overflow-hidden shrink-0 flex items-center justify-center border border-emerald-100`}>
                  {photo ? (
                    <img src={photo} alt="" className="w-full h-full object-cover" />
                  ) : (
                    name[0]?.toUpperCase() || 'T'
                  )}
                </div>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className={`${large ? 'text-[10.5px]' : 'text-[8.5px]'} font-extrabold text-slate-900 truncate`}>
                    {name}
                  </div>
                  <div className={`${large ? 'text-[8.5px]' : 'text-[6.8px]'} text-slate-500 font-medium truncate`}>
                    {[t.employeeId, t.specialization || t.qualification].filter(Boolean).join(' • ') || 'Faculty'}
                  </div>
                </div>
                <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

/* ─────────────────────────── CLASSES GRID (ClassesScreen) ─────────────────────────── */
export const FlutterClassesView: React.FC<CommonProps> = ({ large, onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<any[]>([]);
  const gradients = [
    'from-indigo-600 to-violet-600',
    'from-emerald-600 to-teal-600',
    'from-amber-500 to-orange-600',
    'from-rose-500 to-pink-600',
    'from-sky-500 to-blue-600',
    'from-purple-600 to-indigo-600',
  ];

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res: any = await api.get('/api/classes');
        const raw = res?.data?.data || res?.data || [];
        if (active) setClasses(Array.isArray(raw) ? raw : []);
      } catch {
        if (active) setClasses([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (loading) return <LoadingState label="Loading classes..." />;

  return (
    <div className={`h-full overflow-y-auto bg-[#F4F7FC] ${large ? 'p-3' : 'p-2'}`}>
      <div className={`grid grid-cols-2 ${large ? 'gap-2.5' : 'gap-1.5'}`}>
        {classes.map((c, idx) => {
          const count = c._count?.students ?? c.studentCount ?? 0;
          const title = `${c.name || 'Class'}${c.section ? ` - ${c.section}` : ''}`;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onNavigate(title, `/classes/${c.id}`)}
              className={`bg-gradient-to-br ${gradients[idx % gradients.length]} text-white ${large ? 'p-3 rounded-2xl' : 'p-2 rounded-xl'} text-left shadow-sm active:scale-[0.97] transition cursor-pointer outline-none`}
            >
              <School className={large ? 'w-4 h-4 text-white/80 mb-1.5' : 'w-3.5 h-3.5 text-white/80 mb-1'} />
              <div className={`${large ? 'text-[11.5px]' : 'text-[9.5px]'} font-black truncate`}>{title}</div>
              <div className={`${large ? 'text-[8.5px]' : 'text-[7px]'} text-white/85 font-semibold`}>
                {count} Students
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ─────────────────────────── ADMISSIONS (AdmissionsListScreen) ─────────────────────────── */
export const FlutterAdmissionsView: React.FC<CommonProps> = ({ large, onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res: any = await api.get('/api/admissions');
        const raw = res?.data?.data || res?.data || [];
        if (active) setItems(Array.isArray(raw) ? raw : []);
      } catch {
        if (active) setItems([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (loading) return <LoadingState label="Loading admissions..." />;

  return (
    <div className={`h-full overflow-y-auto bg-[#F4F7FC] ${large ? 'p-2.5 space-y-2' : 'p-2 space-y-1.5'}`}>
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[8.5px] font-black text-slate-700 uppercase">Applications ({items.length})</span>
        <button
          type="button"
          onClick={() => onNavigate('New Admission', '/admissions/register')}
          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-indigo-600 text-white text-[7.5px] font-extrabold cursor-pointer outline-none"
        >
          <UserPlus className="w-2.5 h-2.5" />
          New
        </button>
      </div>
      {items.length === 0 ? (
        <div className="text-center py-8 text-[9.5px] text-slate-500 font-semibold">No admission applications</div>
      ) : (
        items.slice(0, 40).map((a) => {
          const status = String(a.status || 'PENDING').toUpperCase();
          const badge =
            status === 'APPROVED'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : status === 'REJECTED'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-amber-50 text-amber-700 border-amber-200';
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => onNavigate('Admissions', '/admissions')}
              className={`w-full flex items-center justify-between gap-2 ${large ? 'p-2.5 rounded-2xl' : 'p-2 rounded-xl'} bg-white border border-slate-200 text-left cursor-pointer outline-none`}
            >
              <div className="min-w-0">
                <div className={`${large ? 'text-[10.5px]' : 'text-[8.5px]'} font-extrabold text-slate-900 truncate`}>
                  {a.studentName || a.name || 'Applicant'}
                </div>
                <div className={`${large ? 'text-[8px]' : 'text-[6.8px]'} text-slate-500 font-medium truncate`}>
                  {a.className || a.applyingClass || ''} {a.phone ? `• ${a.phone}` : ''}
                </div>
              </div>
              <span className={`px-1.5 py-0.5 rounded-md border text-[6.5px] font-black shrink-0 ${badge}`}>
                {status}
              </span>
            </button>
          );
        })
      )}
    </div>
  );
};

/* ─────────────────────────── TRANSACTIONS (TransactionsScreen) ─────────────────────────── */
export const FlutterTransactionsView: React.FC<CommonProps> = ({ large, onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res: any = await api.get('/api/fees/payments?limit=50');
        const raw = res?.data?.data || res?.data || [];
        if (active) setItems(Array.isArray(raw) ? raw : []);
      } catch {
        if (active) setItems([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (loading) return <LoadingState label="Loading receipts..." />;

  return (
    <div className={`h-full overflow-y-auto bg-[#F4F7FC] ${large ? 'p-2.5 space-y-2' : 'p-2 space-y-1.5'}`}>
      {items.length === 0 ? (
        <div className="text-center py-8 text-[9.5px] text-slate-500 font-semibold">No recent transactions</div>
      ) : (
        items.slice(0, 40).map((p) => {
          const name = p.student?.user?.name || p.studentName || 'Student';
          const amt = Number(p.amountPaid ?? 0) || 0;
          const date = String(p.paymentDate || p.createdAt || '').slice(0, 10);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onNavigate('Transactions', '/fee-payment')}
              className={`w-full flex items-center gap-2 ${large ? 'p-2.5 rounded-2xl' : 'p-2 rounded-xl'} bg-white border border-slate-200 text-left cursor-pointer outline-none`}
            >
              <div className={`${large ? 'w-8 h-8 rounded-xl' : 'w-[26px] h-[26px] rounded-lg'} bg-sky-50 text-sky-600 flex items-center justify-center shrink-0`}>
                <Receipt className={large ? 'w-4 h-4' : 'w-3 h-3'} />
              </div>
              <div className="min-w-0 flex-1 leading-tight">
                <div className={`${large ? 'text-[10px]' : 'text-[8.2px]'} font-extrabold text-slate-900 truncate`}>{name}</div>
                <div className={`${large ? 'text-[8px]' : 'text-[6.5px]'} text-slate-500 font-medium truncate`}>
                  {p.receiptNo || '#'} • {date}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className={`${large ? 'text-[10.5px]' : 'text-[8.5px]'} font-black text-emerald-600`}>
                  +{formatInr(amt)}
                </div>
                <div className="text-[6px] font-bold text-slate-500 uppercase">
                  {p.paymentMethod || p.method || 'PAID'}
                </div>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
};

/* ─────────────────────────── ANNOUNCEMENTS (AnnouncementsScreen) ─────────────────────────── */
export const FlutterAnnouncementsView: React.FC<CommonProps> = ({ large }) => {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res: any = await api.get('/api/announcements?limit=25');
        const raw = res?.data?.data || res?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : Array.isArray(raw?.announcements) ? raw.announcements : [];
        if (active) setItems(list);
      } catch {
        if (active) setItems([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (loading) return <LoadingState label="Loading notices..." />;

  return (
    <div className={`h-full overflow-y-auto bg-[#F4F7FC] ${large ? 'p-2.5 space-y-2.5' : 'p-2 space-y-2'}`}>
      {items.length === 0 ? (
        <div className="text-center py-8 text-[9.5px] text-slate-500 font-semibold">No announcements yet</div>
      ) : (
        items.map((a) => {
          const imgRaw = a.imageUrl || a.image || a.posterUrl || (Array.isArray(a.attachments) ? a.attachments[0] : '');
          const img = imgRaw && typeof imgRaw === 'string' && !imgRaw.toLowerCase().endsWith('.pdf') ? getPhotoUrl(imgRaw) || imgRaw : '';
          return (
            <div key={a.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              {img && (
                <img src={img} alt="" className={`w-full ${large ? 'h-24' : 'h-16'} object-cover`} />
              )}
              <div className={large ? 'p-2.5' : 'p-2'}>
                <div className="flex items-start gap-1.5">
                  <Megaphone className="w-3 h-3 text-amber-500 shrink-0 mt-0.5" />
                  <div className={`${large ? 'text-[10.5px]' : 'text-[8.5px]'} font-black text-slate-900 leading-tight`}>
                    {a.title || 'Announcement'}
                  </div>
                </div>
                {a.content && (
                  <p className={`${large ? 'text-[8.5px]' : 'text-[7px]'} text-slate-600 mt-1 line-clamp-2 leading-snug`}>
                    {a.content}
                  </p>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export const FlutterMobileViewRouter: React.FC<{
  viewKey: NativeMobileViewKey;
  large?: boolean;
  onNavigate: (title: string, route: string, nativeKey?: NativeMobileViewKey) => void;
}> = ({ viewKey, large, onNavigate }) => {
  switch (viewKey) {
    case 'exam':
      return <FlutterExamHubView large={large} onNavigate={onNavigate} />;
    case 'finance':
      return <FlutterFinanceHubView large={large} onNavigate={onNavigate} />;
    case 'students':
      return <FlutterStudentsListView large={large} onNavigate={onNavigate} />;
    case 'teachers':
      return <FlutterTeachersListView large={large} onNavigate={onNavigate} />;
    case 'classes':
      return <FlutterClassesView large={large} onNavigate={onNavigate} />;
    case 'admissions':
      return <FlutterAdmissionsView large={large} onNavigate={onNavigate} />;
    case 'transactions':
      return <FlutterTransactionsView large={large} onNavigate={onNavigate} />;
    case 'announcements':
      return <FlutterAnnouncementsView large={large} onNavigate={onNavigate} />;
  }
};
