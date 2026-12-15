import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { PageHeader } from '../../components/UI/PageHeader';
import { getPhotoUrl } from '../../utils/photo';
import {
  ArrowLeft, BookOpen, Users, Calendar, Search, Eye,
  School, UserCheck, RefreshCw, Sparkles, X, CheckCircle2, AlertCircle
} from 'lucide-react';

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

const PersonPhotoAvatar: React.FC<{
  name?: string;
  photoUrl?: string | null;
  gradient?: string;
  sizeClass?: string;
}> = ({
  name = 'User',
  photoUrl,
  gradient = 'from-[#6366F1] to-[#7C3AED]',
  sizeClass = 'w-10 h-10 rounded-xl',
}) => {
  const [imgErr, setImgErr] = useState(false);
  const resolved = useMemo(() => getPhotoUrl(photoUrl), [photoUrl]);
  const initials = useMemo(
    () =>
      (name || 'U')
        .trim()
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase(),
    [name]
  );

  return (
    <div className={`${sizeClass} overflow-hidden bg-gradient-to-br ${gradient} text-white font-black text-xs flex items-center justify-center shrink-0 border border-indigo-100 shadow-2xs`}>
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

export const ClassDetailPage: React.FC = () => {
  const { id } = useParams();
  const [cls, setCls] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'students' | 'subjects'>('students');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchClassDetails = async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      const [classRes, studentsRes, subjectsRes]: any = await Promise.all([
        api.get(`/api/classes/${id}`),
        api.get(`/api/classes/${id}/students`, { params: { includePhoto: 'true' } }),
        api.get(`/api/classes/${id}/subjects`),
      ]);
      setCls(classRes.data);
      setStudents(studentsRes.data || []);
      setSubjects(subjectsRes.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchClassDetails();
  }, [id]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter((std) => {
      const name = (std.user?.name || '').toLowerCase();
      const roll = (std.rollNo || '').toLowerCase();
      const phone = (std.fatherPhone || std.motherPhone || std.user?.phone || '').toLowerCase();
      const father = (std.fatherName || '').toLowerCase();
      return name.includes(q) || roll.includes(q) || phone.includes(q) || father.includes(q);
    });
  }, [students, searchQuery]);

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter((sub) => {
      const name = (sub.name || '').toLowerCase();
      const code = (sub.code || '').toLowerCase();
      const teacherName = (sub.classSubjectTeachers?.[0]?.teacher?.user?.name || '').toLowerCase();
      return name.includes(q) || code.includes(q) || teacherName.includes(q);
    });
  }, [subjects, searchQuery]);

  if (loading) {
    return (
      <div className="flex flex-col h-full bg-gradient-to-br from-[#F3F4FC] via-[#F7F5FF] to-[#EEF2FC]">
        <PageHeader title="Class Details" icon={<School className="w-5 h-5" />} />
        <div className="flex-1 flex flex-col items-center justify-center">
          <LoadingSpinner size="lg" />
          <p className="text-xs font-bold text-slate-400 mt-3">Loading class roster &amp; subjects...</p>
        </div>
      </div>
    );
  }

  if (!cls) {
    return (
      <div className="flex flex-col h-full bg-gradient-to-br from-[#F3F4FC] via-[#F7F5FF] to-[#EEF2FC]">
        <PageHeader title="Class Details" icon={<School className="w-5 h-5" />} />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="bg-white rounded-[24px] p-8 border border-[#DDD7F3] shadow-sm max-w-md space-y-3">
            <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
            <h3 className="text-lg font-black text-[#1E1B4B]">Class Not Found</h3>
            <p className="text-xs text-slate-500 font-medium">This class record may have been removed or moved.</p>
            <Link
              to="/classes"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white text-xs font-extrabold shadow-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Classes</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const capacityLimit = cls.capacity || 40;
  const fillPct = Math.min(100, Math.round((students.length / capacityLimit) * 100));
  const classTeacherName = cls.classTeacher?.user?.name;
  const classTeacherPhone = cls.classTeacher?.user?.phone;
  const classTeacherPhoto = cls.classTeacher?.user?.photoUrl;

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-[#F3F4FC] via-[#F7F5FF] to-[#EEF2FC] overflow-hidden">
      <PageHeader
        title={`Class ${cls.name}-${cls.section}`}
        icon={<School className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <Link
              to="/classes"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Classes</span>
            </Link>

            <button
              type="button"
              onClick={() => fetchClassDetails(true)}
              disabled={refreshing}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white transition-all cursor-pointer"
              title="Refresh Class Details"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        }
      />

      <div className="flex-1 min-h-0 flex flex-col px-3 sm:px-6 lg:px-7 py-3.5 space-y-3.5 overflow-hidden">
        {/* ── 1. 4 Pastel Interactive KPI & Class Summary Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
          {/* Card 1: Enrolled Students (Click to open Students Tab) */}
          <button
            type="button"
            onClick={() => setActiveTab('students')}
            className={`text-left relative overflow-hidden rounded-[20px] px-4 py-3 transition-all duration-300 flex items-center justify-between gap-2 group cursor-pointer bg-gradient-to-br from-[#EEF2FF] via-[#E0E7FF] to-[#DBEAFE] border ${
              activeTab === 'students'
                ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/25 shadow-[0_10px_24px_-6px_rgba(79,70,229,0.22)] -translate-y-0.5'
                : 'border-[#C7D2FE] shadow-xs hover:-translate-y-0.5'
            }`}
          >
            <div className="absolute inset-x-0 top-0 h-[45%] bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />
            <div className="relative z-10 min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-900/70">Class Students</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <h3 className="text-xl sm:text-2xl font-black text-[#312E81] tracking-tight tabular-nums">
                  {students.length}
                </h3>
                {activeTab === 'students' && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#4F46E5] text-white text-[9px] font-black">
                    Viewing
                  </span>
                )}
              </div>
              <p className="text-[10.5px] font-bold text-indigo-700/80 mt-0.5 truncate">
                Tap to view student roster
              </p>
            </div>
            <div className="relative z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-[#6366F1] to-[#4338CA] text-white flex items-center justify-center shadow-md shrink-0 group-hover:scale-105 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </button>

          {/* Card 2: Subjects (Click to open Subjects Tab) */}
          <button
            type="button"
            onClick={() => setActiveTab('subjects')}
            className={`text-left relative overflow-hidden rounded-[20px] px-4 py-3 transition-all duration-300 flex items-center justify-between gap-2 group cursor-pointer bg-gradient-to-br from-[#FAF5FF] via-[#F3E8FF] to-[#FCE7F3] border ${
              activeTab === 'subjects'
                ? 'border-[#7C3AED] ring-2 ring-[#7C3AED]/25 shadow-[0_10px_24px_-6px_rgba(124,58,237,0.22)] -translate-y-0.5'
                : 'border-[#E9D5FF] shadow-xs hover:-translate-y-0.5'
            }`}
          >
            <div className="absolute inset-x-0 top-0 h-[45%] bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />
            <div className="relative z-10 min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-purple-900/70">Subjects</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <h3 className="text-xl sm:text-2xl font-black text-[#581C87] tracking-tight tabular-nums">
                  {subjects.length}
                </h3>
                {activeTab === 'subjects' && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#7C3AED] text-white text-[9px] font-black">
                    Viewing
                  </span>
                )}
              </div>
              <p className="text-[10.5px] font-bold text-purple-700/80 mt-0.5 truncate">
                Tap to view curriculum
              </p>
            </div>
            <div className="relative z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#EC4899] text-white flex items-center justify-center shadow-md shrink-0 group-hover:scale-105 transition-transform">
              <BookOpen className="w-5 h-5" />
            </div>
          </button>

          {/* Card 3: Seat Capacity & Academic Session */}
          <div className="relative overflow-hidden rounded-[20px] px-4 py-3 flex items-center justify-between gap-2 bg-gradient-to-br from-[#ECFDF5] via-[#D1FAE5] to-[#CCFBF1] border border-[#A7F3D0] shadow-xs">
            <div className="absolute inset-x-0 top-0 h-[45%] bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />
            <div className="relative z-10 min-w-0 flex-1">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-900/70">
                Session {cls.academicYear}
              </p>
              <h3 className="text-lg sm:text-xl font-black text-[#065F46] tracking-tight mt-0.5 tabular-nums">
                {students.length} / {capacityLimit} Seats
              </h3>
              <div className="w-full max-w-[140px] bg-white/80 rounded-full h-1.5 mt-1.5 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#0D9488]"
                  style={{ width: `${fillPct}%` }}
                />
              </div>
            </div>
            <div className="relative z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#0D9488] text-white flex items-center justify-center shadow-md shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
          </div>

          {/* Card 4: Class Teacher Profile Card */}
          <div className="relative overflow-hidden rounded-[20px] px-4 py-3 flex items-center justify-between gap-2.5 bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FFEDD5] border border-[#FDE68A] shadow-xs">
            <div className="absolute inset-x-0 top-0 h-[45%] bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />
            <div className="relative z-10 flex items-center gap-2.5 min-w-0 flex-1">
              {classTeacherName ? (
                <PersonPhotoAvatar
                  name={classTeacherName}
                  photoUrl={classTeacherPhoto}
                  gradient="from-[#F59E0B] to-[#EA580C]"
                  sizeClass="w-10 h-10 rounded-xl ring-2 ring-white"
                />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-amber-200/80 text-amber-800 flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-900/70">Class Teacher</p>
                <p className="text-xs sm:text-[13px] font-black text-[#78350F] truncate uppercase mt-0.5">
                  {classTeacherName || 'Not Assigned'}
                </p>
                {classTeacherPhone ? (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <a
                      href={getWhatsAppUrl(classTeacherPhone)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center w-4 h-4 rounded-full hover:scale-110 transition-transform shrink-0"
                      title={`WhatsApp ${classTeacherName}`}
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                    </a>
                    <a
                      href={`tel:${classTeacherPhone}`}
                      className="text-[11px] font-mono font-extrabold text-[#92400E] hover:underline truncate"
                    >
                      {classTeacherPhone}
                    </a>
                  </div>
                ) : (
                  <p className="text-[10px] font-bold text-amber-700/80 truncate mt-0.5">
                    {classTeacherName ? 'Active Class In-Charge' : 'Assign via Classes'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── 2. Frosted Control Toolbar (Tabs + Search) ── */}
        <div className="bg-white/90 backdrop-blur-md border border-[#E2DDF5] rounded-[18px] p-2 sm:px-3.5 sm:py-2.5 shadow-[0_6px_20px_rgba(91,33,182,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-1.5 p-1 bg-[#F3F1FC] border border-[#E5E0F8] rounded-xl text-xs font-extrabold">
            <button
              type="button"
              onClick={() => {
                setActiveTab('students');
                setSearchQuery('');
              }}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'students'
                  ? 'bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#4F46E5] hover:bg-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Students ({students.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('subjects');
                setSearchQuery('');
              }}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'subjects'
                  ? 'bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#4F46E5] hover:bg-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Subjects ({subjects.length})</span>
            </button>
          </div>

          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === 'students'
                  ? 'Search student name, roll no or phone...'
                  : 'Search subject name, code or teacher...'
              }
              className="w-full pl-8.5 pr-8 py-1.5 text-xs sm:text-sm rounded-xl bg-[#F8F7FF] border border-[#E7E4F6] text-slate-800 placeholder:text-slate-400 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* ── 3. STUDENTS VIEW (Purple Sticky Header Table + Mobile Cards) ── */}
        {activeTab === 'students' && (
          <>
            <div className="flex-1 min-h-0 hidden md:flex flex-col">
              <div className="flex-1 min-h-0 overflow-auto bg-white rounded-[20px] shadow-[0_12px_32px_-6px_rgba(91,33,182,0.10)] border border-[#DDD7F3]">
                <table className="min-w-[820px] w-full text-sm text-left border-separate border-spacing-0">
                  <thead className="sticky top-0 z-20 bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6]">
                    <tr className="bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6] !text-white font-extrabold uppercase tracking-wider text-[11px]">
                      <th className="px-4 py-3 text-center w-14 border-r border-white/20 border-b border-[#5B21B6] !text-white first:rounded-tl-[19px]">#</th>
                      <th className="px-5 py-3 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Student</th>
                      <th className="px-5 py-3 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Roll No</th>
                      <th className="px-5 py-3 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Parent / Mobile</th>
                      <th className="px-4 py-3 text-center border-r border-white/20 border-b border-[#5B21B6] !text-white">Gender</th>
                      <th className="px-4 py-3 text-center border-b border-[#5B21B6] !text-white last:rounded-tr-[19px] w-32">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-16 text-center text-slate-400 font-bold text-xs">
                          {searchQuery ? 'No students matched your search.' : 'No students enrolled in this class yet.'}
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((std, idx) => {
                        const rowBorderBottom = idx === filteredStudents.length - 1 ? '' : 'border-b border-[#EAE7F6]';
                        const name = std.user?.name || 'Student';
                        const phone = std.fatherPhone || std.motherPhone || std.user?.phone || '';
                        const isFemale = String(std.gender || '').toUpperCase().startsWith('F');

                        return (
                          <tr
                            key={std.id}
                            className="even:bg-[#FAF9FF] hover:bg-[#F3EFFE]/60 transition-colors bg-white"
                          >
                            <td className={`px-4 py-2.5 text-center text-xs font-bold text-[#1E1B4B] border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                              {idx + 1}
                            </td>

                            <td className={`px-5 py-2.5 border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                              <div className="flex items-center gap-3">
                                <PersonPhotoAvatar
                                  name={name}
                                  photoUrl={std.user?.photoUrl}
                                  gradient={isFemale ? 'from-[#EC4899] to-[#DB2777]' : 'from-[#4F46E5] to-[#7C3AED]'}
                                  sizeClass="w-10 h-11 rounded-xl"
                                />
                                <div className="min-w-0">
                                  <Link
                                    to={`/students/${std.id}`}
                                    className="font-extrabold text-xs text-[#1E1B4B] hover:text-[#6D28D9] uppercase tracking-tight transition-colors block truncate"
                                  >
                                    {name}
                                  </Link>
                                  {std.fatherName && (
                                    <p className="text-[10.5px] font-semibold text-slate-400 truncate mt-0.5">
                                      C/O {std.fatherName}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className={`px-5 py-2.5 border-r border-[#EAE7F6] whitespace-nowrap ${rowBorderBottom}`}>
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-extrabold text-[#5B21B6] bg-[#EFEAFE] border border-[#DDD6FE]/80 font-mono">
                                {std.rollNo || '—'}
                              </span>
                            </td>

                            <td className={`px-5 py-2.5 border-r border-[#EAE7F6] whitespace-nowrap ${rowBorderBottom}`}>
                              {phone ? (
                                <div className="inline-flex items-center gap-2">
                                  <a
                                    href={getWhatsAppUrl(phone)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white hover:bg-[#DCFCE7] border border-[#25D366]/35 shadow-2xs hover:scale-110 transition-all shrink-0"
                                    title={`Message ${name} on WhatsApp`}
                                  >
                                    <WhatsAppIcon className="w-4 h-4" />
                                  </a>
                                  <a
                                    href={`tel:${phone}`}
                                    className="text-xs font-mono font-bold text-[#5B21B6] hover:underline"
                                    title={`Call ${phone}`}
                                  >
                                    {phone}
                                  </a>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>

                            <td className={`px-4 py-2.5 text-center border-r border-[#EAE7F6] whitespace-nowrap ${rowBorderBottom}`}>
                              {std.gender ? (
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold border ${
                                    isFemale
                                      ? 'bg-pink-50 text-pink-700 border-pink-200'
                                      : 'bg-blue-50 text-blue-700 border-blue-200'
                                  }`}
                                >
                                  {std.gender}
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>

                            <td className={`px-4 py-2.5 text-center whitespace-nowrap ${rowBorderBottom}`}>
                              <Link
                                to={`/students/${std.id}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFEAFE] hover:bg-[#5B21B6] text-[#5B21B6] hover:text-white text-[11px] font-extrabold transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Profile</span>
                              </Link>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Students Cards */}
            <div className="flex-1 min-h-0 overflow-y-auto md:hidden space-y-2.5 pb-4">
              {filteredStudents.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center text-xs font-bold text-slate-400 border border-[#DDD7F3]">
                  {searchQuery ? 'No students matched your search.' : 'No students currently enrolled.'}
                </div>
              ) : (
                filteredStudents.map((std, idx) => {
                  const name = std.user?.name || 'Student';
                  const phone = std.fatherPhone || std.motherPhone || std.user?.phone || '';
                  const isFemale = String(std.gender || '').toUpperCase().startsWith('F');

                  return (
                    <div
                      key={std.id}
                      className="bg-white rounded-[18px] p-3.5 border border-[#DDD7F3] shadow-xs space-y-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <PersonPhotoAvatar
                          name={name}
                          photoUrl={std.user?.photoUrl}
                          gradient={isFemale ? 'from-[#EC4899] to-[#DB2777]' : 'from-[#4F46E5] to-[#7C3AED]'}
                          sizeClass="w-11 h-11 rounded-xl"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              to={`/students/${std.id}`}
                              className="text-xs font-black text-[#1E1B4B] uppercase truncate"
                            >
                              {name}
                            </Link>
                            <span className="text-[10px] font-black text-slate-300">#{idx + 1}</span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full bg-[#EFEAFE] text-[#5B21B6] text-[10px] font-extrabold font-mono">
                              {std.rollNo}
                            </span>
                            {std.fatherName && (
                              <span className="text-[10.5px] font-semibold text-slate-400 truncate">
                                C/O {std.fatherName}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-indigo-50 flex items-center justify-between gap-2">
                        {phone ? (
                          <div className="inline-flex items-center gap-1.5 bg-[#F8F6FF] border border-[#E6E1F8] pl-1.5 pr-2.5 py-1 rounded-xl">
                            <a
                              href={getWhatsAppUrl(phone)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white border border-[#25D366]/35"
                            >
                              <WhatsAppIcon className="w-4 h-4" />
                            </a>
                            <a href={`tel:${phone}`} className="text-xs font-mono font-bold text-[#5B21B6]">
                              {phone}
                            </a>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">No Phone</span>
                        )}

                        <Link
                          to={`/students/${std.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white text-xs font-extrabold shadow-2xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Profile</span>
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* ── 4. SUBJECTS VIEW (Purple Sticky Header Table + Mobile Cards) ── */}
        {activeTab === 'subjects' && (
          <>
            <div className="flex-1 min-h-0 hidden md:flex flex-col">
              <div className="flex-1 min-h-0 overflow-auto bg-white rounded-[20px] shadow-[0_12px_32px_-6px_rgba(91,33,182,0.10)] border border-[#DDD7F3]">
                <table className="min-w-[760px] w-full text-sm text-left border-separate border-spacing-0">
                  <thead className="sticky top-0 z-20 bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6]">
                    <tr className="bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6] !text-white font-extrabold uppercase tracking-wider text-[11px]">
                      <th className="px-4 py-3 text-center w-14 border-r border-white/20 border-b border-[#5B21B6] !text-white first:rounded-tl-[19px]">#</th>
                      <th className="px-5 py-3 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Subject Name</th>
                      <th className="px-5 py-3 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Subject Code</th>
                      <th className="px-5 py-3 text-left border-r border-white/20 border-b border-[#5B21B6] !text-white">Assigned Teacher</th>
                      <th className="px-4 py-3 text-center border-b border-[#5B21B6] !text-white last:rounded-tr-[19px] w-32">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubjects.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-16 text-center text-slate-400 font-bold text-xs">
                          {searchQuery ? 'No subjects matched your search.' : 'No subjects configured for this class yet.'}
                        </td>
                      </tr>
                    ) : (
                      filteredSubjects.map((sub, idx) => {
                        const rowBorderBottom = idx === filteredSubjects.length - 1 ? '' : 'border-b border-[#EAE7F6]';
                        const teacher = sub.classSubjectTeachers?.[0]?.teacher;
                        return (
                          <tr
                            key={sub.id}
                            className="even:bg-[#FAF9FF] hover:bg-[#F3EFFE]/60 transition-colors bg-white"
                          >
                            <td className={`px-4 py-3 text-center text-xs font-bold text-[#1E1B4B] border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                              {idx + 1}
                            </td>
                            <td className={`px-5 py-3 border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white flex items-center justify-center shadow-2xs shrink-0">
                                  <BookOpen className="w-4 h-4" />
                                </div>
                                <span className="font-extrabold text-xs text-[#1E1B4B] uppercase">
                                  {sub.name}
                                </span>
                              </div>
                            </td>
                            <td className={`px-5 py-3 border-r border-[#EAE7F6] whitespace-nowrap ${rowBorderBottom}`}>
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-extrabold text-[#5B21B6] bg-[#EFEAFE] border border-[#DDD6FE]/80 font-mono">
                                {sub.code}
                              </span>
                            </td>
                            <td className={`px-5 py-3 border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                              {teacher ? (
                                <div className="flex items-center gap-2.5">
                                  <PersonPhotoAvatar
                                    name={teacher.user?.name}
                                    photoUrl={teacher.user?.photoUrl}
                                    gradient="from-[#10B981] to-[#0D9488]"
                                    sizeClass="w-8 h-8 rounded-xl"
                                  />
                                  <span className="font-extrabold text-xs text-[#1E1B4B] uppercase">
                                    {teacher.user?.name}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                                  No assignment
                                </span>
                              )}
                            </td>
                            <td className={`px-4 py-3 text-center whitespace-nowrap ${rowBorderBottom}`}>
                              {teacher ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-extrabold bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Assigned
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                                  <Sparkles className="w-3 h-3" />
                                  Pending
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Subjects Cards */}
            <div className="flex-1 min-h-0 overflow-y-auto md:hidden space-y-2.5 pb-4">
              {filteredSubjects.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center text-xs font-bold text-slate-400 border border-[#DDD7F3]">
                  {searchQuery ? 'No subjects matched your search.' : 'No subjects configured yet.'}
                </div>
              ) : (
                filteredSubjects.map((sub, idx) => {
                  const teacher = sub.classSubjectTeachers?.[0]?.teacher;
                  return (
                    <div
                      key={sub.id}
                      className="bg-white rounded-[18px] p-3.5 border border-[#DDD7F3] shadow-xs flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white flex items-center justify-center shrink-0">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-black text-[#1E1B4B] uppercase truncate">
                            {idx + 1}. {sub.name}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full bg-[#EFEAFE] text-[#5B21B6] text-[10px] font-extrabold font-mono">
                              {sub.code}
                            </span>
                            <span className="text-[10.5px] font-bold text-slate-500 truncate">
                              {teacher ? teacher.user?.name : 'Unassigned'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ClassDetailPage;
