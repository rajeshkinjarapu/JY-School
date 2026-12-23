import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { ArrowLeft, Save, Filter, BookOpen, User, Lock, Trash2, Unlock, Users, Shield, X, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { getCanonicalSubjectName, getSubjectSortWeight } from './ResultsTab';

const getSubjectShortLabel = (name: string): string => {
  const n = String(name || '').trim().toUpperCase();
  if (!n) return 'SUB';
  if (n.includes('TELUGU')) return 'TEL';
  if (n.includes('HINDI')) return 'HIN';
  if (n.includes('ENGLISH')) return 'ENG';
  if (n.includes('MATH')) return 'MAT';
  if (n.includes('PHYSICAL SCIENCE') || n === 'PS' || n === 'P.S' || n === 'PHYSICS') return 'PS';
  if (n.includes('BIOLOG') || n === 'BIO' || n === 'NS' || n === 'N.S' || n.includes('NATURAL')) return 'BIO';
  if (n.includes('CHEM')) return 'CHE';
  if (n.includes('SOCIAL')) return 'SOC';
  if (n.includes('SCIENCE') || n === 'SCI') return 'SCI';
  if (n.includes('COMPUTER') || n === 'CS' || n === 'IT') return 'CS';
  if (n.includes('SANSKRIT')) return 'SAN';
  if (n.includes('GK') || n.includes('GENERAL KNOW')) return 'GK';
  if (n.includes('MORAL') || n.includes('VALUE')) return 'MV';
  if (n.includes('DRAW') || n.includes('ART')) return 'ART';
  return n.length <= 5 ? n : n.slice(0, 3);
};

export const MarksEntryPage: React.FC = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const classId = searchParams.get('classId');
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  
  const [exam, setExam] = useState<any>(null);
  const [currentClass, setCurrentClass] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [marksData, setMarksData] = useState<{ [key: string]: number | string }>({});
  const [remarksData, setRemarksData] = useState<{ [key: string]: string }>({});
  const [loading, setLoading] = useState(true);
  const [isClassFrozen, setIsClassFrozen] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [teacherAccess, setTeacherAccess] = useState<{
    teacherAccessMode: 'ALL_TEACHERS' | 'CLASS_SUBJECT_TEACHERS' | 'SELECTED_TEACHERS';
    allowedTeacherIds: string[];
    classTeachers: any[];
    allTeachers: any[];
    canCurrentUserEdit: boolean;
  }>({
    teacherAccessMode: 'ALL_TEACHERS',
    allowedTeacherIds: [],
    classTeachers: [],
    allTeachers: [],
    canCurrentUserEdit: true
  });
  const [showTeacherAccessModal, setShowTeacherAccessModal] = useState(false);
  const [draftAccessMode, setDraftAccessMode] = useState<'ALL_TEACHERS' | 'CLASS_SUBJECT_TEACHERS' | 'SELECTED_TEACHERS'>('ALL_TEACHERS');
  const [draftTeacherIds, setDraftTeacherIds] = useState<string[]>([]);
  const [teacherModalScope, setTeacherModalScope] = useState<'CLASS' | 'ALL'>('CLASS');
  const [savingAccess, setSavingAccess] = useState(false);
  
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('ALL');

  const fetchData = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      if (!classId) {
        toast.error('No class selected for marks entry.');
        navigate('/exams');
        return;
      }

      // Single ultra-fast unified endpoint (< 100ms)
      const res: any = await api.get(`/api/marks/entry-data?examId=${id}&classId=${classId}`);
      const payload = res.data?.data || res.data || {};
      const examObj = payload.exam;
      const classData = payload.currentClass;
      const studentList = payload.students || [];
      const marksList = payload.marks || [];
      const realDbSubjects = payload.realSubjects || [];

      setExam(examObj);
      if (payload.teacherAccess) {
        setTeacherAccess(payload.teacherAccess);
        setDraftAccessMode(payload.teacherAccess.teacherAccessMode || 'ALL_TEACHERS');
        setDraftTeacherIds(Array.isArray(payload.teacherAccess.allowedTeacherIds) ? payload.teacherAccess.allowedTeacherIds : []);
      }

      let frozenArr: string[] = [];
      if (examObj?.frozenClasses) {
        try {
          frozenArr = typeof examObj.frozenClasses === 'string' ? JSON.parse(examObj.frozenClasses) : examObj.frozenClasses;
        } catch(e) {}
      }
      setIsClassFrozen(frozenArr.includes(classId));

      setCurrentClass(classData);
      const sortedStudents = [...studentList].sort((a: any, b: any) =>
        String(a?.user?.name || a?.name || '')
          .trim()
          .localeCompare(String(b?.user?.name || b?.name || '').trim(), undefined, { sensitivity: 'base' })
      );
      setStudents(sortedStudents);

      // Get subjects from exam JSON
      let examSubjects: any[] = [];
      if (examObj?.subjects && typeof examObj.subjects === 'object' && !Array.isArray(examObj.subjects) && examObj.subjects.classConfigs) {
        const classConfig = examObj.subjects.classConfigs.find((cfg: any) => cfg.classId === classId);
        if (classConfig && classConfig.subjects && classConfig.subjects.length > 0) {
          examSubjects = classConfig.subjects;
        } else if (examObj.subjects.globalSubjects && Array.isArray(examObj.subjects.globalSubjects)) {
          examSubjects = examObj.subjects.globalSubjects;
        }
      } else if (Array.isArray(examObj?.subjects)) {
        examSubjects = examObj.subjects;
      }

      // *** Canonicalize + deduplicate subjects before use ***
      const canonMap = new Map<string, any>();
      examSubjects.forEach((s: any) => {
        if (!s.name) return;
        const canon = getCanonicalSubjectName(s.name);
        if (!canonMap.has(canon)) canonMap.set(canon, { ...s, name: canon });
      });
      examSubjects = Array.from(canonMap.values()).sort(
        (a, b) => getSubjectSortWeight(a.name) - getSubjectSortWeight(b.name)
      );

      // Match real DB subjects or fallback if exam has no JSON subjects
      if (realDbSubjects.length > 0) {
        if (examSubjects.length === 0) {
          examSubjects = realDbSubjects.map((rs: any) => ({
            id: rs.id,
            name: getCanonicalSubjectName(rs.name),
            maxMarks: examObj?.maxMarks || 100
          }));
        } else {
          examSubjects = examSubjects.map((examSub: any) => {
            const examCanon = getCanonicalSubjectName(examSub.name);
            const realMatch = realDbSubjects.find(
              (rs: any) => getCanonicalSubjectName(rs.name) === examCanon
            );
            if (realMatch) {
              return { ...examSub, id: realMatch.id, name: examCanon };
            }
            return { ...examSub, name: examCanon };
          });
        }
      }

      setSubjects(examSubjects);

      // Map existing marks using canonical subject name matching
      const initialMarks: { [key: string]: number | string } = {};
      const initialRemarks: { [key: string]: string } = {};

      marksList.forEach((m: any) => {
        const markCanon = getCanonicalSubjectName(m.subject?.name || '');
        const fakeSub = examSubjects.find((s: any) => getCanonicalSubjectName(s.name) === markCanon);
        const fakeSubId = fakeSub ? fakeSub.id : m.subjectId;
        const key = `${m.studentId}_${fakeSubId}`;
        if (!(key in initialMarks)) {
          initialMarks[key] = m.remarks === 'AB' ? 'AB' : m.marksObtained;
          initialRemarks[key] = m.remarks || '';
        }
      });

      setMarksData(initialMarks);
      setRemarksData(initialRemarks);
    } catch (e: any) {
      console.error('Failed to load marks entry data:', e);
      const errMsg = e?.response?.data?.message || e?.message || 'Failed to load marks matrix';
      setFetchError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id, classId]);

  const handleMarkChange = (studentId: string, subjectId: string, val: string) => {
    setMarksData((prev) => {
      const next = { ...prev };
      if (val === '') {
        next[`${studentId}_${subjectId}`] = '';
      } else if (val.toUpperCase() === 'AB') {
        next[`${studentId}_${subjectId}`] = 'AB';
      } else {
        // Store the raw string value to allow typing intermediate decimals like "19."
        next[`${studentId}_${subjectId}`] = val;
      }
      return next;
    });
  };

  const handleRemarkChange = (studentId: string, subjectId: string, val: string) => {
    setRemarksData((prev) => ({
      ...prev,
      [`${studentId}_${subjectId}`]: val,
    }));
  };

  const handleSave = async (isFreeze = false) => {
    if (isClassFrozen) {
      toast.error('Marks are frozen and cannot be updated.');
      return;
    }
    if (isFreeze) {
      if (!window.confirm("Are you sure you want to freeze the marks for this class? Once frozen, progress cards will be generated and marks cannot be edited.")) return;
    }

    // Frontend validation
    for (const key of Object.keys(marksData)) {
      const val = marksData[key];
      if (val !== null && val !== undefined && val !== '') {
        const [studentId, subjectId] = key.split('_');
        const subjectInfo = subjects.find(s => s.id === subjectId);
        const maxMarks = Number(subjectInfo?.maxMarks) || 100;
        
        if (val !== 'AB' && Number(val) > maxMarks) {
           toast.error(`Marks cannot exceed ${maxMarks} for ${subjectInfo?.name || 'subject'}`);
           return;
        }
      }
    }

    const payload = {
      marks: Object.keys(marksData)
        .map(key => {
          const [studentId, subjectId] = key.split('_');
          const subjectInfo = subjects.find(s => s.id === subjectId);
          const val = marksData[key];
          
          if (val === null || val === undefined || val === '') {
            return {
              studentId,
              examId: id,
              subjectId,
              marksObtained: -1,
              maxMarks: Number(subjectInfo?.maxMarks) || 100,
              isDeleted: true
            };
          }
          
          const isAB = val === 'AB';
          
          return {
            studentId,
            examId: id,
            subjectId,
            marksObtained: isAB ? 0 : Number(val),
            maxMarks: Number(subjectInfo?.maxMarks) || 100,
            remarks: isAB ? 'AB' : (remarksData[key] || ''),
          };
        }),
    };

    if (payload.marks.length === 0 && !isFreeze) {
      toast.error('No marks entered to save');
      return;
    }

    try {
      if (payload.marks.length > 0) {
        await api.post('/api/marks/bulk', payload);
      }
      if (isFreeze) {
        await api.post(`/api/exams/${id}/freeze`, { classId, isFrozen: true });
        toast.success('Marks frozen successfully! Progress cards generated.');
        navigate(`/exams?tab=progress-card&classId=${classId}`);
      } else {
        toast.success('Marks submitted successfully!');
        navigate('/exams?tab=written-exam');
      }
    } catch (e: any) {
      // Show exact error message from backend (e.g. frozen class 403 error)
      const errMsg = e.response?.data?.message || e.response?.data?.error || e.message || 'Failed to save marks';
      if (e.response?.status === 403) {
        toast.error(`⛔ Access Denied: ${errMsg}`, { duration: 5000 });
      } else {
        toast.error(errMsg, { duration: 4000 });
      }
    }
  };

  const handleClearMarks = async () => {
    const isSingleSubject = selectedSubjectId !== 'ALL';
    const subjectName = isSingleSubject ? subjects.find(s => s.id === selectedSubjectId)?.name || 'selected subject' : 'ALL subjects';
    
    if (!window.confirm(`Are you sure you want to clear marks for ${subjectName} in this exam? The teacher will have to re-enter them.`)) return;
    
    try {
      let url = `/api/marks/exam/${id}/clear?classId=${classId}`;
      if (isSingleSubject) {
        url += `&subjectId=${selectedSubjectId}`;
      }
      await api.delete(url);
      toast.success(`Marks cleared for ${subjectName}!`);
      
      // Fast state refresh for cleared subject without full reload
      if (isSingleSubject) {
        const newMarks = { ...marksData };
        const newRemarks = { ...remarksData };
        Object.keys(newMarks).forEach(key => {
          if (key.endsWith(`_${selectedSubjectId}`)) {
            delete newMarks[key];
            delete newRemarks[key];
          }
        });
        setMarksData(newMarks);
        setRemarksData(newRemarks);
      } else {
        setMarksData({});
        setRemarksData({});
      }
      
    } catch (e: any) {
      toast.error(e.message || "Failed to clear marks");
    }
  };

  if (loading) return <LoadingSpinner size="lg" className="h-[50vh]" />;

  const filteredSubjects = selectedSubjectId === 'ALL' 
    ? subjects 
    : subjects.filter(s => s.id === selectedSubjectId);

  const isEntryLocked = isClassFrozen || (!isAdmin && teacherAccess.canCurrentUserEdit === false);

  const handleSaveTeacherAccess = async () => {
    setSavingAccess(true);
    try {
      await api.patch(`/api/exams/${id}/category`, {
        teacherAccessMode: draftAccessMode,
        allowedTeacherIds: draftAccessMode === 'SELECTED_TEACHERS' ? draftTeacherIds : []
      });
      setTeacherAccess(prev => ({
        ...prev,
        teacherAccessMode: draftAccessMode,
        allowedTeacherIds: draftAccessMode === 'SELECTED_TEACHERS' ? draftTeacherIds : []
      }));
      setShowTeacherAccessModal(false);
      toast.success('Marks entry teacher permissions updated!');
    } catch (e: any) {
      toast.error(e.response?.data?.message || e.message || 'Failed to update teacher access');
    } finally {
      setSavingAccess(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 min-h-screen font-sans overflow-x-hidden flex flex-col pb-28 md:pb-0">
      
      {/* Header Section */}
      <div className="bg-gradient-to-r from-[#0E2666] via-[#0B1F54] to-[#081742] text-white p-4 md:p-6 shadow-md border-b border-blue-950/60 flex flex-col md:flex-row md:items-center justify-between gap-4 z-10 sticky top-0 mb-6 relative overflow-hidden">
        {/* Decorative Elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>

        <div className="flex items-center gap-4 z-10">
          <Link to="/exams?tab=written-exam" className="w-10 h-10 flex items-center justify-center bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-xl transition-all cursor-pointer">
            <ArrowLeft className="w-5 h-5 text-white" />
          </Link>
          <div>
            <h2 className="text-xs sm:text-lg md:text-2xl font-black tracking-tight text-white uppercase drop-shadow-sm whitespace-nowrap truncate max-w-[240px] sm:max-w-none">{exam?.name}</h2>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <span className="bg-white/20 px-3 py-1 text-[11px] md:text-xs font-bold uppercase tracking-wider rounded-lg backdrop-blur-sm border border-white/10">
                Class: {currentClass?.name}-{currentClass?.section}
              </span>
              <span className="bg-white/20 px-3 py-1 text-[11px] md:text-xs font-bold uppercase tracking-wider rounded-lg backdrop-blur-sm border border-white/10">
                Max Marks: {exam?.maxMarks}
              </span>
            </div>
          </div>
        </div>
        
        {/* Save/Freeze buttons have been moved to the bottom bar for all devices */}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 w-full p-0 space-y-0 pb-32 bg-transparent">
      <div className="w-full border-0 bg-transparent p-2 md:p-6">
        
        {/* Toolbar */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-indigo-200/50 pb-6">
          <div className="flex items-center gap-4">
            <div className="bg-gradient-to-br from-indigo-500 to-purple-500 text-white p-3 rounded-2xl shadow-md shadow-indigo-200">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-800 text-xl tracking-tight">Marks Entry Panel</h3>
              <p className="text-sm text-slate-500 font-medium mt-0.5">Select a subject and enter marks carefully.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setDraftAccessMode(teacherAccess.teacherAccessMode);
                  setDraftTeacherIds(teacherAccess.allowedTeacherIds || []);
                  setShowTeacherAccessModal(true);
                }}
                className="px-4 py-2.5 bg-white border-2 border-indigo-100 hover:border-indigo-300 rounded-2xl text-xs font-black text-[#1E1B4B] flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Shield className="w-4 h-4 text-[#5B21B6]" />
                <span>
                  {teacherAccess.teacherAccessMode === 'ALL_TEACHERS'
                    ? 'Access: All Teachers'
                    : teacherAccess.teacherAccessMode === 'CLASS_SUBJECT_TEACHERS'
                      ? 'Access: Class Teachers'
                      : `Access: ${teacherAccess.allowedTeacherIds.length} Selected`}
                </span>
              </button>
            )}

            <div className="relative flex-1 sm:w-72">
              <Filter className="absolute left-4 top-3.5 w-5 h-5 text-indigo-400" />
              <select 
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-white border-2 border-indigo-100 rounded-2xl text-sm font-bold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 transition-all appearance-none shadow-sm cursor-pointer"
              >
                <option value="ALL">All Subjects</option>
                {subjects.map(sub => (
                  <option key={sub.id} value={sub.id}>{sub.name}</option>
                ))}
              </select>
              <div className="absolute right-4 top-4 pointer-events-none">
                <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
              </div>
            </div>
          </div>
        </div>

        {!isAdmin && teacherAccess.canCurrentUserEdit === false && (
          <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-amber-900">
            <Lock className="w-5 h-5 text-amber-600 shrink-0" />
            <div className="text-xs font-bold">
              Marks entry for this exam is currently restricted by Admin ({teacherAccess.teacherAccessMode === 'CLASS_SUBJECT_TEACHERS' ? 'Assigned Class & Subject Teachers Only' : 'Selected Teachers Only'}). View-only mode active.
            </div>
          </div>
        )}

        {/* Desktop Excel-Style Grid Table View (Hidden on mobile) */}
        <div className="hidden lg:block overflow-x-auto rounded-2xl border border-slate-300 bg-white shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-100 border-b-2 border-slate-300">
              <tr>
                <th className="w-[1%] px-3 py-3 text-center text-[11px] font-black text-slate-600 uppercase tracking-wider border-r border-slate-200 whitespace-nowrap">#</th>
                <th className="w-[1%] px-4 py-3 text-[11px] font-black text-slate-600 uppercase tracking-wider border-r border-slate-300 whitespace-nowrap">Student Name</th>
                {filteredSubjects.map((sub) => {
                  const isMulti = filteredSubjects.length > 1;
                  const label = isMulti ? getSubjectShortLabel(sub.name) : sub.name;
                  return (
                    <th
                      key={sub.id}
                      title={sub.name}
                      className={`px-2 py-2.5 text-center border-r border-slate-200 whitespace-nowrap ${isMulti ? 'min-w-[78px]' : 'min-w-[160px]'}`}
                    >
                      <div className="flex flex-col items-center justify-center">
                        <span className="text-xs font-black text-indigo-950 uppercase tracking-wide">{label}</span>
                        <span className="text-[10px] text-slate-500 font-bold mt-0.5 bg-white border border-slate-200 px-1.5 py-0.2 rounded-full">Max {sub.maxMarks || 100}</span>
                      </div>
                    </th>
                  );
                })}
                {filteredSubjects.length > 1 && (
                  <th className="w-[84px] min-w-[78px] px-2 py-2.5 text-center bg-indigo-50/90 text-[11px] font-black text-indigo-900 uppercase tracking-wider whitespace-nowrap">
                    Total
                    <div className="text-[10px] text-indigo-600 font-bold mt-0.5">
                      /{filteredSubjects.reduce((s, sub) => s + (Number(sub.maxMarks) || 100), 0)}
                    </div>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {students.map((student, index) => {
                let rowTotal = 0;
                let hasAnyMark = false;
                if (filteredSubjects.length > 1) {
                  for (const sub of filteredSubjects) {
                    const raw = marksData[`${student.id}_${sub.id}`];
                    if (raw !== undefined && raw !== null && raw !== '' && raw !== 'AB') {
                      const n = Number(raw);
                      if (!isNaN(n)) {
                        rowTotal += n;
                        hasAnyMark = true;
                      }
                    }
                  }
                }
                return (
                  <tr key={student.id} className="even:bg-slate-50/50 hover:bg-indigo-50/40 transition-colors">
                    <td className="w-[1%] px-3 py-2 text-center border-r border-slate-200 whitespace-nowrap">
                      <span className="inline-flex w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 items-center justify-center font-black text-xs">
                        {index + 1}
                      </span>
                    </td>
                    <td className="w-[1%] px-4 py-2 border-r border-slate-300 whitespace-nowrap">
                      <p className="font-extrabold text-slate-900 text-[13px] whitespace-nowrap leading-tight">{student.user.name}</p>
                      <p className="text-[10px] font-bold text-slate-400 mt-0.5 tracking-wider uppercase">{student.rollNo || 'N/A'}</p>
                    </td>

                    {filteredSubjects.map((sub) => {
                      const key = `${student.id}_${sub.id}`;
                      const isFail = marksData[key] !== 'AB' && marksData[key] !== '' && marksData[key] !== undefined && Number(marksData[key]) < (sub.passMarks || 35);
                      return (
                        <td key={sub.id} className="px-2 py-2 text-center align-middle border-r border-slate-200">
                          <div className="flex items-center justify-center">
                            <input
                              type="text"
                              value={marksData[key] ?? ''}
                              onChange={(e) => {
                                const val = e.target.value.toUpperCase();
                                if (val === '' || val === 'A' || val === 'AB' || (!isNaN(Number(val)) && Number(val) >= 0)) {
                                  handleMarkChange(student.id, sub.id, val);
                                }
                              }}
                              className={`w-full max-w-[78px] text-center py-1.5 px-1 text-sm font-bold border rounded-lg outline-none transition-all ${
                                isEntryLocked
                                  ? 'bg-slate-100 cursor-not-allowed border-slate-200 text-slate-500'
                                  : isFail
                                    ? 'border-red-300 text-red-600 bg-red-50 focus:border-red-400 focus:ring-2 focus:ring-red-100'
                                    : 'bg-white border-slate-300 text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
                              }`}
                              placeholder="--"
                              disabled={isEntryLocked}
                            />
                          </div>
                        </td>
                      );
                    })}

                    {filteredSubjects.length > 1 && (
                      <td className="px-2 py-2 text-center bg-indigo-50/40 whitespace-nowrap">
                        <span className={`text-sm font-black ${hasAnyMark ? 'text-indigo-900' : 'text-slate-300'}`}>
                          {hasAnyMark ? (Number.isInteger(rowTotal) ? rowTotal : rowTotal.toFixed(1)) : '--'}
                        </span>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile / Tablet Card View */}
        <div className="lg:hidden space-y-4 pb-24">
          {students.map((student, index) => (
            <div key={student.id} className="bg-white/80 backdrop-blur-md border border-indigo-100 rounded-3xl shadow-sm overflow-hidden flex flex-col">
              <div className="p-4 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 border-b border-indigo-100 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 text-white font-bold flex items-center justify-center shrink-0 shadow-sm shadow-indigo-200">
                  {index + 1}
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-800 uppercase tracking-wide text-sm">{student.user.name}</h4>
                  <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-md text-[10px] font-bold mt-1 inline-block">
                    ROLL: {student.rollNo || 'N/A'}
                  </span>
                </div>
              </div>
              
              <div className="p-4 space-y-4">
                {filteredSubjects.map((sub) => {
                  const key = `${student.id}_${sub.id}`;
                  return (
                    <div key={sub.id} className="bg-white rounded-2xl p-4 border border-indigo-50 shadow-sm relative">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-bold text-sm text-indigo-900">{sub.name}</span>
                        <span className="text-[10px] font-black bg-indigo-50 text-indigo-600 px-2 py-1 rounded-md">MAX: {sub.maxMarks || 100}</span>
                      </div>
                      
                      <div className="space-y-3">
                        <input
                          type="number"
                          min={0}
                          max={sub.maxMarks || 100}
                          value={marksData[key] !== undefined ? marksData[key] : ''}
                          onChange={(e) => handleMarkChange(student.id, sub.id, e.target.value)}
                          placeholder="Obtained Marks"
                          disabled={isEntryLocked}
                          className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-base font-black text-indigo-900 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 transition-all placeholder:font-medium placeholder:text-slate-400 shadow-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Error State */}
        {fetchError && (
          <div className="py-16 text-center border-2 border-dashed border-rose-200 rounded-3xl bg-rose-50/40">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white shadow-sm border border-rose-100 mb-4">
              <User className="w-10 h-10 text-rose-400" />
            </div>
            <h3 className="text-xl font-extrabold text-rose-900">Failed to Load Class Details</h3>
            <p className="text-sm font-medium text-slate-500 mt-2 max-w-md mx-auto">{fetchError}</p>
            <button
              onClick={fetchData}
              className="mt-5 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-md transition-all cursor-pointer"
            >
              Retry Loading
            </button>
          </div>
        )}

        {/* Empty State */}
        {!fetchError && students.length === 0 && (
          <div className="py-16 text-center border-2 border-dashed border-indigo-100 rounded-3xl bg-indigo-50/30">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white shadow-sm border border-indigo-50 mb-4">
              <User className="w-10 h-10 text-indigo-300" />
            </div>
            <h3 className="text-xl font-extrabold text-indigo-900">No Students Found</h3>
            <p className="text-sm font-medium text-slate-500 mt-2">There are no students enrolled in this class to enter marks.</p>
          </div>
        )}
      </div>
      </div>

      {/* Universal Sticky Save Bar — always at bottom */}
      {students.length > 0 && !isClassFrozen && (
        <div
          className="sticky bottom-0 left-0 right-0 z-[99] flex gap-3 sm:gap-4 justify-center sm:justify-end mt-auto"
          style={{
            padding: '12px 24px',
            paddingBottom: 'max(12px, env(safe-area-inset-bottom, 12px))',
            background: 'rgba(255,255,255,0.92)',
            backdropFilter: 'blur(20px)',
            borderTop: '1px solid rgba(99,102,241,0.15)',
            boxShadow: '0 -8px 32px rgba(0,0,0,0.08)',
          }}
        >
          {isAdmin && (
            <button onClick={handleClearMarks} className="hidden sm:flex px-6 py-2.5 bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 rounded-xl font-bold text-sm transition-all items-center gap-2 cursor-pointer sm:mr-auto">
              <Trash2 className="w-4 h-4" />
              CLEAR MARKS
            </button>
          )}
          {(isAdmin || teacherAccess.canCurrentUserEdit !== false) && (
            <button
              onClick={() => handleSave(false)}
              className="flex-1 sm:flex-none sm:w-auto px-8 py-3 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-200 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
            >
              <Save className="w-5 h-5" />
              SUBMIT MARKS
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => handleSave(true)}
              className="flex-1 sm:flex-none sm:w-auto px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 active:scale-95 transition-all cursor-pointer"
            >
              <Lock className="w-5 h-5" />
              FREEZE MARKS
            </button>
          )}
        </div>
      )}
      {students.length > 0 && isClassFrozen && (
        <div
          className="sticky bottom-0 left-0 right-0 z-[99] flex gap-3 sm:gap-4 justify-center sm:justify-end mt-auto"
          style={{
            padding: '12px 24px',
            paddingBottom: 'max(12px, env(safe-area-inset-bottom, 12px))',
            background: 'rgba(255,255,255,0.92)',
            backdropFilter: 'blur(20px)',
            borderTop: '1px solid rgba(34,197,94,0.2)',
            boxShadow: '0 -8px 32px rgba(0,0,0,0.08)',
          }}
        >
          <div className="flex-1 sm:flex-none px-8 py-3 bg-green-500 text-white rounded-xl font-bold text-sm sm:text-base shadow-lg flex items-center justify-center gap-2">
            <Lock className="w-5 h-5" />
            MARKS FROZEN
          </div>
          {isAdmin && (
            <button
              onClick={async () => {
                if(window.confirm('Are you sure you want to unfreeze marks for this class?')) {
                  try {
                    await api.post(`/api/exams/${id}/freeze`, { classId, isFrozen: false });
                    toast.success('Marks unfrozen successfully');
                    window.location.reload();
                  } catch(e) { toast.error('Failed to unfreeze marks'); }
                }
              }}
              className="px-6 py-3 bg-yellow-500 hover:bg-yellow-600 text-white rounded-xl font-bold text-sm shadow-xl transition-all flex items-center gap-2 cursor-pointer"
            >
              <Unlock className="w-4 h-4" />
              UNFREEZE (ADMIN)
            </button>
          )}
        </div>
      )}
      {/* Teacher Marks Entry Access Control Modal */}
      {showTeacherAccessModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4">
          <div className="bg-white rounded-[24px] w-full max-w-xl shadow-2xl border border-[#DDD7F3] overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-6 py-4 bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-black flex items-center gap-2">
                  <Shield className="w-4 h-4" /> Marks Entry Teacher Access
                </h3>
                <p className="text-[11px] text-indigo-100 font-semibold mt-0.5">Choose who can enter marks for {exam?.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowTeacherAccessModal(false)}
                className="p-2 bg-white/15 hover:bg-white/25 rounded-xl cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 bg-[#F8FAFF]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { key: 'ALL_TEACHERS', title: 'All Teachers', desc: 'All active teachers' },
                  { key: 'CLASS_SUBJECT_TEACHERS', title: 'Class Teachers Only', desc: 'Class & subject teachers' },
                  { key: 'SELECTED_TEACHERS', title: 'Selected Teachers', desc: 'Pick exact teachers' }
                ].map((opt) => {
                  const active = draftAccessMode === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setDraftAccessMode(opt.key as any)}
                      className={`text-left p-3 rounded-xl border-2 transition-all cursor-pointer ${
                        active ? 'border-[#5B21B6] bg-white shadow-xs' : 'border-slate-200 bg-white/70 hover:border-indigo-200'
                      }`}
                    >
                      <div className="text-xs font-black text-[#1E1B4B] flex items-center justify-between">
                        <span>{opt.title}</span>
                        {active && <CheckCircle className="w-3.5 h-3.5 text-[#5B21B6]" />}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-500 mt-0.5">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>

              {draftAccessMode === 'SELECTED_TEACHERS' && (
                <div className="bg-white rounded-2xl border border-indigo-100 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black text-[#1E1B4B] flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-[#5B21B6]" />
                      Select Teachers ({draftTeacherIds.length} selected)
                    </span>
                    <div className="inline-flex bg-[#F8FAFF] p-1 rounded-xl border border-indigo-100">
                      <button
                        type="button"
                        onClick={() => setTeacherModalScope('CLASS')}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                          teacherModalScope === 'CLASS' ? 'bg-[#5B21B6] text-white' : 'text-slate-600'
                        }`}
                      >
                        Class Teachers ({teacherAccess.classTeachers.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setTeacherModalScope('ALL')}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                          teacherModalScope === 'ALL' ? 'bg-[#5B21B6] text-white' : 'text-slate-600'
                        }`}
                      >
                        All Teachers ({teacherAccess.allTeachers.length})
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                    {(teacherModalScope === 'CLASS' && teacherAccess.classTeachers.length > 0
                      ? teacherAccess.classTeachers
                      : teacherAccess.allTeachers
                    ).map((t: any) => {
                      const checked = draftTeacherIds.includes(t.id);
                      return (
                        <label
                          key={t.id}
                          className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                            checked ? 'bg-indigo-50 border-[#5B21B6] text-[#1E1B4B]' : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) setDraftTeacherIds(prev => [...prev, t.id]);
                              else setDraftTeacherIds(prev => prev.filter(tid => tid !== t.id));
                            }}
                            className="w-3.5 h-3.5 text-[#5B21B6] rounded"
                          />
                          <span className="truncate">{t.name}</span>
                          {t.isClassTeacher && (
                            <span className="ml-auto px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9px] font-black shrink-0">
                              Class
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-white border-t border-indigo-50 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowTeacherAccessModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-black cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingAccess}
                onClick={handleSaveTeacherAccess}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white text-xs font-black shadow-md cursor-pointer disabled:opacity-60"
              >
                {savingAccess ? 'Saving...' : 'Save Access'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default MarksEntryPage;
