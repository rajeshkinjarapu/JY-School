import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, BookOpen, School, UserCheck, UserX, Edit3, Check,
  X, ChevronRight, Calendar, Clock, RefreshCw, Search
} from 'lucide-react';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { PageHeader } from '../../components/UI/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { DataCache } from '../../services/dataCache';
import { getPhotoUrl } from '../../utils/photo';
import toast from 'react-hot-toast';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const extractArray = <T = any>(res: any): T[] => {
  const payload = res?.data ?? res;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const getClassRank = (clsName: string = ''): number => {
  const lower = clsName.toLowerCase().trim();
  if (lower.includes('nur')) return 1;
  if (lower.includes('pp1') || lower.includes('pp-1') || lower.includes('lkg')) return 2;
  if (lower.includes('pp2') || lower.includes('pp-2') || lower.includes('ukg')) return 3;
  const m = lower.match(/(\d+)/);
  return m ? 10 + parseInt(m[1], 10) : 999;
};

const getClassBadgeColors = (clsName: string = ''): string => {
  const rank = getClassRank(clsName);
  if (rank <= 3) return 'from-[#EC4899] to-[#DB2777]';
  if (rank <= 15) return 'from-[#3B82F6] to-[#2563EB]';
  if (rank <= 17) return 'from-[#8B5CF6] to-[#6D28D9]';
  return 'from-[#0EA5E9] to-[#0284C7]';
};

const getClassShortBadge = (clsName: string = ''): string => {
  const upper = clsName.trim().toUpperCase();
  if (upper.startsWith('NUR')) return 'NUR';
  if (upper.startsWith('PP1')) return 'PP1';
  if (upper.startsWith('PP2')) return 'PP2';
  const m = upper.match(/^(\d+\w*)/);
  return m ? m[1] : upper.slice(0, 4) || 'CLS';
};

const getWhatsAppUrl = (rawPhone: string) => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}`;
};

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <path
      fill="#25D366"
      d="M16 3C8.82 3 3 8.82 3 16c0 2.31.61 4.56 1.77 6.55L3 29l6.61-1.73A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3z"
    />
    <path
      fill="#FFFFFF"
      d="M23.06 19.63c-.36-.18-2.14-1.06-2.47-1.18-.33-.12-.57-.18-.81.18-.24.36-.93 1.18-1.14 1.42-.21.24-.42.27-.78.09-.36-.18-1.52-.56-2.9-1.79-1.07-.96-1.8-2.14-2.01-2.5-.21-.36-.02-.55.16-.73.16-.16.36-.42.54-.63.18-.21.24-.36.36-.6.12-.24.06-.45-.03-.63-.09-.18-.81-1.95-1.11-2.67-.29-.7-.59-.61-.81-.62h-.69c-.24 0-.63.09-.96.45-.33.36-1.26 1.23-1.26 3s1.29 3.48 1.47 3.72c.18.24 2.54 3.88 6.15 5.44.86.37 1.53.59 2.05.76.86.27 1.65.23 2.27.14.69-.1 2.14-.87 2.44-1.72.3-.84.3-1.56.21-1.72-.09-.15-.33-.24-.69-.42z"
    />
  </svg>
);

const TeacherPhotoAvatar: React.FC<{
  name?: string;
  photoUrl?: string | null;
  sizeClass?: string;
}> = ({ name = 'Teacher', photoUrl, sizeClass = 'w-8 h-8 rounded-xl' }) => {
  const [imgErr, setImgErr] = useState(false);
  const resolved = useMemo(() => getPhotoUrl(photoUrl), [photoUrl]);
  const initials = useMemo(
    () =>
      (name || 'T')
        .trim()
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase(),
    [name]
  );

  return (
    <div className={`${sizeClass} overflow-hidden bg-gradient-to-br from-[#10B981] to-[#0D9488] text-white font-black text-[11px] flex items-center justify-center shrink-0 border border-emerald-100 shadow-2xs`}>
      {resolved && !imgErr ? (
        <img
          src={resolved}
          alt={name}
          onError={() => setImgErr(true)}
          className="w-full h-full object-cover object-top"
          loading="lazy"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
};

export const SubjectDetailsPage: React.FC = () => {
  const { name } = useParams<{ name: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [classes, setClasses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [timetableSlots, setTimetableSlots] = useState<any[]>([]);
  const [assigning, setAssigning] = useState<string | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'faculty' | 'timetable'>('faculty');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ASSIGNED' | 'UNASSIGNED'>('ALL');

  const fetchData = useCallback(async (isManual = false) => {
    if (!name) return;
    if (isManual) setRefreshing(true);
    else setLoading(true);
    try {
      const [subRes, teachRes]: any = await Promise.all([
        api.get('/api/subjects?limit=5000'),
        api.get('/api/teachers?limit=5000'),
      ]);

      const allSubjects = extractArray<any>(subRes);
      const related = allSubjects
        .filter((s: any) => s.name?.trim().toUpperCase() === name.trim().toUpperCase())
        .sort((a: any, b: any) => {
          const nameA = a.class?.name || '';
          const nameB = b.class?.name || '';
          const rA = getClassRank(nameA);
          const rB = getClassRank(nameB);
          if (rA !== rB) return rA - rB;
          const labelA = `${nameA}-${a.class?.section || ''}`;
          const labelB = `${nameB}-${b.class?.section || ''}`;
          return labelA.localeCompare(labelB, undefined, { numeric: true });
        });
      setClasses(related);

      const teacherList = extractArray<any>(teachRes);
      setTeachers(teacherList);

      const initSelected: Record<string, string> = {};
      related.forEach((s: any) => {
        initSelected[s.id] = s.classSubjectTeachers?.[0]?.teacherId || '';
      });
      setSelectedTeacher(initSelected);

      if (related.length > 0) {
        const slots: any[] = [];
        await Promise.all(
          related.map(async (s: any) => {
            try {
              const ttRes: any = await api.get(`/api/timetable/class?classId=${s.classId}`);
              const ttData = extractArray<any>(ttRes);
              const subjectSlots = ttData.filter((slot: any) => slot.subjectId === s.id);
              slots.push(...subjectSlots);
            } catch {
              // skip if no timetable
            }
          })
        );
        setTimetableSlots(slots);
      } else {
        setTimetableSlots([]);
      }
    } catch {
      toast.error('Failed to load subject data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [name]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAssignTeacher = async (subjectEntry: any) => {
    const tid = selectedTeacher[subjectEntry.id] || '';
    setSavingId(subjectEntry.id);
    try {
      await api.post('/api/subjects/assign-teacher', {
        classId: subjectEntry.classId,
        subjectId: subjectEntry.id,
        teacherId: tid || null,
      });
      toast.success(tid ? 'Teacher assigned successfully!' : 'Teacher unassigned successfully!');
      DataCache.invalidate('subjects');
      DataCache.invalidate('classes');
      setAssigning(null);
      await fetchData(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error?.message || 'Failed to update teacher assignment');
    } finally {
      setSavingId(null);
    }
  };

  const totalClasses = classes.length;
  const assignedClassesCount = useMemo(
    () => classes.filter((c) => Boolean(c.classSubjectTeachers?.[0]?.teacherId)).length,
    [classes]
  );
  const unassignedCount = totalClasses - assignedClassesCount;
  const weeklyPeriods = timetableSlots.length;
  const coveragePct = totalClasses > 0 ? Math.round((assignedClassesCount / totalClasses) * 100) : 0;

  const slotCountBySubjectId = useMemo(() => {
    const map: Record<string, number> = {};
    timetableSlots.forEach((slot) => {
      if (slot.subjectId) {
        map[slot.subjectId] = (map[slot.subjectId] || 0) + 1;
      }
    });
    return map;
  }, [timetableSlots]);

  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return classes.filter((cls) => {
      const hasTeacher = Boolean(cls.classSubjectTeachers?.[0]?.teacherId);
      if (statusFilter === 'ASSIGNED' && !hasTeacher) return false;
      if (statusFilter === 'UNASSIGNED' && hasTeacher) return false;
      if (!q) return true;
      const classLabel = `${cls.class?.name || ''}-${cls.class?.section || ''}`.toLowerCase();
      const teacherName = (cls.classSubjectTeachers?.[0]?.teacher?.user?.name || '').toLowerCase();
      const teacherPhone = (cls.classSubjectTeachers?.[0]?.teacher?.user?.phone || '').toLowerCase();
      return classLabel.includes(q) || teacherName.includes(q) || teacherPhone.includes(q);
    });
  }, [classes, searchQuery, statusFilter]);

  const slotsByDay: Record<string, any[]> = {};
  DAYS.forEach((d) => { slotsByDay[d] = []; });
  timetableSlots.forEach((slot) => {
    const day = slot.day;
    if (slotsByDay[day]) slotsByDay[day].push(slot);
    else slotsByDay[day] = [slot];
  });
  const hasAnySlots = timetableSlots.length > 0;
  const activeDays = DAYS.filter((d) => slotsByDay[d].length > 0);

  if (loading) {
    return (
      <div className="flex flex-col h-full bg-[#F4F7FC] text-slate-800 overflow-hidden">
        <PageHeader title={`${name} • Curriculum & Faculty`} icon={<BookOpen className="w-5 h-5 text-white" />} />
        <div className="flex items-center justify-center flex-1">
          <LoadingSpinner size="lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-[#F3F4FC] via-[#F7F5FF] to-[#EEF2FC] text-slate-800 overflow-hidden">
      <PageHeader
        title={`${name} • Curriculum & Faculty`}
        icon={<BookOpen className="w-5 h-5 text-white" />}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/subjects')}
              className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Subjects</span>
            </button>
            <button
              type="button"
              onClick={() => fetchData(true)}
              disabled={refreshing}
              className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-[#1E1B4B] text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#5B21B6] ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        }
      />

      <div className="flex-1 min-h-0 flex flex-col w-full px-2 sm:px-3 pt-2.5 pb-1.5 gap-2.5 overflow-hidden">
        {/* Compact Toolbar: Tabs + Filter Pills + Search + Coverage */}
        <div className="bg-white/95 backdrop-blur-md rounded-[18px] border border-[#DDD7F3] px-3 py-2 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center bg-[#F3F1FC] p-1 rounded-xl border border-[#E4DDF8] shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('faculty')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'faculty'
                    ? 'bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#1E1B4B]'
                }`}
              >
                <School className="w-3.5 h-3.5" />
                <span>Class Faculty ({totalClasses})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('timetable')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'timetable'
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#0284C7] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#1E1B4B]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Timetable ({weeklyPeriods})</span>
              </button>
            </div>

            {activeTab === 'faculty' && (
              <div className="inline-flex items-center bg-[#F4F5FB] p-1 rounded-xl border border-indigo-100 text-[11px] font-extrabold shrink-0">
                <button
                  type="button"
                  onClick={() => setStatusFilter('ALL')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    statusFilter === 'ALL' ? 'bg-white text-[#5B21B6] shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  All ({totalClasses})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('ASSIGNED')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    statusFilter === 'ASSIGNED' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Assigned ({assignedClassesCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('UNASSIGNED')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    statusFilter === 'UNASSIGNED' ? 'bg-amber-500 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Unassigned ({unassignedCount})
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-1 lg:justify-end">
            {activeTab === 'faculty' && (
              <div className="relative flex-1 lg:max-w-xs">
                <Search className="w-4 h-4 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search class, teacher or mobile..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#F8FAFF] border border-[#E7E4F6] rounded-xl pl-9 pr-3 py-1.5 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            )}

            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F6F4FE] border border-[#E4DDF8] shrink-0">
              <span className="text-[11px] font-extrabold text-slate-500">Coverage</span>
              <span className="text-xs font-black text-[#5B21B6]">{coveragePct}%</span>
            </div>
          </div>
        </div>

        {/* TAB 1: CLEAN CLASS FACULTY LIST TABLE */}
        {activeTab === 'faculty' ? (
          <>
            <div className="flex-1 min-h-0 overflow-auto hidden md:block bg-white rounded-[20px] shadow-[0_12px_32px_-6px_rgba(91,33,182,0.10)] border border-[#DDD7F3]">
              <table className="min-w-[820px] w-full text-sm text-left border-separate border-spacing-0">
                <thead className="sticky top-0 z-20 bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6]">
                  <tr className="bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6] !text-white font-extrabold uppercase tracking-wider text-[11px]">
                    <th className="px-4 py-3 text-center w-14 border-r border-white/20 border-b border-[#5B21B6] !text-white first:rounded-tl-[19px]">#</th>
                    <th className="px-5 py-3 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Class</th>
                    <th className="px-5 py-3 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Assigned Teacher</th>
                    <th className="px-5 py-3 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Mobile No</th>
                    <th className="px-4 py-3 text-center border-r border-white/20 border-b border-[#5B21B6] !text-white">Timetable</th>
                    <th className="px-4 py-3 text-center border-r border-white/20 border-b border-[#5B21B6] !text-white">Status</th>
                    {isAdmin && (
                      <th className="px-4 py-3 text-center border-b border-[#5B21B6] !text-white last:rounded-tr-[19px] w-40">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filteredClasses.length === 0 ? (
                    <tr>
                      <td colSpan={isAdmin ? 7 : 6} className="py-16 text-center text-slate-400 font-bold text-xs">
                        {classes.length === 0
                          ? 'This subject has not been mapped to any class yet.'
                          : 'No classes matched your search or filter.'}
                      </td>
                    </tr>
                  ) : (
                    filteredClasses.map((cls: any, idx: number) => {
                      const rowBorderBottom = idx === filteredClasses.length - 1 ? '' : 'border-b border-[#EAE7F6]';
                      const teacher = cls.classSubjectTeachers?.[0]?.teacher;
                      const currentTeacherName = teacher?.user?.name || '';
                      const teacherPhone = teacher?.user?.phone || '';
                      const currentTeacherId = cls.classSubjectTeachers?.[0]?.teacherId || '';
                      const isAssigningThis = assigning === cls.id;
                      const saving = savingId === cls.id;
                      const classLabel = cls.class ? `${cls.class.name}-${cls.class.section}` : 'N/A';
                      const classShort = getClassShortBadge(cls.class?.name || '');
                      const badgeGradient = getClassBadgeColors(cls.class?.name || '');
                      const classSlots = slotCountBySubjectId[cls.id] || 0;

                      return (
                        <tr
                          key={cls.id}
                          className="even:bg-[#FAF9FF] hover:bg-[#F3EFFE]/60 transition-colors bg-white"
                        >
                          <td className={`px-4 py-3 text-center text-xs font-bold text-[#1E1B4B] border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                            {idx + 1}
                          </td>
                          <td className={`px-5 py-3 border-r border-[#EAE7F6] whitespace-nowrap ${rowBorderBottom}`}>
                            <Link
                              to={`/classes/${cls.classId}`}
                              className="inline-flex items-center gap-3 group"
                            >
                              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${badgeGradient} text-white font-black text-[11px] flex items-center justify-center shadow-2xs shrink-0 group-hover:scale-105 transition-transform`}>
                                {classShort}
                              </div>
                              <span className="font-black text-xs text-[#1E1B4B] group-hover:text-[#5B21B6] transition-colors">
                                {classLabel}
                              </span>
                            </Link>
                          </td>
                          <td className={`px-5 py-3 border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                            {isAssigningThis ? (
                              <select
                                className="w-full max-w-xs px-3 py-1.5 text-xs font-bold border border-[#C4B5FD] rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white text-slate-800 cursor-pointer"
                                value={selectedTeacher[cls.id] || ''}
                                onChange={(e) => setSelectedTeacher((prev) => ({ ...prev, [cls.id]: e.target.value }))}
                              >
                                <option value="">-- Unassigned --</option>
                                {teachers.map((t: any) => (
                                  <option key={t.id} value={t.id}>
                                    {t.user?.name} ({t.employeeId})
                                  </option>
                                ))}
                              </select>
                            ) : currentTeacherName ? (
                              <div className="flex items-center gap-2.5">
                                <TeacherPhotoAvatar
                                  name={currentTeacherName}
                                  photoUrl={teacher?.user?.photoUrl}
                                  sizeClass="w-9 h-9 rounded-xl"
                                />
                                <span className="font-extrabold text-xs text-[#1E1B4B] uppercase">
                                  {currentTeacherName}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs font-semibold text-slate-400 italic">Not Assigned</span>
                            )}
                          </td>
                          <td className={`px-5 py-3 border-r border-[#EAE7F6] whitespace-nowrap ${rowBorderBottom}`}>
                            {currentTeacherName && teacherPhone ? (
                              <div className="inline-flex items-center gap-2">
                                <a
                                  href={getWhatsAppUrl(teacherPhone)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white hover:bg-[#DCFCE7] border border-[#25D366]/35 shadow-2xs hover:scale-110 transition-all shrink-0"
                                  title={`Message ${currentTeacherName} on WhatsApp`}
                                >
                                  <WhatsAppIcon className="w-4 h-4" />
                                </a>
                                <a
                                  href={`tel:${teacherPhone}`}
                                  className="text-xs font-mono font-bold text-[#5B21B6] hover:underline"
                                  title={`Call ${teacherPhone}`}
                                >
                                  {teacherPhone}
                                </a>
                              </div>
                            ) : (
                              <span className="text-xs font-semibold text-slate-400">—</span>
                            )}
                          </td>
                          <td className={`px-4 py-3 text-center border-r border-[#EAE7F6] whitespace-nowrap ${rowBorderBottom}`}>
                            {classSlots > 0 ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-indigo-50 text-[#4338CA] border border-indigo-200">
                                <Clock className="w-3 h-3" />
                                <span>{classSlots} {classSlots === 1 ? 'Period' : 'Periods'} / wk</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-50 text-slate-400 border border-slate-200/80">
                                Not Scheduled
                              </span>
                            )}
                          </td>
                          <td className={`px-4 py-3 text-center border-r border-[#EAE7F6] whitespace-nowrap ${rowBorderBottom}`}>
                            {currentTeacherName ? (
                              <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#15803D] bg-[#DCFCE7] border border-[#BBF7D0] px-2.5 py-1 rounded-full">
                                <UserCheck className="w-3 h-3" /> Assigned
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                                <UserX className="w-3 h-3" /> Unassigned
                              </span>
                            )}
                          </td>
                          {isAdmin && (
                            <td className={`px-4 py-3 text-center whitespace-nowrap ${rowBorderBottom}`}>
                              {isAssigningThis ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleAssignTeacher(cls)}
                                    disabled={saving}
                                    className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-2xs cursor-pointer disabled:opacity-60"
                                  >
                                    {saving ? <LoadingSpinner size="sm" /> : <><Check className="w-3 h-3" /> Save</>}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setAssigning(null)}
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                                    title="Cancel"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAssigning(cls.id);
                                    setSelectedTeacher((prev) => ({ ...prev, [cls.id]: currentTeacherId }));
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-[#EFEAFE] hover:bg-[#5B21B6] text-[#5B21B6] hover:text-white text-[11px] font-extrabold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                                  title="Assign or change teacher"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>{currentTeacherName ? 'Change' : 'Assign'}</span>
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Clean Vertical List View */}
            <div className="flex-1 min-h-0 overflow-y-auto md:hidden space-y-2 pb-4">
              {filteredClasses.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center text-xs font-bold text-slate-400 border border-[#DDD7F3]">
                  {classes.length === 0 ? 'No classes mapped yet.' : 'No classes matched your search.'}
                </div>
              ) : (
                filteredClasses.map((cls: any, idx: number) => {
                  const teacher = cls.classSubjectTeachers?.[0]?.teacher;
                  const currentTeacherName = teacher?.user?.name || '';
                  const teacherPhone = teacher?.user?.phone || '';
                  const currentTeacherId = cls.classSubjectTeachers?.[0]?.teacherId || '';
                  const isAssigningThis = assigning === cls.id;
                  const saving = savingId === cls.id;
                  const classLabel = cls.class ? `${cls.class.name}-${cls.class.section}` : 'N/A';
                  const classShort = getClassShortBadge(cls.class?.name || '');
                  const badgeGradient = getClassBadgeColors(cls.class?.name || '');
                  const classSlots = slotCountBySubjectId[cls.id] || 0;

                  return (
                    <div
                      key={cls.id}
                      className="bg-white rounded-[16px] p-3.5 border border-[#DDD7F3] shadow-2xs space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link to={`/classes/${cls.classId}`} className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${badgeGradient} text-white font-black text-[11px] flex items-center justify-center shrink-0`}>
                            {classShort}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-black text-[#1E1B4B] truncate">
                              {idx + 1}. {classLabel}
                            </p>
                            <p className="text-[10.5px] font-bold text-slate-500 truncate">
                              {currentTeacherName || 'Not Assigned'}
                            </p>
                          </div>
                        </Link>
                        {isAdmin && !isAssigningThis && (
                          <button
                            type="button"
                            onClick={() => {
                              setAssigning(cls.id);
                              setSelectedTeacher((prev) => ({ ...prev, [cls.id]: currentTeacherId }));
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#EFEAFE] text-[#5B21B6] text-[11px] font-extrabold shrink-0 cursor-pointer"
                          >
                            {currentTeacherName ? 'Change' : 'Assign'}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
                        {currentTeacherName && teacherPhone ? (
                          <a
                            href={getWhatsAppUrl(teacherPhone)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 font-mono font-bold text-[#5B21B6]"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5" />
                            <span>{teacherPhone}</span>
                          </a>
                        ) : (
                          <span className="text-slate-400 font-semibold">No phone</span>
                        )}
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          classSlots > 0
                            ? 'bg-indigo-50 text-[#4338CA] border-indigo-200'
                            : 'bg-slate-50 text-slate-400 border-slate-200'
                        }`}>
                          {classSlots > 0 ? `${classSlots} Periods / wk` : 'Not Scheduled'}
                        </span>
                      </div>

                      {isAssigningThis && (
                        <div className="pt-2 border-t border-indigo-50 space-y-2">
                          <select
                            className="w-full px-3 py-2 text-xs font-bold border border-indigo-200 rounded-xl bg-white text-slate-800"
                            value={selectedTeacher[cls.id] || ''}
                            onChange={(e) => setSelectedTeacher((prev) => ({ ...prev, [cls.id]: e.target.value }))}
                          >
                            <option value="">-- Unassigned --</option>
                            {teachers.map((t: any) => (
                              <option key={t.id} value={t.id}>
                                {t.user?.name} ({t.employeeId})
                              </option>
                            ))}
                          </select>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleAssignTeacher(cls)}
                              disabled={saving}
                              className="flex-1 py-1.5 rounded-xl bg-[#5B21B6] text-white text-xs font-extrabold"
                            >
                              {saving ? 'Saving...' : 'Save'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setAssigning(null)}
                              className="flex-1 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-extrabold"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        ) : (
          /* TAB 2: WEEKLY TIMETABLE SCHEDULE LIST */
          <div className="flex-1 min-h-0 overflow-y-auto">
            {!hasAnySlots ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[20px] border border-dashed border-[#DDD7F3] text-center">
                <Calendar className="w-12 h-12 text-indigo-200 mb-3" />
                <h3 className="text-base font-black text-[#1E1B4B]">No timetable slots configured</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  This subject has not been scheduled in the timetable yet.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/timetable')}
                  className="mt-4 flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white text-xs font-extrabold rounded-xl hover:opacity-95 transition cursor-pointer"
                >
                  Open Timetable <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-[20px] border border-[#DDD7F3] shadow-[0_12px_32px_-6px_rgba(91,33,182,0.10)] overflow-hidden divide-y divide-indigo-50">
                {activeDays.map((day) => (
                  <div key={day} className="flex flex-col sm:flex-row sm:items-stretch">
                    <div className="sm:w-32 shrink-0 flex items-center justify-center bg-[#FAF9FF] sm:border-r border-indigo-100 px-3 py-3 sm:py-4">
                      <span className="text-xs font-black text-[#5B21B6] uppercase tracking-wider">{day}</span>
                    </div>
                    <div className="flex flex-wrap gap-2.5 p-3.5 items-center">
                      {slotsByDay[day]
                        .sort((a, b) => a.periodNumber - b.periodNumber)
                        .map((slot: any, si: number) => (
                          <div
                            key={slot.id || si}
                            className="flex items-center gap-2 px-3 py-2 bg-[#EFEAFE]/70 border border-[#DDD6FE] rounded-xl"
                          >
                            <Clock className="w-3.5 h-3.5 text-[#5B21B6] shrink-0" />
                            <div>
                              <p className="text-xs font-black text-[#1E1B4B]">
                                {slot.startTime} – {slot.endTime}
                              </p>
                              <p className="text-[10.5px] text-[#5B21B6] font-bold">
                                {slot.class ? `${slot.class.name}-${slot.class.section}` : ''}
                                {slot.room ? ` · Room ${slot.room}` : ''}
                              </p>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SubjectDetailsPage;
