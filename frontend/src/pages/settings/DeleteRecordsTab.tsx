import React, { useState, useEffect, useMemo } from 'react';
import api from '../../api/axios';
import { Trash2, AlertTriangle, School, Users, User, ShieldAlert, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { DataCache } from '../../services/dataCache';
import { queryClient } from '../../utils/queryClient';

export const DeleteRecordsTab: React.FC = () => {
  const [subTab, setSubTab] = useState<'classes' | 'students' | 'teachers'>('classes');
  const [searchQuery, setSearchQuery] = useState('');

  // Classes state
  const [classes, setClasses] = useState<any[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState('ALL');

  // Students state
  const [students, setStudents] = useState<any[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Teachers state
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loadingTeachers, setLoadingTeachers] = useState(false);

  useEffect(() => {
    fetchClasses();
    fetchTeachers();
  }, []);

  useEffect(() => {
    if (subTab === 'students') {
      fetchStudents(selectedClassId || 'ALL');
    }
  }, [subTab, selectedClassId]);

  const clearLocalListCaches = () => {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith('sl_') || k === 'tl_teachers_cache') {
          localStorage.removeItem(k);
        }
      });
    } catch {}
  };

  const fetchClasses = async () => {
    setLoadingClasses(true);
    try {
      const res: any = await api.get('/api/classes', { params: { limit: 200, refresh: 'true' } });
      setClasses(res.data?.data || res.data || []);
    } catch (error) {
      console.error('Error fetching classes', error);
      toast.error('Failed to fetch classes');
    } finally {
      setLoadingClasses(false);
    }
  };

  const fetchStudents = async (classFilter: string) => {
    setLoadingStudents(true);
    try {
      const params: any = { limit: 1000, refresh: 'true' };
      if (classFilter === '__unassigned__') {
        params.unassigned = true;
      } else if (classFilter && classFilter !== 'ALL') {
        params.classId = classFilter;
      }
      const res: any = await api.get('/api/students', { params });
      setStudents(res.data?.data || res.data || []);
    } catch (error) {
      console.error('Error fetching students', error);
      toast.error('Failed to load students');
    } finally {
      setLoadingStudents(false);
    }
  };

  const fetchTeachers = async () => {
    setLoadingTeachers(true);
    try {
      const res: any = await api.get('/api/teachers?limit=1000');
      setTeachers(res.data?.data || res.data || []);
    } catch (error) {
      console.error('Error fetching teachers', error);
    } finally {
      setLoadingTeachers(false);
    }
  };

  const handleDeleteClass = async (classId: string, className: string, studentCount: number) => {
    const confirmation = window.confirm(
      `DANGER ZONE: Are you sure you want to permanently delete Class "${className}"?\n\n` +
        `• ${studentCount} enrolled student(s) will be unassigned.\n` +
        `• Timetable, subject mappings, and attendance records for this class will be permanently removed.\n\n` +
        `This action CANNOT be undone. Proceed?`
    );
    if (!confirmation) return;

    try {
      await api.delete(`/api/classes/${classId}`);
      toast.success(`Class "${className}" deleted successfully`);
      DataCache.invalidate('classes');
      DataCache.invalidate('students');
      clearLocalListCaches();
      queryClient.invalidateQueries({ queryKey: ['all-students'] });
      fetchClasses();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error.message || 'Failed to delete class');
    }
  };

  const handleDeleteStudent = async (studentId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete the student "${name}"? This action cannot be undone.`)) return;
    try {
      await api.delete(`/api/students/${studentId}`);
      toast.success('Student deleted successfully');
      setStudents((prev) => prev.filter((s) => s.id !== studentId));
      DataCache.invalidate('students');
      DataCache.invalidate('classes');
      clearLocalListCaches();
      queryClient.invalidateQueries({ queryKey: ['all-students'] });
      fetchClasses();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error?.message || 'Failed to delete student');
    }
  };

  const handleDeleteTeacher = async (teacherId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete the teacher "${name}"? This action cannot be undone.`)) return;
    try {
      await api.delete(`/api/teachers/${teacherId}`);
      toast.success('Teacher deleted successfully');
      setTeachers((prev) => prev.filter((t) => t.id !== teacherId));
      DataCache.invalidate('teachers');
      clearLocalListCaches();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error.message || 'Failed to delete teacher');
    }
  };

  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter(
      (c) =>
        `${c.name}-${c.section}`.toLowerCase().includes(q) ||
        String(c.classTeacher?.user?.name || '').toLowerCase().includes(q)
    );
  }, [classes, searchQuery]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        String(s.user?.name || '').toLowerCase().includes(q) ||
        String(s.rollNo || '').toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        String(t.user?.name || '').toLowerCase().includes(q) ||
        String(t.employeeId || '').toLowerCase().includes(q) ||
        String(t.user?.phone || '').toLowerCase().includes(q)
    );
  }, [teachers, searchQuery]);

  return (
    <div className="space-y-4">
      {/* Top Warning & Controls Bar */}
      <div className="bg-white rounded-2xl border border-rose-200/80 shadow-xs p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900">Danger Zone &amp; Permanent Cleanup</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Actions taken here permanently remove records and cannot be undone.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => { setSubTab('classes'); setSearchQuery(''); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                subTab === 'classes' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600 hover:text-rose-600'
              }`}
            >
              <School className="w-3.5 h-3.5" />
              <span>Classes ({classes.length})</span>
            </button>
            <button
              type="button"
              onClick={() => { setSubTab('students'); setSearchQuery(''); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                subTab === 'students' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600 hover:text-rose-600'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Students</span>
            </button>
            <button
              type="button"
              onClick={() => { setSubTab('teachers'); setSearchQuery(''); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                subTab === 'teachers' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600 hover:text-rose-600'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Teachers ({teachers.length})</span>
            </button>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${subTab}...`}
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-semibold text-slate-800 outline-none focus:border-rose-400"
            />
          </div>
        </div>
      </div>

      {/* Amber Safety Notice */}
      <div className="px-4 py-3 rounded-xl bg-amber-50/90 border border-amber-200 flex items-center gap-2.5 text-xs text-amber-900">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
        <span>
          <strong>Administrative Notice:</strong> Deleting a class unassigns enrolled students and removes its timetable &amp; attendance mappings.
        </span>
      </div>

      {/* SUB-TAB 1: CLASSES (3-COLUMN CARD GRID) */}
      {subTab === 'classes' && (
        loadingClasses ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-14 text-center text-xs font-bold text-slate-400">
            Loading classes directory...
          </div>
        ) : filteredClasses.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-14 text-center text-xs font-bold text-slate-400">
            No matching classes found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {filteredClasses.map((cls) => {
              const studentCount = cls._count?.students || 0;
              const teacherName = cls.classTeacher?.user?.name || 'No Teacher Assigned';
              return (
                <div
                  key={cls.id}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-rose-200 p-4 shadow-2xs hover:shadow-sm transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-xs">
                      {cls.name}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-black text-slate-900 text-sm truncate">
                          Class {cls.name}-{cls.section}
                        </h4>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 shrink-0">
                          {cls.academicYear}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {studentCount} Students · {teacherName}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteClass(cls.id, `${cls.name}-${cls.section}`, studentCount)}
                    className="p-2.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white border border-rose-200 transition-colors shrink-0 cursor-pointer"
                    title="Delete Class"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* SUB-TAB 2: STUDENTS */}
      {subTab === 'students' && (
        <div className="space-y-3.5">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold text-slate-700">Filter Students by Class</span>
              <p className="text-[11px] text-slate-400">Shows {filteredStudents.length} student(s) including unassigned records</p>
            </div>
            <select
              className="w-full sm:w-72 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-rose-400 cursor-pointer"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
            >
              <option value="ALL">All Students</option>
              <option value="__unassigned__">Unassigned (No Class)</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Class {c.name}-{c.section} ({c._count?.students || 0} students)
                </option>
              ))}
            </select>
          </div>

          {loadingStudents ? (
            <div className="bg-white rounded-2xl border border-slate-200 py-14 text-center text-xs font-bold text-slate-400">
              Loading student records...
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 py-14 text-center text-xs font-bold text-slate-400">
              No students found.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredStudents.map((student) => (
                <div
                  key={student.id}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-rose-200 p-3.5 shadow-2xs flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-black text-xs shrink-0">
                      {(student.user?.name || 'S').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-extrabold text-sm text-slate-900 truncate">
                        {student.user?.name || 'Unknown Name'}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono truncate">
                        {student.rollNo}
                        {student.class ? ` · ${student.class.name}-${student.class.section}` : ' · Unassigned'}
                        {student.aadharNo ? ` · ****${student.aadharNo.slice(-4)}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteStudent(student.id, student.user?.name || student.rollNo)}
                    className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-600 hover:text-white border border-rose-200 rounded-xl transition-colors shrink-0 cursor-pointer"
                    title="Delete Student"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: TEACHERS (3-COLUMN CARD GRID) */}
      {subTab === 'teachers' && (
        loadingTeachers ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-14 text-center text-xs font-bold text-slate-400">
            Loading teacher records...
          </div>
        ) : filteredTeachers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-14 text-center text-xs font-bold text-slate-400">
            No teachers found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {filteredTeachers.map((teacher) => (
              <div
                key={teacher.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-rose-200 p-3.5 shadow-2xs flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center font-black text-xs shrink-0">
                    {(teacher.user?.name || 'T').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-extrabold text-sm text-slate-900 truncate">
                      {teacher.user?.name || 'Unknown'}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono truncate">
                      {teacher.employeeId} · {teacher.user?.phone || 'No phone'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteTeacher(teacher.id, teacher.user?.name || teacher.employeeId)}
                  className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-600 hover:text-white border border-rose-200 rounded-xl transition-colors shrink-0 cursor-pointer"
                  title="Delete Teacher"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
};
