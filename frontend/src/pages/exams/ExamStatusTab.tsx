import React, { useState, useEffect, useMemo } from 'react';
import api from '../../api/axios';
import { formatExamOptionLabel } from '../../utils/formatters';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import {
  Shield, Lock, CheckCircle2, Edit3, XCircle, ChevronDown, Check, Minus,
  LayoutGrid, Table, Search, AlertCircle, RefreshCw, Copy, ExternalLink,
  GraduationCap, Clock, Share2, ArrowRight, BookOpen, AlertTriangle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SCHOOL_SHORT_NAME } from '../../config/branding';

export const ExamStatusTab: React.FC<{ exams: any[] }> = ({ exams }) => {
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [examData, setExamData] = useState<any[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>('');

  // View & Filter states
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'draft' | 'completed'>('all');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Fetch status data
  const fetchLatestExams = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res: any = await api.get('/api/exams/status/all');
      const data = res.data.data || res.data || [];
      setExamData(data);
      if (data.length > 0 && !selectedExamId) {
        setSelectedExamId(data[0].id);
      }
      if (isManualRefresh) {
        toast.success('Exam status refreshed successfully');
      }
    } catch (error) {
      console.error('Failed to load exam status', error);
      toast.error('Failed to load exam status');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLatestExams();
  }, [exams]);

  const activeExamData = useMemo(() => {
    return examData.find(e => e.id === selectedExamId) || null;
  }, [examData, selectedExamId]);

  // Derived subjects across all classes in active exam
  const allSubjectNames: string[] = useMemo(() => {
    if (!activeExamData?.classes) return [];
    const names: string[] = [];
    for (const cls of activeExamData.classes) {
      const subjects = cls.subjectStats?.totalSubjects || [];
      for (const sub of subjects) {
        if (!sub.name) continue;
        const normalizedName = sub.name.trim().toUpperCase();
        if (!names.includes(normalizedName)) {
          names.push(normalizedName);
        }
      }
    }
    return names;
  }, [activeExamData]);

  // Frozen classes parsing
  const frozenClasses: string[] = useMemo(() => {
    if (!activeExamData?.frozenClasses) return [];
    try {
      return typeof activeExamData.frozenClasses === 'string'
        ? JSON.parse(activeExamData.frozenClasses)
        : activeExamData.frozenClasses;
    } catch {
      return [];
    }
  }, [activeExamData]);

  const classesWithMarks = activeExamData?.classesWithMarks || [];
  const isPublished = activeExamData?.admitCardSettings?.progressCardPublished === true;

  // Process and sort classes
  const processedClasses = useMemo(() => {
    if (!activeExamData?.classes) return [];

    return activeExamData.classes.map((cls: any) => {
      const isExplicitlyFrozen = frozenClasses.includes(cls.id);
      const hasMarks = classesWithMarks.includes(cls.id);
      const stats = cls.subjectStats || {
        totalSubjects: [],
        enteredSubjects: [],
        pendingSubjects: [],
        progress: 0
      };

      const totalUnique = (stats.totalSubjects || []).length;
      const enteredUnique = (stats.enteredSubjects || []).length;
      const pendingUnique = (stats.pendingSubjects || []).length;
      const progress = totalUnique === 0 ? 0 : Math.round((enteredUnique / totalUnique) * 100);

      let statusType: 'completed' | 'draft' | 'pending' = 'pending';
      let statusLabel = 'Pending';
      let badgeColor = 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/40';

      if (isExplicitlyFrozen) {
        statusType = 'completed';
        statusLabel = 'Frozen';
        badgeColor = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40';
      } else if (progress === 100) {
        statusType = 'completed';
        statusLabel = 'Completed';
        badgeColor = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40';
      } else if (enteredUnique > 0 || hasMarks) {
        statusType = 'draft';
        statusLabel = `In Progress (${enteredUnique}/${totalUnique})`;
        badgeColor = 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/40';
      }

      const enteredSet = new Set<string>((stats.enteredSubjects || []).map((s: any) => s.name?.trim().toUpperCase()));
      const classSubjectNames = new Set<string>((stats.totalSubjects || []).map((s: any) => s.name?.trim().toUpperCase()));

      return {
        ...cls,
        isExplicitlyFrozen,
        hasMarks,
        statusType,
        statusLabel,
        badgeColor,
        totalUnique,
        enteredUnique,
        pendingUnique,
        progress,
        enteredSet,
        classSubjectNames,
        pendingSubjectsList: stats.pendingSubjects || [],
        enteredSubjectsList: stats.enteredSubjects || [],
      };
    }).sort((a: any, b: any) => {
      const nameA = (a.name || '').toLowerCase();
      const nameB = (b.name || '').toLowerCase();
      if (nameA.length !== nameB.length) return nameA.length - nameB.length;
      if (nameA !== nameB) return nameA.localeCompare(nameB);
      const secA = a.section?.toLowerCase() || '';
      const secB = b.section?.toLowerCase() || '';
      return secA.localeCompare(secB);
    });
  }, [activeExamData, frozenClasses, classesWithMarks]);

  // Filtered classes by search, status filter, and class filter
  const filteredClasses = useMemo(() => {
    return processedClasses.filter((cls: any) => {
      // Status filter
      if (statusFilter === 'pending' && cls.statusType !== 'pending') return false;
      if (statusFilter === 'draft' && cls.statusType !== 'draft') return false;
      if (statusFilter === 'completed' && cls.statusType !== 'completed') return false;

      // Class filter dropdown
      if (selectedClassFilter !== 'all' && cls.id !== selectedClassFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        const fullName = `${cls.name} ${cls.section || ''}`.toLowerCase();
        const matchesClass = fullName.includes(query);
        const matchesPendingSub = (cls.pendingSubjectsList || []).some((s: any) =>
          (s.name || '').toLowerCase().includes(query)
        );
        if (!matchesClass && !matchesPendingSub) return false;
      }

      return true;
    });
  }, [processedClasses, statusFilter, selectedClassFilter, searchQuery]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = processedClasses.length;
    const completed = processedClasses.filter(c => c.statusType === 'completed').length;
    const draft = processedClasses.filter(c => c.statusType === 'draft').length;
    const pending = processedClasses.filter(c => c.statusType === 'pending').length;

    let totalSubjectEntries = 0;
    let completedSubjectEntries = 0;
    let pendingSubjectEntries = 0;

    processedClasses.forEach(c => {
      totalSubjectEntries += c.totalUnique;
      completedSubjectEntries += c.enteredUnique;
      pendingSubjectEntries += c.pendingUnique;
    });

    const overallPercentage = totalSubjectEntries > 0
      ? Math.round((completedSubjectEntries / totalSubjectEntries) * 100)
      : 0;

    return {
      total,
      completed,
      draft,
      pending,
      totalSubjectEntries,
      completedSubjectEntries,
      pendingSubjectEntries,
      overallPercentage
    };
  }, [processedClasses]);

  // Navigate to Marks Entry for a specific class
  const handleGoToMarksEntry = (classId?: string) => {
    setSearchParams({ tab: 'written-exam' });
    navigate(`/exams?tab=written-exam`);
  };

  // Copy full pending report to clipboard for WhatsApp/Notices
  const handleCopyPendingReport = () => {
    if (!activeExamData || processedClasses.length === 0) {
      toast.error('No exam data available to copy');
      return;
    }

    const examTitle = formatExamOptionLabel(activeExamData.name) + (activeExamData.term ? ` (${activeExamData.term})` : '');
    const dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    let text = `📢 *${SCHOOL_SHORT_NAME} - EXAM MARKS PENDING STATUS*\n`;
    text += `*Exam:* ${examTitle}\n`;
    text += `*Date:* ${dateStr}\n`;
    text += `*Summary:* Total: ${metrics.total} Classes | Pending: ${metrics.pending} | Draft: ${metrics.draft} | Done: ${metrics.completed}\n\n`;

    const pendingClasses = processedClasses.filter(c => c.pendingUnique > 0);

    if (pendingClasses.length === 0) {
      text += `🎉 *All classes have completed marks entry! Zero pending subjects.*`;
    } else {
      text += `🔴 *CLASS-WISE PENDING MARKS LIST:*\n`;
      pendingClasses.forEach(c => {
        const subNames = c.pendingSubjectsList.map((s: any) => s.name).join(', ');
        text += `• *${c.name} - ${c.section}* (${c.pendingUnique} Pending): ${subNames}\n`;
      });
    }

    navigator.clipboard.writeText(text);
    toast.success('Pending status copied! Ready to paste into WhatsApp.', {
      duration: 4000,
      icon: '📋'
    });
  };

  // Copy single class pending subjects
  const handleCopyClassPending = (cls: any) => {
    if (cls.pendingUnique === 0) {
      toast.success(`${cls.name}-${cls.section} has no pending subjects!`);
      return;
    }
    const subNames = cls.pendingSubjectsList.map((s: any) => s.name).join(', ');
    const text = `*${cls.name} - ${cls.section} Pending Marks:* ${subNames}`;
    navigator.clipboard.writeText(text);
    toast.success(`Copied pending subjects for ${cls.name}-${cls.section}`);
  };

  if (loading) return <LoadingSpinner size="lg" className="h-[50vh]" />;

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* ══ 1. TOP HEADER & EXAM SELECTION ══ */}
      <div className="bg-white p-4 sm:p-5 rounded-[22px] border border-[#DDD7F3] shadow-[0_6px_22px_-8px_rgba(79,70,229,0.1)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex-1 relative">
          <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#5B21B6]" /> Select Examination
          </label>
          <div className="relative">
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="w-full appearance-none bg-[#F8FAFF] border border-indigo-100 rounded-xl px-4 py-2.5 text-sm font-black text-[#1E1B4B] focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-[#5B21B6] transition-all cursor-pointer pr-10"
            >
              <option value="" disabled>Select an Exam...</option>
              {examData.map(e => (
                <option key={e.id} value={e.id} className="text-xs font-semibold py-1">
                  {formatExamOptionLabel(e.name)}{e.term?.trim() ? ` (${e.term.trim()})` : ''}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-3.5 flex items-center pointer-events-none text-slate-400">
              <ChevronDown className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Action Controls: Refresh, WhatsApp Copy & View Switcher */}
        <div className="flex items-center gap-2.5 self-end md:self-auto pt-2 md:pt-4">
          <button
            onClick={() => fetchLatestExams(true)}
            disabled={refreshing}
            className="p-2.5 bg-[#F8FAFF] hover:bg-[#F2EDFF] border border-indigo-100 text-[#5B21B6] rounded-xl transition-all cursor-pointer"
            title="Refresh Status"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleCopyPendingReport}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white rounded-xl text-xs font-black shadow-sm transition-all cursor-pointer whitespace-nowrap"
            title="Copy pending list formatted for WhatsApp"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">WhatsApp</span> Pending Report
          </button>

          {/* View Mode Toggle */}
          <div className="flex items-center bg-[#F8FAFF] p-1 rounded-xl border border-indigo-100">
            <button
              onClick={() => setViewMode('cards')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#5B21B6]'
              }`}
              title="Class Cards View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Class Cards</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#5B21B6]'
              }`}
              title="Matrix Table View"
            >
              <Table className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Matrix Grid</span>
            </button>
          </div>
        </div>
      </div>

      {activeExamData ? (
        <>
          {/* ══ 2. COMPACT LIGHT PASTEL KPI SUMMARY METRICS ══ */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-gradient-to-br from-[#F2EDFF] to-[#E9E2FF] border border-[#D8CEF6] p-3.5 rounded-[18px] shadow-xs flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#5B21B6]">Total Classes</span>
                <p className="text-2xl font-black text-[#1E1B4B] leading-tight mt-0.5">{metrics.total}</p>
                <p className="text-[10px] font-bold text-slate-600">{metrics.totalSubjectEntries} Entries</p>
              </div>
              <div className="w-9 h-9 bg-[#5B21B6] text-white rounded-xl flex items-center justify-center shadow-xs shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-gradient-to-br from-[#E5FAEF] to-[#D1F5E3] border border-emerald-200 p-3.5 rounded-[18px] shadow-xs flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">Completed</span>
                <p className="text-2xl font-black text-emerald-950 leading-tight mt-0.5">{metrics.completed}</p>
                <p className="text-[10px] font-bold text-emerald-800/80">{metrics.completedSubjectEntries} Done</p>
              </div>
              <div className="w-9 h-9 bg-emerald-600 text-white rounded-xl flex items-center justify-center shadow-xs shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-gradient-to-br from-[#FFF6E5] to-[#FFEBC7] border border-amber-200 p-3.5 rounded-[18px] shadow-xs flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-800">In Progress</span>
                <p className="text-2xl font-black text-amber-950 leading-tight mt-0.5">{metrics.draft}</p>
                <p className="text-[10px] font-bold text-amber-800/80">Partial Drafts</p>
              </div>
              <div className="w-9 h-9 bg-amber-500 text-white rounded-xl flex items-center justify-center shadow-xs shrink-0">
                <Clock className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-gradient-to-br from-[#FFEFEF] to-[#FFDCE0] border border-rose-200 p-3.5 rounded-[18px] shadow-xs flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-rose-700">Pending</span>
                <p className="text-2xl font-black text-rose-950 leading-tight mt-0.5">{metrics.pending}</p>
                <p className="text-[10px] font-bold text-rose-800/80">{metrics.pendingSubjectEntries} Awaiting</p>
              </div>
              <div className="w-9 h-9 bg-rose-500 text-white rounded-xl flex items-center justify-center shadow-xs shrink-0">
                <AlertCircle className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* ══ 3. COMPACT FILTERS, PROGRESS & SEARCH BAR ══ */}
          <div className="bg-white p-3 rounded-[18px] border border-[#DDD7F3] shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2.5 py-1.5 rounded-xl bg-[#F2EDFF] text-[#5B21B6] text-xs font-black border border-[#DDD7F3]">
                {metrics.overallPercentage}% Complete
              </span>
              <div className="flex flex-wrap gap-1 p-1 bg-[#F8FAFF] rounded-xl border border-indigo-100">
                <button
                  onClick={() => setStatusFilter('all')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    statusFilter === 'all' ? 'bg-[#5B21B6] text-white shadow-xs' : 'text-slate-600 hover:text-[#5B21B6]'
                  }`}
                >
                  All ({metrics.total})
                </button>
                <button
                  onClick={() => setStatusFilter('pending')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    statusFilter === 'pending' ? 'bg-rose-500 text-white shadow-xs' : 'text-rose-600 hover:bg-rose-50'
                  }`}
                >
                  Pending ({metrics.pending})
                </button>
                <button
                  onClick={() => setStatusFilter('draft')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    statusFilter === 'draft' ? 'bg-amber-500 text-white shadow-xs' : 'text-amber-700 hover:bg-amber-50'
                  }`}
                >
                  Draft ({metrics.draft})
                </button>
                <button
                  onClick={() => setStatusFilter('completed')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    statusFilter === 'completed' ? 'bg-emerald-600 text-white shadow-xs' : 'text-emerald-700 hover:bg-emerald-50'
                  }`}
                >
                  Done ({metrics.completed})
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-1 lg:max-w-sm">
              <select
                value={selectedClassFilter}
                onChange={(e) => setSelectedClassFilter(e.target.value)}
                className="bg-[#F8FAFF] border border-indigo-100 rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#1E1B4B] focus:outline-none focus:border-[#5B21B6] cursor-pointer max-w-[130px] truncate"
              >
                <option value="all">All Classes</option>
                {processedClasses.map((cls: any) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} – {cls.section}
                  </option>
                ))}
              </select>

              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search class..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#F8FAFF] border border-indigo-100 rounded-xl pl-8 pr-6 py-1.5 text-xs font-bold text-[#1E1B4B] focus:outline-none focus:border-[#5B21B6] transition-all placeholder:text-slate-400"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ══ 4. VIEW MODE 1: COMPACT CLASS-WISE CARDS ══ */}
          {viewMode === 'cards' && (
            <div>
              {filteredClasses.length === 0 ? (
                <div className="bg-white rounded-[20px] p-10 text-center border border-[#DDD7F3] shadow-xs flex flex-col items-center justify-center">
                  <Shield className="w-8 h-8 text-indigo-300 mb-2" />
                  <h4 className="text-sm font-black text-[#1E1B4B]">No Classes Match Your Filter</h4>
                  <button
                    onClick={() => {
                      setStatusFilter('all');
                      setSelectedClassFilter('all');
                      setSearchQuery('');
                    }}
                    className="mt-3 px-4 py-1.5 bg-[#F2EDFF] hover:bg-indigo-100 text-[#5B21B6] rounded-xl text-xs font-black transition-all cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {filteredClasses.map((cls: any) => {
                    const isDone = cls.statusType === 'completed';
                    const hasPending = cls.pendingUnique > 0;

                    return (
                      <div
                        key={cls.id}
                        className="bg-white rounded-[18px] p-3.5 border border-[#DDD7F3] shadow-[0_4px_14px_-6px_rgba(79,70,229,0.08)] hover:shadow-md transition-all flex flex-col justify-between gap-2.5 relative overflow-hidden"
                      >
                        <div
                          className={`absolute top-0 left-0 w-1 h-full ${
                            isDone ? 'bg-emerald-500' : cls.statusType === 'draft' ? 'bg-amber-500' : 'bg-rose-500'
                          }`}
                        />

                        <div className="pl-2 flex items-center justify-between gap-2">
                          <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-[#F2EDFF] text-[#5B21B6] border border-[#DDD7F3]">
                            {cls.name} – {cls.section}
                          </span>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase border ${cls.badgeColor}`}>
                            {cls.isExplicitlyFrozen ? (
                              <><Lock className="w-2.5 h-2.5" /> Frozen</>
                            ) : isDone ? (
                              <><CheckCircle2 className="w-2.5 h-2.5" /> Done</>
                            ) : cls.statusType === 'draft' ? (
                              <><Edit3 className="w-2.5 h-2.5" /> Draft</>
                            ) : (
                              <><XCircle className="w-2.5 h-2.5" /> Pending</>
                            )}
                          </span>
                        </div>

                        <div className="pl-2 space-y-1">
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="font-bold text-slate-500">
                              {cls.enteredUnique}/{cls.totalUnique} Subjects
                            </span>
                            <span className={`font-black ${isDone ? 'text-emerald-600' : 'text-[#5B21B6]'}`}>
                              {cls.progress}%
                            </span>
                          </div>
                          <div className="w-full bg-indigo-50 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isDone ? 'bg-emerald-500' : cls.progress > 0 ? 'bg-[#5B21B6]' : 'bg-rose-400'
                              }`}
                              style={{ width: `${Math.max(cls.progress, 5)}%` }}
                            />
                          </div>
                        </div>

                        <div className="pl-2 pt-2 border-t border-indigo-50 flex items-center justify-between gap-2">
                          {hasPending ? (
                            <div className="flex-1 min-w-0 flex items-center gap-1 overflow-hidden">
                              <span className="text-[10px] font-black text-rose-600 truncate" title={cls.pendingSubjectsList.map((s: any) => s.name).join(', ')}>
                                Pending: {cls.pendingSubjectsList.map((s: any) => s.name).join(', ')}
                              </span>
                              <button
                                onClick={() => handleCopyClassPending(cls)}
                                className="p-1 text-slate-400 hover:text-[#5B21B6] shrink-0 cursor-pointer"
                                title="Copy pending subjects"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[10px] font-black text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                              All Entered
                            </span>
                          )}

                          <button
                            onClick={() => handleGoToMarksEntry(cls.id)}
                            className="px-2.5 py-1 bg-[#F2EDFF] hover:bg-[#5B21B6] text-[#5B21B6] hover:text-white rounded-lg text-[10px] font-black transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <span>Marks</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ══ 5. VIEW MODE 2: MATRIX GRID VIEW ══ */}
          {viewMode === 'table' && (
            <div className="bg-white rounded-[22px] shadow-sm border border-[#DDD7F3] overflow-hidden w-full">
              <div className="w-full overflow-x-auto">
                {filteredClasses.length === 0 ? (
                  <div className="p-10 flex flex-col items-center justify-center text-center">
                    <Shield className="w-8 h-8 text-indigo-200 mb-2" />
                    <p className="text-xs font-bold text-slate-500">No classes match current filter criteria.</p>
                  </div>
                ) : (
                  <table className="student-grid-table w-full text-left border-collapse min-w-max">
                    <thead>
                      <tr className="bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6]">
                        <th className="px-4 py-3.5 text-[11px] font-black uppercase tracking-wider !text-white border-r border-white/15 whitespace-nowrap sticky left-0 bg-[#6D38EA] z-20 min-w-[140px]">
                          Class / Section
                        </th>
                        {allSubjectNames.map(subName => (
                          <th key={subName} className="px-3 py-3.5 text-[11px] font-black uppercase tracking-wider !text-white border-r border-white/15 text-center whitespace-nowrap min-w-[100px]">
                            {subName}
                          </th>
                        ))}
                        <th className="px-4 py-3.5 text-[11px] font-black uppercase tracking-wider !text-white border-r border-white/15 text-center whitespace-nowrap min-w-[95px]">
                          Progress
                        </th>
                        <th className="px-4 py-3.5 text-[11px] font-black uppercase tracking-wider !text-white border-r border-white/15 text-center whitespace-nowrap min-w-[110px]">
                          Status
                        </th>
                        <th className="px-4 py-3.5 text-[11px] font-black uppercase tracking-wider !text-white text-center whitespace-nowrap min-w-[110px]">
                          Action
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredClasses.map((cls: any, rowIdx: number) => {
                        const rowBg = rowIdx % 2 === 0 ? 'bg-white' : 'bg-[#F8FAFF]';
                        return (
                          <tr key={cls.id} className={`${rowBg} hover:bg-[#F2EDFF]/50 transition-colors border-b border-indigo-50`}>
                            <td className={`px-4 py-3 border-r border-indigo-50 sticky left-0 z-10 ${rowBg}`}>
                              <span className="inline-flex items-center px-2.5 py-1 rounded-xl text-xs font-black bg-[#F2EDFF] text-[#5B21B6] border border-[#DDD7F3] whitespace-nowrap">
                                {cls.name} – {cls.section}
                              </span>
                            </td>

                            {allSubjectNames.map(subName => {
                              const applicable = cls.classSubjectNames.has(subName);
                              const entered = cls.enteredSet.has(subName);

                              if (!applicable) {
                                return (
                                  <td key={subName} className="px-3 py-3 border-r border-indigo-50 text-center">
                                    <Minus className="w-3.5 h-3.5 text-slate-300 mx-auto" />
                                  </td>
                                );
                              }

                              return (
                                <td key={subName} className="px-3 py-3 border-r border-indigo-50 text-center">
                                  {entered ? (
                                    <div className="flex flex-col items-center gap-0.5">
                                      <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
                                        <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={3} />
                                      </div>
                                      <span className="text-[9px] font-black text-emerald-600 uppercase tracking-wider">Done</span>
                                    </div>
                                  ) : (
                                    <div className="flex flex-col items-center gap-0.5">
                                      <div className="w-6 h-6 rounded-full bg-rose-100 flex items-center justify-center mx-auto">
                                        <XCircle className="w-3.5 h-3.5 text-rose-500" />
                                      </div>
                                      <span className="text-[9px] font-black text-rose-500 uppercase tracking-wider">Pending</span>
                                    </div>
                                  )}
                                </td>
                              );
                            })}

                            <td className="px-4 py-3 border-r border-indigo-50 text-center">
                              <div className="flex flex-col items-center gap-1">
                                <div className="w-full bg-indigo-50 rounded-full h-2 overflow-hidden mx-auto" style={{ maxWidth: 70 }}>
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                      width: `${cls.progress}%`,
                                      backgroundColor: cls.progress === 100 ? '#10b981' : cls.progress > 0 ? '#5B21B6' : '#f43f5e'
                                    }}
                                  />
                                </div>
                                <span className="text-[10px] font-black text-slate-500">
                                  {cls.enteredUnique}/{cls.totalUnique}
                                </span>
                              </div>
                            </td>

                            <td className="px-3 py-3 border-r border-indigo-50 text-center">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wide border ${cls.badgeColor}`}>
                                {cls.isExplicitlyFrozen ? (
                                  <><Lock className="w-3 h-3" /> Frozen</>
                                ) : (isPublished && cls.hasMarks) ? (
                                  <><CheckCircle2 className="w-3 h-3" /> Published</>
                                ) : cls.statusType === 'completed' ? (
                                  <><CheckCircle2 className="w-3 h-3" /> Completed</>
                                ) : cls.hasMarks ? (
                                  <><Edit3 className="w-3 h-3" /> Draft</>
                                ) : (
                                  <><XCircle className="w-3 h-3" /> Pending</>
                                )}
                              </span>
                            </td>

                            <td className="px-3 py-3 text-center">
                              <button
                                onClick={() => handleGoToMarksEntry(cls.id)}
                                className="px-3 py-1.5 bg-[#F2EDFF] hover:bg-[#5B21B6] text-[#5B21B6] hover:text-white rounded-xl text-[11px] font-black transition-all cursor-pointer inline-flex items-center gap-1"
                              >
                                Enter Marks
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* ══ 6. LEGEND & FOOTER ══ */}
          {activeExamData && allSubjectNames.length > 0 && (
            <div className="bg-white p-4 rounded-[20px] border border-[#DDD7F3] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-4">
                <span className="font-black text-[#1E1B4B] uppercase tracking-wider text-[10px]">Legend:</span>
                <span className="flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center">
                    <Check className="w-3 h-3 text-emerald-600" strokeWidth={3} />
                  </div>
                  <span className="font-semibold text-slate-700">Marks Entered (Done)</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded-full bg-rose-100 flex items-center justify-center">
                    <XCircle className="w-3 h-3 text-rose-500" />
                  </div>
                  <span className="font-semibold text-slate-700">Pending Marks Entry</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Minus className="w-4 h-4 text-slate-300" />
                  <span className="font-semibold text-slate-700">Not Applicable For Class</span>
                </span>
              </div>

              <div className="text-[11px] font-bold text-slate-400">
                Tip: Click "WhatsApp Pending Report" above to copy a full summary to share with subject teachers!
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="p-12 flex flex-col items-center justify-center text-center bg-white rounded-[24px] border border-[#DDD7F3]">
          <Shield className="w-10 h-10 text-indigo-200 mb-2" />
          <p className="text-sm font-bold text-slate-500">Please select an exam to view class-wise status.</p>
        </div>
      )}
    </div>
  );
};

export default ExamStatusTab;
