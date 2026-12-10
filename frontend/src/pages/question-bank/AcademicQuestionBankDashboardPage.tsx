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
import { QuestionBankNav } from '../../components/UI/QuestionBankNav';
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

interface ClassObj {
  id: string;
  name: string;
  section: string;
}

interface SubjectObj {
  id: string;
  name: string;
  classId: string;
}

// Classes need an academic year. Reuse the Question Bank setting, else fall back to the current session.
const resolveAcademicYear = (): string => {
  try {
    const raw = localStorage.getItem('academic-qb-settings');
    const stored = raw ? JSON.parse(raw)?.defaultYear : '';
    if (stored) return String(stored);
  } catch {
    /* ignore */
  }
  const now = new Date();
  const startYear = now.getMonth() + 1 >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  return `${startYear}-${startYear + 1}`;
};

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

  // Classes & Subjects management
  const [classes, setClasses] = useState<ClassObj[]>([]);
  const [subjects, setSubjects] = useState<SubjectObj[]>([]);
  const [selectedClassName, setSelectedClassName] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [busy, setBusy] = useState(false);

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

  const fetchClassesSubjects = useCallback(async () => {
    try {
      const [cRes, sRes] = await Promise.all([
        api.get('/api/classes?limit=5000'),
        api.get('/api/subjects?limit=5000'),
      ]);
      const cList: ClassObj[] = ((cRes.data as any)?.data ?? cRes.data ?? []) as ClassObj[];
      const sList: SubjectObj[] = ((sRes.data as any)?.data ?? sRes.data ?? []) as SubjectObj[];
      setClasses(cList);
      setSubjects(sList);
      setSelectedClassName((prev) => {
        const names = Array.from(new Set(cList.map((c) => (c.name || '').trim()).filter(Boolean)));
        return names.includes(prev) ? prev : names[0] ?? '';
      });
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    fetchData();
    fetchClassesSubjects();
  }, [fetchData, fetchClassesSubjects]);

  // Classes are stored per-section (e.g. 3rd-A, 3rd-B). Show one entry per class name — sections stay hidden.
  const classGroups = useMemo(() => {
    const map = new Map<string, { name: string; ids: string[] }>();
    classes.forEach((c) => {
      const name = (c.name || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      const found = map.get(key);
      if (found) found.ids.push(c.id);
      else map.set(key, { name, ids: [c.id] });
    });
    return Array.from(map.values());
  }, [classes]);

  const selectedGroupIds = useMemo(
    () => classGroups.find((g) => g.name === selectedClassName)?.ids ?? [],
    [classGroups, selectedClassName],
  );

  const questionCount = useMemo(() => {
    const map: Record<string, number> = {};
    subjectWise.forEach((s) => {
      const key = (s.subjectName || '').trim().toUpperCase();
      if (!key) return;
      map[key] = (map[key] ?? 0) + (s.questions ?? 0);
    });
    return map;
  }, [subjectWise]);

  // Subjects of every section of the selected class, merged by name.
  const selectedSubjects = useMemo(() => {
    const idSet = new Set(selectedGroupIds);
    const list = subjects.filter((s) => (selectedGroupIds.length ? idSet.has(s.classId) : true));
    const seen = new Set<string>();
    return list.filter((s) => {
      const key = (s.name || '').trim().toUpperCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [subjects, selectedGroupIds]);

  const refreshAll = async () => {
    await Promise.all([fetchData(), fetchClassesSubjects()]);
  };

  const addClass = async () => {
    const name = newClassName.trim();
    if (!name) return;
    setBusy(true);
    try {
      await api.post('/api/classes', { name, section: '', academicYear: resolveAcademicYear(), capacity: 40 });
      setNewClassName('');
      await refreshAll();
    } catch (e: any) {
      alert('Failed to add class: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setBusy(false);
    }
  };

  const removeClass = async (group: { name: string; ids: string[] }) => {
    const extra = group.ids.length > 1 ? ` (all ${group.ids.length} sections)` : '';
    if (!confirm(`Delete class "${group.name}"${extra}?\n\nIts subjects and questions will also be removed.`)) return;
    setBusy(true);
    try {
      for (const cid of group.ids) {
        await api.delete(`/api/classes/${cid}`);
      }
      await refreshAll();
    } catch (e: any) {
      alert('Failed to delete class: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setBusy(false);
    }
  };

  const addSubject = async () => {
    const name = newSubjectName.trim();
    if (!name) return;
    if (selectedGroupIds.length === 0) {
      alert('Please select a class first.');
      return;
    }
    setBusy(true);
    try {
      // Add the subject to every section of the selected class.
      await Promise.all(
        selectedGroupIds.map((cid) => api.post('/api/subjects', { name, classId: cid }).catch(() => null)),
      );
      setNewSubjectName('');
      await refreshAll();
    } catch (e: any) {
      alert('Failed to add subject: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setBusy(false);
    }
  };

  const removeSubject = async (s: SubjectObj) => {
    if (!confirm(`Delete subject "${s.name}"?\n\nIts questions will also be removed.`)) return;
    const key = (s.name || '').trim().toUpperCase();
    const targets = subjects.filter(
      (x) => selectedGroupIds.includes(x.classId) && (x.name || '').trim().toUpperCase() === key,
    );
    setBusy(true);
    try {
      for (const t of targets.length ? targets : [s]) {
        await api.delete(`/api/subjects/${t.id}`);
      }
      await refreshAll();
    } catch (e: any) {
      alert('Failed to delete subject: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setBusy(false);
    }
  };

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
      to: '/question-bank/academic/add',
      primary: true,
    },
    { label: 'Create Question Paper', Icon: FilePlus2, to: '/question-bank/academic/builder', primary: false },
    { label: 'Import Questions', Icon: Upload, to: '/question-bank/academic/bulk-import', primary: false },
    { label: 'View Question Bank', Icon: BookOpen, to: '/question-bank/academic', primary: false },
    { label: 'Manage Question Types', Icon: Settings2, to: '/question-bank/academic/settings', primary: false },
  ];

  return (
    <div className="h-full bg-slate-50 flex flex-col overflow-hidden">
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
      <QuestionBankNav />

      <div className="flex-1 min-h-0 w-full max-w-[1600px] mx-auto p-3 flex flex-col gap-2.5">
        {/* Summary cards */}
        <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {statCards.map((c) => (
            <div
              key={c.label}
              className={`rounded-xl border ${c.cardCls} px-3 py-2 flex items-center gap-2.5 shadow-sm`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${c.iconCls}`}>
                <c.Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-lg sm:text-xl font-black text-slate-800 leading-none">
                  {formatNumber(c.value)}
                </div>
                <div className="text-[11px] font-semibold text-slate-500 mt-0.5 truncate">{c.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="shrink-0 bg-white rounded-xl border border-slate-200 shadow-sm px-3 py-2.5">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
            <h2 className="text-sm font-black text-slate-800">Quick Actions</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2">
            {quickActions.map((a) => (
              <Link
                key={a.label}
                to={a.to}
                className={
                  a.primary
                    ? 'flex flex-col items-center justify-center gap-1 px-2 py-2.5 rounded-lg bg-gradient-to-b from-blue-900 to-indigo-900 text-white shadow-md hover:shadow-lg hover:from-blue-800 transition-all border border-blue-900'
                    : 'flex flex-col items-center justify-center gap-1 px-2 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-blue-300 hover:shadow-md transition-all'
                }
              >
                <a.Icon className={`w-5 h-5 ${a.primary ? 'text-white' : 'text-blue-800'}`} />
                <span className={`text-[11px] font-bold text-center leading-tight ${a.primary ? 'text-white' : 'text-slate-800'}`}>
                  {a.label}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom row */}
        <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-2.5">
          {/* Classes & Subjects */}
          <div className="xl:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100 shrink-0">
              <Layers className="w-4 h-4 text-blue-800" />
              <h2 className="text-sm font-black text-slate-800">Classes &amp; Subjects</h2>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
              {/* Classes */}
              <div>
                <p className="text-[11px] font-black text-slate-500 uppercase tracking-wide mb-1.5">Classes</p>
                {isAdmin && (
                  <div className="flex items-center gap-1.5 mb-2">
                    <input
                      value={newClassName}
                      onChange={(e) => setNewClassName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') addClass();
                      }}
                      placeholder="e.g. 10th"
                      className="flex-1 min-w-0 border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-400"
                    />
                    <button
                      onClick={addClass}
                      disabled={busy || !newClassName.trim()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                )}
                {classGroups.length === 0 ? (
                  <p className="text-xs text-slate-400 font-medium py-1">No classes yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {classGroups.map((g) => {
                      const active = g.name === selectedClassName;
                      return (
                        <span
                          key={g.name}
                          className={`inline-flex items-center gap-1 rounded-lg border pl-2.5 ${isAdmin ? 'pr-1' : 'pr-2.5'} py-1 text-xs font-bold ${
                            active ? 'bg-blue-900 text-white border-blue-900' : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          <button
                            onClick={() => setSelectedClassName(g.name)}
                            className="cursor-pointer"
                            title="Show subjects"
                          >
                            {g.name}
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => removeClass(g)}
                              title="Delete class"
                              className={`p-0.5 rounded cursor-pointer ${
                                active ? 'hover:bg-white/20 text-white/80' : 'hover:bg-rose-50 text-slate-400 hover:text-rose-600'
                              }`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Subjects */}
              <div className="border-t border-slate-100 pt-2.5">
                <p className="text-[11px] font-black text-slate-500 uppercase tracking-wide mb-1.5">
                  Subjects{selectedClassName ? ` — ${selectedClassName}` : ''}
                </p>
                {isAdmin && (
                  <div className="flex items-center gap-1.5 mb-2">
                    <input
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') addSubject();
                      }}
                      placeholder="e.g. SCIENCE"
                      className="flex-1 min-w-0 border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-400"
                    />
                    <button
                      onClick={addSubject}
                      disabled={busy || !newSubjectName.trim()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                )}
                {selectedSubjects.length === 0 ? (
                  <p className="text-xs text-slate-400 font-medium py-1">No subjects yet.</p>
                ) : (
                  <div className="space-y-1">
                    {selectedSubjects.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/60 px-2.5 py-1"
                      >
                        <span className="flex-1 min-w-0 truncate text-xs font-bold text-slate-700">{s.name}</span>
                        {questionCount[(s.name || '').trim().toUpperCase()] > 0 && (
                          <span className="text-[10px] font-bold text-slate-400 shrink-0">
                            {questionCount[(s.name || '').trim().toUpperCase()]} Q
                          </span>
                        )}
                        {isAdmin && (
                          <button
                            onClick={() => removeSubject(s)}
                            title="Delete subject"
                            className="p-0.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Subject wise summary */}
          <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100 shrink-0">
              <BookOpen className="w-4 h-4 text-blue-800" />
              <h2 className="text-sm font-black text-slate-800">Subject Wise Question Summary</h2>
            </div>
            <div className="flex-1 min-h-0 overflow-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wide">
                    <th className="text-left font-bold px-3 py-1.5 w-10">#</th>
                    <th className="text-left font-bold px-3 py-1.5">Subject</th>
                    <th className="text-right font-bold px-3 py-1.5">Questions</th>
                    <th className="text-right font-bold px-3 py-1.5">Chapters</th>
                    <th className="text-center font-bold px-3 py-1.5 w-16">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-slate-400 font-medium">
                        Loading...
                      </td>
                    </tr>
                  ) : subjectWise.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-slate-400 font-medium">
                        No questions added yet.
                      </td>
                    </tr>
                  ) : (
                    subjectWise.map((s, i) => (
                      <tr key={s.subjectId} className="border-t border-slate-100 hover:bg-slate-50/70 transition-colors">
                        <td className="px-3 py-1.5 text-slate-400 font-semibold">{i + 1}</td>
                        <td className="px-3 py-1.5 font-bold text-slate-700">{s.subjectName}</td>
                        <td className="px-3 py-1.5 text-right font-semibold text-slate-600">
                          {formatNumber(s.questions)}
                        </td>
                        <td className="px-3 py-1.5 text-right font-semibold text-slate-600">{s.chapters}</td>
                        <td className="px-3 py-1.5 text-center">
                          <button
                            onClick={() => navigate(`/question-bank/academic?subjectId=${s.subjectId}`)}
                            className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-blue-700 hover:bg-blue-50 transition-colors"
                            title="View questions"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-3 py-1.5 border-t border-slate-100 shrink-0">
              <Link
                to="/question-bank/academic"
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-800 hover:text-blue-600 transition-colors"
              >
                View All Subjects <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Recent activity */}
          <div className="xl:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-800" />
                <h2 className="text-sm font-black text-slate-800">Recent Activity</h2>
              </div>
              <Link
                to="/question-bank/academic/papers"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-800 hover:text-blue-600"
              >
                View All <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
              {loading ? (
                <div className="text-center py-8 text-slate-400 font-medium text-xs">Loading...</div>
              ) : activity.length === 0 ? (
                <div className="text-center py-8 text-slate-400 font-medium text-xs">No recent activity.</div>
              ) : (
                activity.map((row, i) => {
                  const { Icon, cls } = activityIcon(row);
                  return (
                    <div key={i} className="flex items-start gap-2.5 px-3 py-1.5">
                      <div className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${cls}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-700 leading-snug truncate">{row.message}</p>
                        <p className="text-[10px] text-slate-400 font-medium">{formatTime(row.timestamp)}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {isAdmin && summary.pendingQuestions > 0 && (
          <div className="shrink-0 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Hourglass className="w-4 h-4 text-amber-600" />
              <p className="text-xs font-bold text-amber-800">
                {formatNumber(summary.pendingQuestions)} question(s) awaiting your review.
              </p>
            </div>
            <Link
              to="/question-bank/academic/review"
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold transition-colors"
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
