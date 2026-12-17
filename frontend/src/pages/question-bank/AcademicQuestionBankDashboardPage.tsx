import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Layers,
  BookOpen,
  FileText,
  Hourglass,
  Zap,
  Plus,
  PlusCircle,
  FilePlus2,
  Upload,
  Settings2,
  Eye,
  Clock,
  ArrowRight,
  RefreshCw,
  Check,
  BookMarked,
  BarChart3,
} from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { QuestionBankNav } from '../../components/UI/QuestionBankNav';
import { useAuth } from '../../hooks/useAuth';
import { useModuleVisuals } from '../../contexts/GlobalVisualsContext';
import toast from 'react-hot-toast';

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
  if (row.type === 'PAPER') return { Icon: FileText, cls: 'bg-blue-50 text-blue-600' };
  if (row.status === 'PENDING') return { Icon: Hourglass, cls: 'bg-violet-50 text-violet-600' };
  if (row.status === 'REJECTED') return { Icon: Clock, cls: 'bg-rose-50 text-rose-600' };
  return { Icon: PlusCircle, cls: 'bg-emerald-50 text-emerald-600' };
};

export const AcademicQuestionBankDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getCustomUrl } = useModuleVisuals('question-bank');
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
  const [subjectPick, setSubjectPick] = useState('');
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

  // Every distinct subject name available across the school (for the "select" dropdown).
  const allSubjectNames = useMemo(() => {
    const map = new Map<string, string>();
    subjects.forEach((s) => {
      const name = (s.name || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      if (!map.has(key)) map.set(key, name);
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [subjects]);

  // Subject names not yet added to the selected class — the ones the user can pick.
  const availableSubjectNames = useMemo(() => {
    const existing = new Set(selectedSubjects.map((s) => (s.name || '').trim().toLowerCase()));
    return allSubjectNames.filter((n) => !existing.has(n.toLowerCase()));
  }, [allSubjectNames, selectedSubjects]);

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

  const addSubject = async (nameArg?: string) => {
    const name = (nameArg ?? newSubjectName).trim();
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
      if (!nameArg) setNewSubjectName('');
      setSubjectPick('');
      await refreshAll();
    } catch (e: any) {
      alert('Failed to add subject: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setBusy(false);
    }
  };

  const statCards = [
    {
      label: 'Total Questions',
      value: summary.totalQuestions,
      Icon: Layers,
      soft: 'bg-indigo-50',
      iconColor: 'text-indigo-600',
      accent: 'bg-indigo-500',
    },
    {
      label: 'Subjects',
      value: summary.totalSubjects,
      Icon: BookOpen,
      soft: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      accent: 'bg-emerald-500',
    },
    {
      label: 'Generated Papers',
      value: summary.totalPapers,
      Icon: FileText,
      soft: 'bg-amber-50',
      iconColor: 'text-amber-600',
      accent: 'bg-amber-500',
    },
    {
      label: 'Pending Review',
      value: summary.pendingQuestions,
      Icon: Hourglass,
      soft: 'bg-rose-50',
      iconColor: 'text-rose-600',
      accent: 'bg-rose-500',
    },
  ];

  const quickActions = [
    {
      visualKey: 'aqb-add',
      label: 'Add New Question',
      Icon: PlusCircle,
      to: '/question-bank/academic/add',
      primary: true,
    },
    { visualKey: 'aqb-builder', label: 'Create Question Paper', Icon: FilePlus2, to: '/question-bank/academic/builder', primary: false },
    { visualKey: 'aqb-import', label: 'Import Questions', Icon: Upload, to: '/question-bank/academic/bulk-import', primary: false },
    { visualKey: 'aqb-browse', label: 'View Question Bank', Icon: BookOpen, to: '/question-bank/academic', primary: false },
    { visualKey: 'aqb-types', label: 'Manage Question Types', Icon: Settings2, to: '/question-bank/academic/settings', primary: false },
  ];

  const sectionHeader = (
    Icon: React.ComponentType<{ className?: string }>,
    tint: string,
    iconColor: string,
    title: React.ReactNode,
    trailing?: React.ReactNode,
  ) => (
    <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100 shrink-0">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-lg ${tint} flex items-center justify-center`}>
          <Icon className={`w-[18px] h-[18px] ${iconColor}`} />
        </div>
        <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
      </div>
      {trailing}
    </div>
  );

  return (
    <div className="h-full bg-slate-50 flex flex-col overflow-hidden">
      <PageHeader
        title="Academic Question Bank"
        icon={<Layers className="w-5 h-5" />}
        action={
          <button
            onClick={fetchData}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 backdrop-blur transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        }
      />
      <QuestionBankNav />

      <div className="flex-1 min-h-0 w-full max-w-[1600px] mx-auto p-4 md:p-6 flex flex-col gap-5">
        {/* KPI cards - refined premium tiles */}
        <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="group relative rounded-2xl bg-white border border-slate-200/70 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_12px_32px_-14px_rgba(15,23,42,0.22)] hover:-translate-y-0.5 transition-all duration-300"
            >
              <div className="flex items-start justify-between">
                <div className={`w-11 h-11 rounded-xl ${card.soft} flex items-center justify-center`}>
                  <card.Icon className={`w-5 h-5 ${card.iconColor}`} />
                </div>
                <span className={`h-1.5 w-9 rounded-full ${card.accent} opacity-80`} />
              </div>
              <div className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
                {formatNumber(card.value)}
              </div>
              <div className="mt-1 text-sm font-medium text-slate-500">{card.label}</div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="shrink-0 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
              <Zap className="w-4 h-4 text-amber-500" />
            </div>
            <h2 className="text-[15px] font-semibold text-slate-900">Quick Actions</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
            {quickActions.map((action) => {
              const customUrl = getCustomUrl(action.visualKey);
              if (customUrl) {
                return (
                  <Link
                    key={action.label}
                    to={action.to}
                    title={action.label}
                    className="group relative overflow-hidden rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all min-h-[68px]"
                  >
                    <img
                      src={customUrl}
                      alt={action.label}
                      decoding="async"
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </Link>
                );
              }
              return (
              <Link
                key={action.label}
                to={action.to}
                className={
                  action.primary
                    ? 'group flex items-center gap-3 px-4 py-3.5 rounded-xl bg-slate-900 text-white shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all'
                    : 'group flex items-center gap-3 px-4 py-3.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-indigo-300 hover:shadow-md hover:-translate-y-0.5 transition-all'
                }
              >
                <div
                  className={
                    action.primary
                      ? 'w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center shrink-0'
                      : 'w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0 group-hover:bg-indigo-100 transition-colors'
                  }
                >
                  <action.Icon className={action.primary ? 'w-4 h-4 text-white' : 'w-4 h-4 text-indigo-600'} />
                </div>
                <span className="text-[13px] font-semibold leading-tight">{action.label}</span>
              </Link>
              );
            })}
          </div>
        </div>

        {/* Bottom row */}
        <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Classes & Subjects */}
          <div className="xl:col-span-5 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col min-h-0">
            {sectionHeader(BookMarked, 'bg-indigo-50', 'text-indigo-600', 'Classes & Subjects')}
            <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5">
              {/* Classes */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Select Class</p>
                  {isAdmin && (
                    <button
                      onClick={() => {
                        const name = prompt('Enter class name (e.g., 10th):');
                        if (name?.trim()) {
                          setNewClassName(name.trim());
                          addClass();
                        }
                      }}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Class
                    </button>
                  )}
                </div>

                {classGroups.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-sm">
                    <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="font-medium">No classes yet</p>
                    <p className="text-xs mt-1">Add your first class to get started</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                    {classGroups.map((group) => {
                      const active = group.name === selectedClassName;
                      return (
                        <button
                          key={group.name}
                          onClick={() => setSelectedClassName(group.name)}
                          className={`relative px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                            active
                              ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                              : 'bg-white border border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-700 hover:shadow-sm'
                          }`}
                        >
                          {active && (
                            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-white shadow ring-1 ring-indigo-100 flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 text-indigo-600" />
                            </span>
                          )}
                          {group.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Subjects */}
              <div className="border-t border-slate-100 pt-5">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-3">
                  Subjects {selectedClassName && <span className="text-indigo-600">— {selectedClassName}</span>}
                </p>

                {!selectedClassName ? (
                  <div className="text-center py-8 text-slate-400 text-sm">
                    <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="font-medium">Select a class first</p>
                  </div>
                ) : (
                  <>
                    {isAdmin && (
                      <div className="mb-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                        <p className="text-xs font-semibold text-slate-600">Add subject to {selectedClassName}</p>

                        {availableSubjectNames.length > 0 && (
                          <div className="flex items-center gap-2">
                            <select
                              value={subjectPick}
                              onChange={(e) => setSubjectPick(e.target.value)}
                              className="flex-1 px-3 py-2 text-sm bg-white rounded-lg border border-slate-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition"
                            >
                              <option value="">Choose existing subject...</option>
                              {availableSubjectNames.map((name) => (
                                <option key={name} value={name}>
                                  {name}
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={() => {
                                if (subjectPick) {
                                  addSubject(subjectPick);
                                }
                              }}
                              disabled={busy || !subjectPick}
                              className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <input
                            value={newSubjectName}
                            onChange={(e) => setNewSubjectName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && newSubjectName.trim()) {
                                addSubject();
                              }
                            }}
                            placeholder="Or type new subject name..."
                            className="flex-1 px-3 py-2 text-sm bg-white rounded-lg border border-slate-200 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none transition"
                          />
                          <button
                            onClick={() => addSubject()}
                            disabled={busy || !newSubjectName.trim()}
                            className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {selectedSubjects.length === 0 ? (
                      <div className="text-center py-8 text-slate-400 text-sm">
                        <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p className="font-medium">No subjects added yet</p>
                        <p className="text-xs mt-1">Add subjects to this class</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedSubjects.map((subject) => {
                          const qCount = questionCount[(subject.name || '').trim().toUpperCase()] || 0;
                          return (
                            <div
                              key={subject.id}
                              className="group flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition-all"
                            >
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-sm text-slate-800 truncate">{subject.name}</p>
                                {qCount > 0 && (
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    {qCount} question{qCount !== 1 && 's'}
                                  </p>
                                )}
                              </div>
                              {qCount > 0 && (
                                <button
                                  onClick={() => navigate(`/question-bank/academic?subjectId=${subject.id}`)}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Subject Summary */}
          <div className="xl:col-span-4 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col min-h-0">
            {sectionHeader(BarChart3, 'bg-emerald-50', 'text-emerald-600', 'Subject Summary')}
            <div className="flex-1 min-h-0 overflow-auto">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="w-10 h-10 rounded-full border-[3px] border-slate-200 border-t-emerald-500 animate-spin mx-auto mb-3" />
                    <p className="text-sm font-medium text-slate-500">Loading...</p>
                  </div>
                </div>
              ) : subjectWise.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center p-8">
                    <BookOpen className="w-14 h-14 mx-auto mb-3 text-slate-300" />
                    <p className="font-semibold text-slate-600 mb-1">No questions yet</p>
                    <p className="text-xs text-slate-400">Start by adding questions to subjects</p>
                  </div>
                </div>
              ) : (
                <div className="p-4 space-y-2">
                  {subjectWise.map((subject, index) => (
                    <div
                      key={subject.subjectId}
                      className="group flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200 hover:border-indigo-300 hover:bg-white hover:shadow-sm transition-all duration-200"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-white border border-slate-200 text-slate-500 text-xs font-semibold">
                            {index + 1}
                          </span>
                          <h3 className="font-semibold text-slate-800 truncate">{subject.subjectName}</h3>
                        </div>
                        <div className="flex items-center gap-4 text-xs font-medium text-slate-500 pl-8">
                          <span className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            {formatNumber(subject.questions)} Questions
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            {subject.chapters} Chapters
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => navigate(`/question-bank/academic?subjectId=${subject.subjectId}`)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="px-5 py-3 border-t border-slate-100 shrink-0">
              <Link
                to="/question-bank/academic"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
              >
                View All Questions <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="xl:col-span-3 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col min-h-0">
            {sectionHeader(
              Clock,
              'bg-rose-50',
              'text-rose-600',
              'Recent Activity',
              <Link
                to="/question-bank/academic/papers"
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600 transition-colors"
              >
                All <ArrowRight className="w-3.5 h-3.5" />
              </Link>,
            )}
            <div className="flex-1 min-h-0 overflow-y-auto p-4">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="w-10 h-10 rounded-full border-[3px] border-slate-200 border-t-rose-500 animate-spin mx-auto mb-3" />
                    <p className="text-sm font-medium text-slate-500">Loading...</p>
                  </div>
                </div>
              ) : activity.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center p-6">
                    <Clock className="w-14 h-14 mx-auto mb-3 text-slate-300" />
                    <p className="font-semibold text-slate-600 mb-1">No activity yet</p>
                    <p className="text-xs text-slate-400">Recent actions will appear here</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {activity.map((item, index) => {
                    const { Icon, cls } = activityIcon(item);
                    return (
                      <div
                        key={index}
                        className="flex items-start gap-3 p-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 hover:shadow-sm transition-all"
                      >
                        <div className={`flex items-center justify-center w-9 h-9 rounded-lg ${cls} shrink-0`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-800 leading-snug mb-1 line-clamp-2">
                            {item.message}
                          </p>
                          <p className="text-[10px] text-slate-400 font-medium">{formatTime(item.timestamp)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Pending review alert */}
        {isAdmin && summary.pendingQuestions > 0 && (
          <div className="shrink-0 rounded-2xl bg-amber-50 border border-amber-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-amber-100">
                  <Hourglass className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-amber-900">Pending Questions</p>
                  <p className="text-xs text-amber-700">
                    {formatNumber(summary.pendingQuestions)} question
                    {summary.pendingQuestions !== 1 && 's'} awaiting your review
                  </p>
                </div>
              </div>
              <Link
                to="/question-bank/academic/review"
                className="inline-flex items-center px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                Review Now
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AcademicQuestionBankDashboardPage;
