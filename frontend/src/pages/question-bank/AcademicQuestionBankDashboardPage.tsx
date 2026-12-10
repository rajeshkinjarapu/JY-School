import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Layers,
  BookOpen,
  FileText,
  Hourglass,
  Zap,
  PlusCircle,
  FilePlus2,
  Upload,
  Settings2,
  Eye,
  Clock,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { useAuth } from '../../hooks/useAuth';

interface Summary {
  totalQuestions: number;
  totalSubjects: number;
  totalPapers: number;
  pendingQuestions: number;
}

interface SubjectRow {
  subjectId: string;
  subjectName: string;
  questions: number;
  chapters: number;
}

interface ActivityRow {
  type: string;
  status: string;
  message: string;
  by: string;
  timestamp: string;
}

const formatNumber = (n: number) => (n ?? 0).toLocaleString('en-IN');

const formatTime = (ts: string) => {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  const isYesterday = d.toDateString() === y.toDateString();
  const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  if (sameDay) return `Today, ${time}`;
  if (isYesterday) return `Yesterday, ${time}`;
  return `${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${time}`;
};

const activityIcon = (row: ActivityRow) => {
  if (row.type === 'PAPER') return { Icon: FileText, cls: 'bg-blue-50 text-blue-600 border-blue-100' };
  if (row.status === 'PENDING') return { Icon: Hourglass, cls: 'bg-violet-50 text-violet-600 border-violet-100' };
  if (row.status === 'REJECTED') return { Icon: Clock, cls: 'bg-rose-50 text-rose-600 border-rose-100' };
  return { Icon: PlusCircle, cls: 'bg-emerald-50 text-emerald-600 border-emerald-100' };
};

export const AcademicQuestionBankDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const [summary, setSummary] = useState<Summary>({
    totalQuestions: 0,
    totalSubjects: 0,
    totalPapers: 0,
    pendingQuestions: 0,
  });
  const [subjectWise, setSubjectWise] = useState<SubjectRow[]>([]);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get('/api/academic-question-bank/stats/dashboard');
      const body = res.data?.data ?? res.data ?? {};
      setSummary({
        totalQuestions: body?.summary?.totalQuestions ?? 0,
        totalSubjects: body?.summary?.totalSubjects ?? 0,
        totalPapers: body?.summary?.totalPapers ?? 0,
        pendingQuestions: body?.summary?.pendingQuestions ?? 0,
      });
      setSubjectWise(Array.isArray(body?.subjectWise) ? body.subjectWise : []);
      setActivity(Array.isArray(body?.recentActivity) ? body.recentActivity : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const statCards = [
    {
      label: 'Total Questions',
      value: summary.totalQuestions,
      Icon: Layers,
      cardCls: 'bg-indigo-50/70 border-indigo-100',
      iconCls: 'bg-indigo-100 text-indigo-600',
    },
    {
      label: 'Subjects',
      value: summary.totalSubjects,
      Icon: BookOpen,
      cardCls: 'bg-emerald-50/70 border-emerald-100',
      iconCls: 'bg-emerald-100 text-emerald-600',
    },
    {
      label: 'Generated Papers',
      value: summary.totalPapers,
      Icon: FileText,
      cardCls: 'bg-amber-50/70 border-amber-100',
      iconCls: 'bg-amber-100 text-amber-600',
    },
    {
      label: 'Pending Review',
      value: summary.pendingQuestions,
      Icon: Hourglass,
      cardCls: 'bg-violet-50/70 border-violet-100',
      iconCls: 'bg-violet-100 text-violet-600',
    },
  ];

  const quickActions = [
    {
      label: 'Add New Question',
      Icon: PlusCircle,
      to: '/question-bank/academic?add=1',
      primary: true,
    },
    { label: 'Create Question Paper', Icon: FilePlus2, to: '/question-bank/academic/builder', primary: false },
    { label: 'Import Questions', Icon: Upload, to: '/question-bank/academic/bulk-import', primary: false },
    { label: 'View Question Bank', Icon: BookOpen, to: '/question-bank/academic', primary: false },
    { label: 'Manage Question Types', Icon: Settings2, to: '/question-bank/academic/settings', primary: false },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="Academic Question Bank"
        icon={<Layers className="w-5 h-5" />}
        action={
          <button
            onClick={fetchData}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        }
      />

      <div className="p-4 sm:p-6 space-y-5 max-w-[1400px] mx-auto">
        {/* Summary cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {statCards.map((c) => (
            <div
              key={c.label}
              className={`rounded-2xl border ${c.cardCls} p-4 sm:p-5 flex items-center gap-4 shadow-sm`}
            >
              <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center shrink-0 ${c.iconCls}`}>
                <c.Icon className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div className="min-w-0">
                <div className="text-2xl sm:text-3xl font-black text-slate-800 leading-none">
                  {formatNumber(c.value)}
                </div>
                <div className="text-xs sm:text-sm font-semibold text-slate-500 mt-1 truncate">{c.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
            <h2 className="text-base sm:text-lg font-black text-slate-800">Quick Actions</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
            {quickActions.map((a) => (
              <Link
                key={a.label}
                to={a.to}
                className={
                  a.primary
                    ? 'flex flex-col items-center justify-center gap-2 px-3 py-5 rounded-xl bg-gradient-to-b from-blue-900 to-indigo-900 text-white shadow-md hover:shadow-lg hover:from-blue-800 transition-all border border-blue-900'
                    : 'flex flex-col items-center justify-center gap-2 px-3 py-5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-blue-300 hover:shadow-md transition-all'
                }
              >
                <a.Icon className={`w-7 h-7 ${a.primary ? 'text-white' : 'text-blue-800'}`} />
                <span className={`text-xs sm:text-sm font-bold text-center ${a.primary ? 'text-white' : 'text-slate-800'}`}>
                  {a.label}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom row */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* Subject wise summary */}
          <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="flex items-center gap-2 px-4 sm:px-5 py-4 border-b border-slate-100">
              <BookOpen className="w-5 h-5 text-blue-800" />
              <h2 className="text-base font-black text-slate-800">Subject Wise Question Summary</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                    <th className="text-left font-bold px-4 sm:px-5 py-3 w-12">#</th>
                    <th className="text-left font-bold px-4 sm:px-5 py-3">Subject</th>
                    <th className="text-right font-bold px-4 sm:px-5 py-3">Questions</th>
                    <th className="text-right font-bold px-4 sm:px-5 py-3">Chapters</th>
                    <th className="text-center font-bold px-4 sm:px-5 py-3 w-24">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="text-center py-10 text-slate-400 font-medium">
                        Loading...
                      </td>
                    </tr>
                  ) : subjectWise.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-10 text-slate-400 font-medium">
                        No questions added yet.
                      </td>
                    </tr>
                  ) : (
                    subjectWise.map((s, i) => (
                      <tr key={s.subjectId} className="border-t border-slate-100 hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 sm:px-5 py-3 text-slate-400 font-semibold">{i + 1}</td>
                        <td className="px-4 sm:px-5 py-3 font-bold text-slate-700">{s.subjectName}</td>
                        <td className="px-4 sm:px-5 py-3 text-right font-semibold text-slate-600">
                          {formatNumber(s.questions)}
                        </td>
                        <td className="px-4 sm:px-5 py-3 text-right font-semibold text-slate-600">{s.chapters}</td>
                        <td className="px-4 sm:px-5 py-3 text-center">
                          <button
                            onClick={() => navigate(`/question-bank/academic?subjectId=${s.subjectId}`)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-blue-700 hover:bg-blue-50 transition-colors"
                            title="View questions"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-4 sm:px-5 py-3 border-t border-slate-100">
              <Link
                to="/question-bank/academic"
                className="inline-flex items-center gap-1 text-sm font-bold text-blue-800 hover:text-blue-600 transition-colors"
              >
                View All Subjects <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Recent activity */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-800" />
                <h2 className="text-base font-black text-slate-800">Recent Activity</h2>
              </div>
              <Link
                to="/question-bank/academic/papers"
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-800 hover:text-blue-600"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="flex-1 divide-y divide-slate-100">
              {loading ? (
                <div className="text-center py-10 text-slate-400 font-medium text-sm">Loading...</div>
              ) : activity.length === 0 ? (
                <div className="text-center py-10 text-slate-400 font-medium text-sm">No recent activity.</div>
              ) : (
                activity.map((row, i) => {
                  const { Icon, cls } = activityIcon(row);
                  return (
                    <div key={i} className="flex items-start gap-3 px-4 sm:px-5 py-3">
                      <div className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${cls}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-700 leading-snug truncate">{row.message}</p>
                        <p className="text-[11px] text-slate-400 font-medium mt-0.5">{formatTime(row.timestamp)}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {isAdmin && summary.pendingQuestions > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Hourglass className="w-5 h-5 text-amber-600" />
              <p className="text-sm font-bold text-amber-800">
                {formatNumber(summary.pendingQuestions)} question(s) awaiting your review.
              </p>
            </div>
            <Link
              to="/question-bank/academic/review"
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors"
            >
              Review Now
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default AcademicQuestionBankDashboardPage;
