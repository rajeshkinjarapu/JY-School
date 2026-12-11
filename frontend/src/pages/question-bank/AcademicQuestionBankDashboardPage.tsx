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
  X,
  Check,
  BookMarked,
  TrendingUp,
  BarChart3,
} from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { QuestionBankNav } from '../../components/UI/QuestionBankNav';
import { useAuth } from '../../hooks/useAuth';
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
      gradient: 'from-indigo-500 to-purple-600',
      bgGradient: 'from-indigo-50 to-purple-50',
      iconBg: 'bg-gradient-to-br from-indigo-500 to-purple-600',
    },
    {
      label: 'Subjects',
      value: summary.totalSubjects,
      Icon: BookOpen,
      gradient: 'from-emerald-500 to-teal-600',
      bgGradient: 'from-emerald-50 to-teal-50',
      iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600',
    },
    {
      label: 'Generated Papers',
      value: summary.totalPapers,
      Icon: FileText,
      gradient: 'from-amber-500 to-orange-600',
      bgGradient: 'from-amber-50 to-orange-50',
      iconBg: 'bg-gradient-to-br from-amber-500 to-orange-600',
    },
    {
      label: 'Pending Review',
      value: summary.pendingQuestions,
      Icon: Hourglass,
      gradient: 'from-rose-500 to-pink-600',
      bgGradient: 'from-rose-50 to-pink-50',
      iconBg: 'bg-gradient-to-br from-rose-500 to-pink-600',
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
    <div className="h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/40 flex flex-col overflow-hidden">
      <PageHeader
        title="Academic Question Bank"
        icon={<Layers className="w-5 h-5" />}
        action={
          <button
            onClick={fetchData}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/90 backdrop-blur-sm hover:bg-white text-indigo-900 text-xs font-bold border border-white/40 shadow-lg shadow-indigo-900/10 transition-all hover:shadow-xl hover:-translate-y-0.5"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        }
      />
      <QuestionBankNav />

      <div className="flex-1 min-h-0 w-full max-w-[1600px] mx-auto p-4 md:p-6 flex flex-col gap-6">
        {/* Summary cards - Modern gradient design */}
        <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card) => (
            <div
              key={card.label}
              className={`group relative rounded-2xl bg-gradient-to-br ${card.bgGradient} border border-white/60 p-5 shadow-lg shadow-black/5 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden`}
            >
              {/* Background decoration */}
              <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${card.gradient} opacity-10 rounded-full blur-3xl -translate-y-16 translate-x-16`} />
              
              <div className="relative flex items-start justify-between">
                <div className="flex-1">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl ${card.iconBg} text-white shadow-lg mb-3 group-hover:scale-110 transition-transform`}>
                    <card.Icon className="w-6 h-6" />
                  </div>
                  <div className={`text-3xl font-black bg-gradient-to-r ${card.gradient} bg-clip-text text-transparent mb-1`}>
                    {formatNumber(card.value)}
                  </div>
                  <div className="text-xs font-bold text-slate-600">{card.label}</div>
                </div>
                <TrendingUp className="w-5 h-5 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions - Enhanced visual */}
        <div className="shrink-0 card bg-white/80 backdrop-blur-sm border-white/60 shadow-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-base font-black text-slate-800">Quick Actions</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
            {quickActions.map((action) => (
              <Link
                key={action.label}
                to={action.to}
                className={
                  action.primary
                    ? 'group flex flex-col items-center justify-center gap-2 px-4 py-6 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-900/30 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border border-indigo-500/50'
                    : 'group flex flex-col items-center justify-center gap-2 px-4 py-6 rounded-xl bg-white/80 border-2 border-slate-200 text-slate-700 hover:border-indigo-300 hover:shadow-lg hover:-translate-y-1 transition-all duration-300'
                }
              >
                <div className={action.primary ? 'p-3 rounded-xl bg-white/20' : 'p-3 rounded-xl bg-gradient-to-br from-indigo-50 to-purple-50 group-hover:from-indigo-100 group-hover:to-purple-100 transition-colors'}>
                  <action.Icon className={`w-6 h-6 ${action.primary ? 'text-white' : 'text-indigo-600'}`} />
                </div>
                <span className={`text-xs font-bold text-center leading-tight ${action.primary ? 'text-white' : 'text-slate-800'}`}>
                  {action.label}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom row - Enhanced grid */}
        <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Classes & Subjects - Modern redesign */}
          <div className="xl:col-span-5 card bg-white/80 backdrop-blur-sm border-white/60 shadow-xl overflow-hidden flex flex-col min-h-0">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 shrink-0 bg-gradient-to-r from-indigo-50 to-purple-50">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg">
                <BookMarked className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-sm font-black text-slate-800">Classes &amp; Subjects</h2>
            </div>
            
            <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5">
              {/* Classes Section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-black text-slate-600 uppercase tracking-wider">Select Class</p>
                  {isAdmin && (
                    <button
                      onClick={() => {
                        const name = prompt('Enter class name (e.g., 10th):');
                        if (name?.trim()) {
                          setNewClassName(name.trim());
                          addClass();
                        }
                      }}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Class
                    </button>
                  )}
                </div>
                
                {classGroups.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-sm">
                    <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-30" />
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
                          className={`relative group px-4 py-3 rounded-xl font-bold text-sm transition-all duration-300 ${
                            active
                              ? 'bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-900/30 scale-105'
                              : 'bg-white border-2 border-slate-200 text-slate-700 hover:border-indigo-300 hover:shadow-md hover:-translate-y-0.5'
                          }`}
                        >
                          {active && (
                            <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white shadow-lg flex items-center justify-center">
                              <Check className="w-3 h-3 text-indigo-600" />
                            </div>
                          )}
                          {group.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Subjects Section */}
              <div className="border-t-2 border-slate-100 pt-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-black text-slate-600 uppercase tracking-wider">
                    Subjects {selectedClassName && <span className="text-indigo-600">— {selectedClassName}</span>}
                  </p>
                </div>

                {!selectedClassName ? (
                  <div className="text-center py-8 text-slate-400 text-sm">
                    <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-30" />
                    <p className="font-medium">Select a class first</p>
                  </div>
                ) : (
                  <>
                    {/* Add Subject Interface */}
                    {isAdmin && (
                      <div className="mb-4 p-4 rounded-xl bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-100 space-y-3">
                        <p className="text-xs font-bold text-slate-600 mb-2">Add Subject to {selectedClassName}</p>
                        
                        {/* Select from existing */}
                        {availableSubjectNames.length > 0 && (
                          <div className="flex items-center gap-2">
                            <select
                              value={subjectPick}
                              onChange={(e) => setSubjectPick(e.target.value)}
                              className="flex-1 input-field text-sm font-semibold py-2.5 rounded-lg border-2 border-indigo-200 focus:border-indigo-400"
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
                              className="btn-primary px-4 py-2.5 rounded-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                        
                        {/* Or create new */}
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
                            className="flex-1 input-field text-sm font-semibold py-2.5 rounded-lg border-2 border-emerald-200 focus:border-emerald-400"
                          />
                          <button
                            onClick={() => addSubject()}
                            disabled={busy || !newSubjectName.trim()}
                            className="btn-secondary bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white px-4 py-2.5 rounded-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Subjects List */}
                    {selectedSubjects.length === 0 ? (
                      <div className="text-center py-8 text-slate-400 text-sm">
                        <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-30" />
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
                              className="group relative flex items-center justify-between gap-3 p-3 rounded-xl bg-white border-2 border-slate-200 hover:border-indigo-300 hover:shadow-md transition-all"
                            >
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-sm text-slate-800 truncate">{subject.name}</p>
                                {qCount > 0 && (
                                  <p className="text-xs text-slate-500 font-semibold mt-0.5">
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

          {/* Subject wise summary - Enhanced table */}
          <div className="xl:col-span-4 card bg-white/80 backdrop-blur-sm border-white/60 shadow-xl overflow-hidden flex flex-col min-h-0">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 shrink-0 bg-gradient-to-r from-emerald-50 to-teal-50">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg">
                <BarChart3 className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-sm font-black text-slate-800">Subject Summary</h2>
            </div>
            <div className="flex-1 min-h-0 overflow-auto">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="w-12 h-12 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin mx-auto mb-3" />
                    <p className="text-sm font-semibold text-slate-500">Loading...</p>
                  </div>
                </div>
              ) : subjectWise.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center p-8">
                    <BookOpen className="w-16 h-16 mx-auto mb-3 text-slate-300" />
                    <p className="font-bold text-slate-600 mb-1">No questions yet</p>
                    <p className="text-xs text-slate-400">Start by adding questions to subjects</p>
                  </div>
                </div>
              ) : (
                <div className="p-4 space-y-2">
                  {subjectWise.map((subject, index) => (
                    <div
                      key={subject.subjectId}
                      className="group relative p-4 rounded-xl bg-gradient-to-r from-white to-slate-50 border-2 border-slate-200 hover:border-indigo-300 hover:shadow-lg transition-all duration-300"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-700 text-xs font-black">
                              {index + 1}
                            </div>
                            <h3 className="font-black text-slate-800 truncate">{subject.subjectName}</h3>
                          </div>
                          <div className="flex items-center gap-4 text-xs font-semibold">
                            <div className="flex items-center gap-1.5">
                              <div className="w-2 h-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500" />
                              <span className="text-slate-600">{formatNumber(subject.questions)} Questions</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <div className="w-2 h-2 rounded-full bg-gradient-to-r from-amber-500 to-orange-500" />
                              <span className="text-slate-600">{subject.chapters} Chapters</span>
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => navigate(`/question-bank/academic?subjectId=${subject.subjectId}`)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-xs font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="px-5 py-3 border-t border-slate-100 shrink-0 bg-slate-50">
              <Link
                to="/question-bank/academic"
                className="inline-flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
              >
                View All Questions <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Recent activity - Enhanced timeline */}
          <div className="xl:col-span-3 card bg-white/80 backdrop-blur-sm border-white/60 shadow-xl overflow-hidden flex flex-col min-h-0">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0 bg-gradient-to-r from-rose-50 to-pink-50">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 shadow-lg">
                  <Clock className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-sm font-black text-slate-800">Recent Activity</h2>
              </div>
              <Link
                to="/question-bank/academic/papers"
                className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-rose-700"
              >
                All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-4">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="w-12 h-12 rounded-full border-4 border-rose-200 border-t-rose-600 animate-spin mx-auto mb-3" />
                    <p className="text-sm font-semibold text-slate-500">Loading...</p>
                  </div>
                </div>
              ) : activity.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center p-6">
                    <Clock className="w-16 h-16 mx-auto mb-3 text-slate-300" />
                    <p className="font-bold text-slate-600 mb-1">No activity yet</p>
                    <p className="text-xs text-slate-400">Recent actions will appear here</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {activity.map((item, index) => {
                    const { Icon, cls } = activityIcon(item);
                    return (
                      <div key={index} className="flex items-start gap-3 p-3 rounded-xl bg-white border border-slate-200 hover:shadow-md transition-all">
                        <div className={`flex items-center justify-center w-10 h-10 rounded-xl border-2 ${cls} shrink-0`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-800 leading-snug mb-1 line-clamp-2">{item.message}</p>
                          <p className="text-[10px] text-slate-500 font-semibold">{formatTime(item.timestamp)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Pending review alert - Enhanced */}
        {isAdmin && summary.pendingQuestions > 0 && (
          <div className="shrink-0 card bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border-2 border-amber-200 shadow-lg p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg animate-pulse">
                  <Hourglass className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm font-black text-amber-900">Pending Questions</p>
                  <p className="text-xs font-semibold text-amber-700">
                    {formatNumber(summary.pendingQuestions)} question{summary.pendingQuestions !== 1 && 's'} awaiting your review
                  </p>
                </div>
              </div>
              <Link
                to="/question-bank/academic/review"
                className="btn-primary bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 px-5 py-3 rounded-xl font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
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
