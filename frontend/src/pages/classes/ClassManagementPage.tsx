import React, { useEffect, useState, useMemo } from 'react';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import {
  School, Users, Plus, Edit3, Search,
  Calendar, AlertCircle, ArrowRight,
  RefreshCw, X
  Calendar, AlertCircle, RefreshCw, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { DataCache } from '../../services/dataCache';
import { useAcademicYear } from '../../contexts/AcademicYearContext';
import { PageHeader } from '../../components/UI/PageHeader';
import { getPhotoUrl } from '../../utils/photo';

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

// Dynamic Color & Stage Theme Generator per Class/Grade
const getClassTheme = (name: string) => {
  const lower = (name || '').toLowerCase();
  if (lower.includes('nur') || lower.includes('lkg') || lower.includes('ukg') || lower.includes('pp')) {
    return {
      stage: 'Pre-Primary',
      gradient: 'from-[#EC4899] via-[#F43F5E] to-[#E11D48]',
      softBg: 'bg-pink-50',
      border: 'border-pink-200/90',
      text: 'text-[#BE185D]',
      badge: 'bg-[#FFF0F6] text-[#BE185D] border border-pink-200/80',
      iconBg: 'bg-gradient-to-br from-[#EC4899] to-[#E11D48] text-white shadow-pink-500/25',
      progressFill: 'bg-gradient-to-r from-[#EC4899] to-[#F43F5E]',
    };
  }
  if (lower.includes('10') || lower.includes('9')) {
    return {
      stage: 'High School',
      gradient: 'from-[#10B981] via-[#059669] to-[#0D9488]',
      softBg: 'bg-emerald-50',
      border: 'border-emerald-200/90',
      text: 'text-[#047857]',
      badge: 'bg-[#ECFDF5] text-[#047857] border border-emerald-200/80',
      iconBg: 'bg-gradient-to-br from-[#10B981] to-[#0D9488] text-white shadow-emerald-500/25',
      progressFill: 'bg-gradient-to-r from-[#10B981] to-[#0D9488]',
    };
  }
  if (lower.includes('1') || lower.includes('2') || lower.includes('3')) {
    return {
      stage: 'Primary',
      gradient: 'from-[#3B82F6] via-[#4F46E5] to-[#4338CA]',
      softBg: 'bg-indigo-50',
      border: 'border-indigo-200/90',
      text: 'text-[#3730A3]',
      badge: 'bg-[#EEF2FF] text-[#3730A3] border border-indigo-200/80',
      iconBg: 'bg-gradient-to-br from-[#3B82F6] to-[#4F46E5] text-white shadow-indigo-500/25',
      progressFill: 'bg-gradient-to-r from-[#3B82F6] to-[#4F46E5]',
    };
  }
  if (lower.includes('4') || lower.includes('5') || lower.includes('6')) {
    return {
      stage: 'Upper Primary',
      gradient: 'from-[#8B5CF6] via-[#7C3AED] to-[#6D28D9]',
      softBg: 'bg-violet-50',
      border: 'border-violet-200/90',
      text: 'text-[#5B21B6]',
      badge: 'bg-[#F5F3FF] text-[#5B21B6] border border-violet-200/80',
      iconBg: 'bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white shadow-violet-500/25',
      progressFill: 'bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9]',
    };
  }
  return {
    stage: 'Middle School',
    gradient: 'from-[#F59E0B] via-[#EA580C] to-[#D97706]',
    softBg: 'bg-amber-50',
    border: 'border-amber-200/90',
    text: 'text-[#B45309]',
    badge: 'bg-[#FFFBEB] text-[#B45309] border border-amber-200/80',
    iconBg: 'bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white shadow-amber-500/25',
    progressFill: 'bg-gradient-to-r from-[#F59E0B] to-[#EA580C]',
  };
};

const getClassMonogram = (name: string) => {
  const clean = (name || '').trim().toUpperCase();
  if (!clean) return 'CL';
  if (clean.startsWith('NUR')) return 'NUR';
  if (clean.startsWith('PP')) return clean.slice(0, 3);
  const numMatch = clean.match(/\d+/);
  if (numMatch) return numMatch[0];
  return clean.slice(0, 3);
};

const ClassTeacherBadge: React.FC<{ name?: string; phone?: string; photoUrl?: string }> = ({
  const ClassTeacherBadge: React.FC<{
    name?: string;
    phone?: string;
    photoUrl?: string;
    showPhone?: boolean;
  }> = ({
    name,
    phone,
    photoUrl,
    showPhone = false,
  }) => {
      const [imgErr, setImgErr] = useState(false);
      const resolvedPhoto = useMemo(() => getPhotoUrl(photoUrl), [photoUrl]);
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
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl overflow-hidden bg-gradient-to-br from-[#6366F1] to-[#7C3AED] text-white font-black text-[11px] flex items-center justify-center shrink-0 shadow-2xs border border-indigo-200/80">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-12 rounded-xl overflow-hidden bg-gradient-to-br from-[#6366F1] to-[#7C3AED] text-white font-black text-xs flex items-center justify-center shrink-0 shadow-xs ring-2 ring-white border border-indigo-200/90">
                {resolvedPhoto && !imgErr ? (
                  <img
                    src={resolvedPhoto}
                    alt={name || 'Class Teacher'}
                    onError={() => setImgErr(true)}
                    className="w-full h-full object-cover"
                    className="w-full h-full object-cover object-top"
                    loading="lazy"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-extrabold text-xs text-[#1E1B4B] uppercase truncate">{name}</p>
                {phone && (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <p className="font-extrabold text-xs sm:text-[13px] text-[#1E1B4B] uppercase truncate">{name}</p>
                    {showPhone && phone && (
                      <div className="flex items-center gap-1.5 mt-1">
                        <a
                          href={getWhatsAppUrl(phone)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center justify-center w-4 h-4 rounded-full hover:scale-110 transition-transform shrink-0"
                          className="inline-flex items-center justify-center w-5 h-5 rounded-full hover:scale-110 transition-transform shrink-0"
                          title={`WhatsApp ${name}`}
                        >
                          <WhatsAppIcon className="w-4 h-4" />
                          <WhatsAppIcon className="w-[18px] h-[18px]" />
                        </a>
                        <a
                          href={`tel:${phone}`}
                          className="text-[11px] text-[#5B21B6] hover:underline font-mono font-bold truncate"
                          className="text-xs text-[#5B21B6] hover:underline font-mono font-bold truncate"
                          title={`Call ${phone}`}
                        >
                          {phone}
                        </a>
                      </div>
                    )}
                  </div>
    </div>
              );
};

export const ClassManagementPage: React.FC = () => {
  const {user} = useAuth();
              const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
              const {selectedYear} = useAcademicYear();

              const [classes, setClasses] = useState<any[]>([]);
              const [loading, setLoading] = useState(true);
              const [teachers, setTeachers] = useState<any[]>([]);
              const [searchQuery, setSearchQuery] = useState('');
              const [selectedTeacherFilter, setSelectedTeacherFilter] = useState<'all' | 'assigned' | 'unassigned'>('all');

              // Form modal states
              const [showModal, setShowModal] = useState(false);
              const [editingClassId, setEditingClassId] = useState<string | null>(null);
              const [name, setName] = useState('');
              const [section, setSection] = useState('');
              const [academicYear, setAcademicYear] = useState(selectedYear);
              const [classTeacherId, setClassTeacherId] = useState('');
              const [capacity, setCapacity] = useState(40);
              const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchInitialData = async (forceRefresh = false) => {
    try {
                setLoading(true);
              const [resClasses, cachedTeachers] = await Promise.all([
              api.get('/api/classes', {
                params: {
                academicYear: selectedYear,
              limit: 100,
              ...(forceRefresh ? {refresh: 'true' } : { }),
          },
        }),
              DataCache.get('teachers', forceRefresh)
              ]);
              const classList = resClasses.data?.data || resClasses.data || [];
              setClasses(classList);
              if (cachedTeachers) {
                setTeachers(Array.isArray(cachedTeachers) ? cachedTeachers : (cachedTeachers.data || []));
      }
    } catch (e) {
                console.error(e);
              toast.error('Failed to load class directory');
    } finally {
                setLoading(false);
    }
  };

  useEffect(() => {
                fetchInitialData(true);
  }, [selectedYear]);

  const teachersById = useMemo(() => {
    const map: Record<string, any> = { };
    teachers.forEach((t) => {
      if (t?.id) map[t.id] = t;
    });
              return map;
  }, [teachers]);

  // Filtered classes calculation
  const filteredClasses = useMemo(() => {
    return classes.filter((cls) => {
      const matchSearch =
              cls.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
              cls.section?.toLowerCase().includes(searchQuery.toLowerCase()) ||
              cls.academicYear?.toLowerCase().includes(searchQuery.toLowerCase()) ||
              cls.classTeacher?.user?.name?.toLowerCase().includes(searchQuery.toLowerCase());

              if (!matchSearch) return false;

              if (selectedTeacherFilter === 'assigned') {
        return !!cls.classTeacherId;
      }
              if (selectedTeacherFilter === 'unassigned') {
        return !cls.classTeacherId;
      }
              return true;
    });
  }, [classes, searchQuery, selectedTeacherFilter]);

  // Aggregate statistics
  const stats = useMemo(() => {
    const totalClasses = classes.length;
    const totalStudents = classes.reduce((acc, c) => acc + (c._count?.students || 0), 0);
    const classesWithTeacher = classes.filter((c) => !!c.classTeacherId).length;
              const activeAcademicYear = classes[0]?.academicYear || '2026-2027';
              return {
                totalClasses,
                totalStudents,
                classesWithTeacher,
                unassignedTeachers: totalClasses - classesWithTeacher,
              activeAcademicYear
    };
  }, [classes]);

  const openCreateModal = () => {
                setEditingClassId(null);
              setName('');
              setSection('A');
              setAcademicYear(selectedYear || stats.activeAcademicYear || '2026-2027');
              setClassTeacherId('');
              setCapacity(40);
              setShowModal(true);
  };

  const openEditModal = (cls: any) => {
                setEditingClassId(cls.id);
              setName(cls.name);
              setSection(cls.section || 'A');
              setAcademicYear(cls.academicYear || '2026-2027');
              setClassTeacherId(cls.classTeacherId || '');
              setCapacity(cls.capacity || 40);
              setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
                e.preventDefault();
              setIsSubmitting(true);
              try {
      if (editingClassId) {
                await api.put(`/api/classes/${editingClassId}`, {
                  name,
                  section,
                  academicYear,
                  classTeacherId: classTeacherId || null,
                  capacity: Number(capacity),
                });
              toast.success('Class details updated successfully!');
      } else {
                await api.post('/api/classes', {
                  name,
                  section,
                  academicYear,
                  classTeacherId: classTeacherId || null,
                  capacity: Number(capacity),
                });
              toast.success('New class registered successfully!');
      }
              setShowModal(false);
              setName('');
              setSection('');
              setEditingClassId(null);
              DataCache.invalidate('classes');
              fetchInitialData(true);
    } catch (error: any) {
                toast.error(error.message || 'Error saving class');
    } finally {
                setIsSubmitting(false);
    }
  };

              return (
              <div className="flex flex-col h-full bg-gradient-to-br from-[#F3F4FC] via-[#F7F5FF] to-[#EEF2FC] overflow-hidden">
                <PageHeader
                  title="Classes Directory"
                  icon={<School className="w-5 h-5" />}
                  action={
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fetchInitialData(true)}
                        className="p-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white transition-all cursor-pointer"
                        title="Refresh Directory"
                      >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                      </button>

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={openCreateModal}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>New Class</span>
                        </button>
                      )}
                    </div>
                  }
                />

                {/* ============================================================ */}
                {/* MAIN BODY SHELL (SIMPLE, CLEAN & STICKY TABLE)               */}
                {/* ============================================================ */}
                <div className="flex-1 min-h-0 flex flex-col px-3 sm:px-6 lg:px-7 py-3.5 space-y-3 overflow-hidden">
                  {/* ============================================================ */}
                  {/* MAIN BODY SHELL (SIMPLE, CLEAN & STICKY TABLE)               */}
                  {/* ============================================================ */}
                  <div className="flex-1 min-h-0 flex flex-col px-2 sm:px-3 pt-2.5 pb-1.5 space-y-2.5 overflow-hidden">

                    {/* ============================================================ */}
                    {/* FROSTED SEARCH & FILTER BAR                                  */}
                    {/* ============================================================ */}
                    <div className="bg-white/90 backdrop-blur-md border border-[#E2DDF5] rounded-[18px] p-2 sm:px-3.5 sm:py-2.5 shadow-[0_6px_20px_rgba(91,33,182,0.06)] flex flex-col md:flex-row md:items-center justify-between gap-2.5 shrink-0">
                      {/* Search Box */}
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          placeholder="Search by class name, section or class teacher..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full pl-10 pr-8 py-2 text-xs sm:text-sm rounded-xl bg-[#F8F7FF] border border-[#E7E4F6] text-slate-800 placeholder:text-slate-400 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-all"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Assignment Filter Tabs */}
                      <div className="flex items-center gap-1 p-1 bg-[#F3F1FC] border border-[#E5E0F8] rounded-xl text-[11px] font-extrabold self-start md:self-auto">
                        {[
                          { key: 'all', label: `All (${classes.length})` },
                          { key: 'assigned', label: `Assigned (${stats.classesWithTeacher})` },
                          { key: 'unassigned', label: `Unassigned (${stats.unassignedTeachers})` },
                        ].map((tab) => (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => setSelectedTeacherFilter(tab.key as any)}
                            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${selectedTeacherFilter === tab.key
                              ? 'bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] text-white shadow-xs'
                              : 'text-slate-600 hover:text-[#4F46E5] hover:bg-white'
                              }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* ============================================================ */}
                    {/* DESKTOP VIEW: PURPLE STICKY HEADER DIRECTORY TABLE           */}
                    {/* ============================================================ */}
                    <div className="flex-1 min-h-0 hidden md:flex flex-col">
                      <div className="flex-1 min-h-0 overflow-auto bg-white rounded-[20px] shadow-[0_12px_32px_-6px_rgba(91,33,182,0.10)] border border-[#DDD7F3]">
                        <table className="min-w-[920px] w-full text-sm text-left border-separate border-spacing-0">
                          <table className="min-w-[960px] w-full text-sm text-left border-separate border-spacing-0">
                            <thead className="sticky top-0 z-20 bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6]">
                              <tr className="bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6] !text-white font-extrabold uppercase tracking-wider text-[11px]">
                                <th className="px-4 py-3 text-center w-14 border-r border-white/20 border-b border-[#5B21B6] !text-white first:rounded-tl-[19px]">#</th>
                                <th className="px-5 py-3 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Class &amp; Stage</th>
                                <th className="px-5 py-3 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Session</th>
                                <th className="px-5 py-3 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Enrollment</th>
                                <th className="px-5 py-3 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Class Teacher</th>
                                <th className="px-4 py-3 text-center border-b border-[#5B21B6] !text-white last:rounded-tr-[19px] w-32">Actions</th>
                                <th className="px-4 py-3.5 text-center w-14 border-r border-white/20 border-b border-[#5B21B6] !text-white first:rounded-tl-[19px]">#</th>
                                <th className="px-5 py-3.5 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Class</th>
                                <th className="px-5 py-3.5 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Session</th>
                                <th className="px-5 py-3.5 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Enrollment</th>
                                <th className="px-5 py-3.5 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Class Teacher</th>
                                <th className="px-5 py-3.5 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Mobile No</th>
                                <th className="px-4 py-3.5 text-center border-b border-[#5B21B6] !text-white last:rounded-tr-[19px] w-28">Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {loading ? (
                                <tr>
                                  <td colSpan={6} className="py-16 text-center">
                                    <td colSpan={7} className="py-16 text-center">
                                      <LoadingSpinner size="lg" />
                                      <p className="text-xs text-slate-400 font-bold mt-2">Loading classes directory...</p>
                                    </td>
                                </tr>
                              ) : filteredClasses.length === 0 ? (
                                <tr>
                                  <td colSpan={6} className="py-16 text-center text-slate-400 font-bold text-xs">
                                    <td colSpan={7} className="py-16 text-center text-slate-400 font-bold text-xs">
                                      {searchQuery ? 'No classes matched your search criteria.' : 'No classes configured yet.'}
                                    </td>
                                </tr>
                              ) : (
                                filteredClasses.map((cls, idx) => {
                                  const theme = getClassTheme(cls.name);
                                  const studentCount = cls._count?.students || 0;
                                  const capacityLimit = cls.capacity || 40;
                                  const fillPct = Math.min(100, Math.round((studentCount / capacityLimit) * 100));
                                  const hasTeacher = !!cls.classTeacherId;
                                  const teacherRecord = hasTeacher ? teachersById[cls.classTeacherId] : null;
                                  const teacherName = cls.classTeacher?.user?.name || teacherRecord?.user?.name || 'Teacher';
                                  const teacherPhone = cls.classTeacher?.user?.phone || teacherRecord?.user?.phone || '';
                                  const teacherPhoto = cls.classTeacher?.user?.photoUrl || teacherRecord?.user?.photoUrl;
                                  const rowBorderBottom = idx === filteredClasses.length - 1 ? '' : 'border-b border-[#EAE7F6]';

                                  return (
                                    <tr
                                      key={cls.id}
                                      className="even:bg-[#FAF9FF] hover:bg-[#F3EFFE]/60 transition-colors bg-white group"
                                    >
                                      <td className={`px-4 py-2.5 text-center text-xs font-bold text-[#1E1B4B] border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                                        <td className={`px-4 py-3.5 text-center text-xs font-bold text-[#1E1B4B] border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                                          {idx + 1}
                                        </td>

                                        <td className={`px-5 py-2.5 border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                                          <Link to={`/classes/${cls.id}`} className="flex items-center gap-3 group/link">
                                            <div className={`w-10 h-10 rounded-xl ${theme.iconBg} flex items-center justify-center font-black text-xs shrink-0 transition-transform group-hover/link:scale-105 shadow-sm`}>
                                              <td className={`px-5 py-3.5 border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                                                <Link to={`/classes/${cls.id}`} className="inline-flex items-center gap-3 group/link">
                                                  <div className={`w-11 h-11 rounded-xl ${theme.iconBg} flex items-center justify-center font-black text-xs shrink-0 transition-transform group-hover/link:scale-105 shadow-sm`}>
                                                    {getClassMonogram(cls.name)}
                                                  </div>
                                                  <div>
                                                    <div className="flex items-center gap-2">
                                                      <h4 className="font-black text-sm text-[#1E1B4B] group-hover/link:text-[#6D28D9] transition-colors">
                                                        {cls.name}-{cls.section}
                                                      </h4>
                                                      <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${theme.badge}`}>
                                                        {theme.stage}
                                                      </span>
                                                    </div>
                                                    <span className="text-[11px] font-bold text-[#5B21B6] group-hover/link:underline inline-flex items-center gap-0.5 mt-0.5">
                                                      <span>Open Class Portal</span>
                                                      <ArrowRight className="w-3 h-3" />
                                                    </span>
                                                  </div>
                                                  <span className="font-black text-sm sm:text-[15px] text-[#1E1B4B] group-hover/link:text-[#6D28D9] group-hover/link:underline transition-colors">
                                                    {cls.name}-{cls.section}
                                                  </span>
                                                </Link>
                                              </td>

                                              <td className={`px-5 py-2.5 border-r border-[#EAE7F6] whitespace-nowrap ${rowBorderBottom}`}>
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold text-[#5B21B6] bg-[#EFEAFE] border border-[#DDD6FE]/80">
                                                  <Calendar className="w-3 h-3 text-[#6D28D9]" />
                                                  <td className={`px-5 py-3.5 border-r border-[#EAE7F6] whitespace-nowrap ${rowBorderBottom}`}>
                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold text-[#5B21B6] bg-[#EFEAFE] border border-[#DDD6FE]/80">
                                                      <Calendar className="w-3.5 h-3.5 text-[#6D28D9]" />
                                                      <span>{cls.academicYear}</span>
                                                    </span>
                                                  </td>

                                                  <td className={`px-5 py-2.5 border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                                                    <td className={`px-5 py-3.5 border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                                                      <div className="flex flex-col gap-1.5 max-w-[165px]">
                                                        <div className="flex items-center justify-between text-[11.5px] font-extrabold text-slate-700">
                                                          <span className="flex items-center gap-1">
                                                            <div className="flex items-center justify-between text-xs font-extrabold text-slate-700">
                                                              <span className="flex items-center gap-1.5">
                                                                <Users className="w-3.5 h-3.5 text-indigo-500" />
                                                                <span>{studentCount} / {capacityLimit}</span>
                                                              </span>
                                                              <span className={`text-[10px] font-black ${theme.text}`}>{fillPct}%</span>
                                                              <span className={`text-[10.5px] font-black ${theme.text}`}>{fillPct}%</span>
                                                            </div>
                                                            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                                              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                                                <div className={`h-full rounded-full ${theme.progressFill}`} style={{ width: `${fillPct}%` }} />
                                                              </div>
                                                            </div>
                                                          </td>

                                                          <td className={`px-5 py-2.5 border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                                                            <td className={`px-5 py-3.5 border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                                                              {hasTeacher ? (
                                                                <ClassTeacherBadge
                                                                  name={cls.classTeacher?.user?.name || teacherRecord?.user?.name || 'Teacher'}
                                                                  phone={cls.classTeacher?.user?.phone || teacherRecord?.user?.phone}
                                                                  name={teacherName}
                                                                  phone={teacherPhone}
                                                                  photoUrl={teacherPhoto}
                                                                />
                                                              ) : (
                                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                                                                  <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                                                                  <span>Needs Teacher</span>
                                                                </span>
                                                              )}
                                                            </td>

                                                            <td className={`px-4 py-2.5 text-center whitespace-nowrap ${rowBorderBottom}`}>
                                                              <td className={`px-5 py-3.5 border-r border-[#EAE7F6] whitespace-nowrap ${rowBorderBottom}`}>
                                                                {teacherPhone ? (
                                                                  <div className="inline-flex items-center gap-2">
                                                                    <a
                                                                      href={getWhatsAppUrl(teacherPhone)}
                                                                      target="_blank"
                                                                      rel="noreferrer"
                                                                      className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white hover:bg-[#DCFCE7] border border-[#25D366]/35 shadow-2xs hover:scale-110 transition-all cursor-pointer shrink-0"
                                                                      title={`Message ${teacherName} on WhatsApp`}
                                                                      aria-label={`Message ${teacherName} on WhatsApp`}
                                                                    >
                                                                      <WhatsAppIcon className="w-[19px] h-[19px]" />
                                                                    </a>
                                                                    <a
                                                                      href={`tel:${teacherPhone}`}
                                                                      className="text-xs font-mono font-bold text-[#5B21B6] hover:text-[#4C1D95] transition-colors"
                                                                      title={`Call ${teacherPhone}`}
                                                                    >
                                                                      {teacherPhone}
                                                                    </a>
                                                                  </div>
                                                                ) : (
                                                                  <span className="text-xs text-slate-400 font-medium">—</span>
                                                                )}
                                                              </td>

                                                              <td className={`px-4 py-3.5 text-center whitespace-nowrap ${rowBorderBottom}`}>
                                                                <div className="inline-flex items-center gap-1.5">
                                                                  <Link
                                                                    to={`/classes/${cls.id}`}
                                                                    className="px-2.5 py-1.5 rounded-lg bg-[#EFEAFE] hover:bg-[#5B21B6] text-[#5B21B6] hover:text-white text-[11px] font-extrabold transition-colors inline-flex items-center gap-1"
                                                                    className="px-3 py-1.5 rounded-lg bg-[#EFEAFE] hover:bg-[#5B21B6] text-[#5B21B6] hover:text-white text-xs font-extrabold transition-colors inline-flex items-center gap-1"
                                                                    title="Open Class Roster"
                                                                  >
                                                                    <span>View</span>
                                                                  </Link>
                                                                  {isAdmin && (
                                                                    <button
                                                                      type="button"
                                                                      onClick={() => openEditModal(cls)}
                                                                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-600 hover:text-indigo-700 transition-colors cursor-pointer"
                                                                      className="p-2 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-600 hover:text-indigo-700 transition-colors cursor-pointer"
                                                                      title="Edit Class"
                                                                    >
                                                                      <Edit3 className="w-3.5 h-3.5" />
                                                                    </button>
                                                                  )}
                                                                </div>
                                                              </td>
                                                            </tr>
                                                            );
                    })
                  )}
                                                          </tbody>
                                                        </table>
                                                      </div>
                                                    </div>

                                                    {/* ============================================================ */}
                                                    {/* MOBILE LIST CARDS (SMALL SCREENS ONLY)                       */}
                                                    {/* ============================================================ */}
                                                    <div className="flex-1 min-h-0 overflow-y-auto pb-4 md:hidden space-y-2.5">
                                                      {loading ? (
                                                        <div className="py-12 text-center">
                                                          <LoadingSpinner size="lg" />
                                                          <p className="text-xs text-slate-400 font-bold mt-2">Loading classes...</p>
                                                        </div>
                                                      ) : filteredClasses.length === 0 ? (
                                                        <div className="py-12 text-center text-slate-400 font-bold bg-white rounded-2xl border border-[#DDD7F3]">
                                                          No classes found matching your criteria.
                                                        </div>
                                                      ) : (
                                                        filteredClasses.map((cls) => {
                                                          const theme = getClassTheme(cls.name);
                                                          const studentCount = cls._count?.students || 0;
                                                          const capacityLimit = cls.capacity || 40;
                                                          const hasTeacher = !!cls.classTeacherId;
                                                          const teacherRecord = hasTeacher ? teachersById[cls.classTeacherId] : null;
                                                          const teacherPhoto = cls.classTeacher?.user?.photoUrl || teacherRecord?.user?.photoUrl;

                                                          return (
                                                            <div
                                                              key={cls.id}
                                                              className="bg-white rounded-[18px] p-3.5 border border-[#DDD7F3] shadow-xs space-y-2.5"
                                                            >
                                                              <div className="flex items-center justify-between gap-2">
                                                                <Link to={`/classes/${cls.id}`} className="flex items-center gap-2.5 min-w-0">
                                                                  <div className={`w-10 h-10 rounded-xl ${theme.iconBg} flex items-center justify-center font-black text-xs shrink-0`}>
                                                                    {getClassMonogram(cls.name)}
                                                                  </div>
                                                                  <div className="min-w-0">
                                                                    <h4 className="font-black text-sm text-[#1E1B4B] truncate">
                                                                      {cls.name}-{cls.section}
                                                                    </h4>
                                                                    <div className="flex items-center gap-1.5 mt-0.5">
                                                                      <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${theme.badge}`}>
                                                                        {theme.stage}
                                                                      </span>
                                                                      <span className="text-[10.5px] font-bold text-slate-500">
                                                                        {studentCount}/{capacityLimit} Students
                                                                      </span>
                                                                    </div>
                                                                    <span className="text-[10.5px] font-bold text-slate-500">
                                                                      {studentCount}/{capacityLimit} Students
                                                                    </span>
                                                                  </div>
                                                                </Link>

                                                                <div className="flex items-center gap-1.5 shrink-0">
                                                                  <Link
                                                                    to={`/classes/${cls.id}`}
                                                                    className="px-2.5 py-1.5 rounded-lg bg-[#EFEAFE] text-[#5B21B6] text-[11px] font-extrabold"
                                                                  >
                                                                    View
                                                                  </Link>
                                                                  {isAdmin && (
                                                                    <button
                                                                      type="button"
                                                                      onClick={() => openEditModal(cls)}
                                                                      className="p-1.5 rounded-lg bg-slate-100 text-slate-600 cursor-pointer"
                                                                      title="Edit Class"
                                                                    >
                                                                      <Edit3 className="w-3.5 h-3.5" />
                                                                    </button>
                                                                  )}
                                                                </div>
                                                              </div>

                                                              <div className="pt-2 border-t border-indigo-50">
                                                                {hasTeacher ? (
                                                                  <ClassTeacherBadge
                                                                    name={cls.classTeacher?.user?.name || teacherRecord?.user?.name || 'Teacher'}
                                                                    phone={cls.classTeacher?.user?.phone || teacherRecord?.user?.phone}
                                                                    photoUrl={teacherPhoto}
                                                                    showPhone
                                                                  />
                                                                ) : (
                                                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                                                                    <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                                                                    <span>Needs Teacher</span>
                                                                  </span>
                                                                )}
                                                              </div>
                                                            </div>
                                                          );
                                                        })
                                                      )}
                                                    </div>
                                                  </div>

                                                  {/* ============================================================ */}
                                                  {/* ADD / EDIT CLASS MODAL                                       */}
                                                  {/* ============================================================ */}
                                                  {showModal && (
                                                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs animate-fade-in">
                                                      <div className="relative w-full max-w-md bg-white rounded-[26px] shadow-2xl border border-indigo-100 overflow-hidden">
                                                        <div className="bg-gradient-to-r from-[#1E1B4B] via-[#312E81] to-[#4338CA] px-6 py-4 flex items-center justify-between text-white">
                                                          <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center font-black">
                                                              <School className="w-5 h-5" />
                                                            </div>
                                                            <div>
                                                              <h3 className="text-base font-black">
                                                                {editingClassId ? 'Edit Class Details' : 'Register New Class'}
                                                              </h3>
                                                              <p className="text-[11px] text-indigo-200 font-medium">Configure grade, section &amp; class teacher</p>
                                                            </div>
                                                          </div>
                                                          <button
                                                            type="button"
                                                            onClick={() => setShowModal(false)}
                                                            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                                                          >
                                                            <X className="w-4 h-4" />
                                                          </button>
                                                        </div>

                                                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                                                          <div className="grid grid-cols-2 gap-3">
                                                            <div>
                                                              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                                                                Class / Grade Name *
                                                              </label>
                                                              <input
                                                                type="text"
                                                                required
                                                                placeholder="e.g. 5th, PP1"
                                                                value={name}
                                                                onChange={(e) => setName(e.target.value)}
                                                                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-[#F8FAFF] border border-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 font-bold text-slate-800"
                                                              />
                                                            </div>

                                                            <div>
                                                              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                                                                Section *
                                                              </label>
                                                              <input
                                                                type="text"
                                                                required
                                                                placeholder="e.g. A, B"
                                                                value={section}
                                                                onChange={(e) => setSection(e.target.value)}
                                                                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-[#F8FAFF] border border-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 font-bold uppercase text-slate-800"
                                                              />
                                                            </div>
                                                          </div>

                                                          <div className="grid grid-cols-2 gap-3">
                                                            <div>
                                                              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                                                                Academic Year *
                                                              </label>
                                                              <input
                                                                type="text"
                                                                required
                                                                value={academicYear}
                                                                onChange={(e) => setAcademicYear(e.target.value)}
                                                                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-[#F8FAFF] border border-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 font-bold text-slate-800"
                                                              />
                                                            </div>

                                                            <div>
                                                              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                                                                Max Capacity
                                                              </label>
                                                              <input
                                                                type="number"
                                                                min={1}
                                                                max={100}
                                                                value={capacity}
                                                                onChange={(e) => setCapacity(Number(e.target.value))}
                                                                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-[#F8FAFF] border border-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 font-bold text-slate-800"
                                                              />
                                                            </div>
                                                          </div>

                                                          <div>
                                                            <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                                                              Assigned Class Teacher
                                                            </label>
                                                            <select
                                                              value={classTeacherId}
                                                              onChange={(e) => setClassTeacherId(e.target.value)}
                                                              className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-[#F8FAFF] border border-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 font-bold text-slate-800"
                                                            >
                                                              <option value="">-- No Class Teacher Assigned --</option>
                                                              {teachers.map((t) => (
                                                                <option key={t.id} value={t.id}>
                                                                  {t.user?.name || 'Teacher'} ({t.employeeId || 'ID'})
                                                                </option>
                                                              ))}
                                                            </select>
                                                          </div>

                                                          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                                                            <button
                                                              type="button"
                                                              onClick={() => setShowModal(false)}
                                                              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition-all cursor-pointer"
                                                            >
                                                              Cancel
                                                            </button>
                                                            <button
                                                              type="submit"
                                                              disabled={isSubmitting}
                                                              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white text-xs font-extrabold shadow-md hover:opacity-95 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                                                            >
                                                              {isSubmitting ? 'Saving...' : editingClassId ? 'Save Changes' : 'Create Class'}
                                                            </button>
                                                          </div>
                                                        </form>
                                                      </div>
                                                    </div>
                                                  )}
                                                </div>
                                                );
};

                                                export default ClassManagementPage;
