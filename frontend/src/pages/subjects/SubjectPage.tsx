import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import {
  Plus, BookOpen, Search, ArrowUpRight,
  Sparkles, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { DataCache } from '../../services/dataCache';
import { compareSubjects } from '../../utils/sortSubjects';

const getClassRank = (clsName: string = ''): number => {
  const lower = clsName.toLowerCase().trim();
  if (lower.includes('nur')) return 1;
  if (lower.includes('pp1') || lower.includes('pp-1') || lower.includes('lkg')) return 2;
  if (lower.includes('pp2') || lower.includes('pp-2') || lower.includes('ukg')) return 3;
  const m = lower.match(/(\d+)/);
  return m ? 10 + parseInt(m[1], 10) : 999;
};

const getSubjectCategory = (subjectName: string): string => {
  const s = subjectName.toUpperCase();
  if (s.includes('MATH')) return 'Core Mathematics';
  if (s.includes('PHYS') && !s.includes('PHYSICAL')) return 'Physical Science';
  if (s.includes('CHEM')) return 'Chemical Science';
  if (s.includes('BIO') || s.includes('EVS')) return 'Life & Nature';
  if (s.includes('SCI')) return 'General Science';
  if (s.includes('ART') || s.includes('CRAFT') || s.includes('DRAW')) return 'Creative Arts';
  if (s.includes('SOCIAL') || s.includes('GENERAL') || s.includes('GK')) return 'Humanities & GK';
  if (s.includes('ENG') || s.includes('HINDI') || s.includes('TELUGU')) return 'Language Arts';
  return 'Academic Subject';
};

export const SubjectPage: React.FC = () => {
  const navigate = useNavigate();

  const [subjects, setSubjects] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [classesList, setClassesList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [targetScope, setTargetScope] = useState<'selected' | 'all'>('selected');
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);

  const fetchData = async (forceRefresh = false) => {
    try {
      const [subRes, teachRes, classRes]: any = await Promise.all([
        DataCache.get('subjects', forceRefresh),
        DataCache.get('teachers'),
        DataCache.get('classes', forceRefresh),
      ]);
      setSubjects(Array.isArray(subRes) ? subRes : []);
      setTeachers(Array.isArray(teachRes) ? teachRes : []);
      const rawClasses = Array.isArray(classRes) ? classRes : [];
      setClassesList(
        [...rawClasses].sort((a, b) => {
          const rA = getClassRank(a.name);
          const rB = getClassRank(b.name);
          if (rA !== rB) return rA - rB;
          return `${a.name}-${a.section}`.localeCompare(`${b.name}-${b.section}`, undefined, { numeric: true });
        })
      );
    } catch {
      toast.error('Failed to load curriculum data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const subjectSummaries = useMemo(() => {
    const grouped: Record<string, any[]> = {};
    subjects.forEach((sub: any) => {
      const key = (sub.name?.trim() || 'Unknown').toUpperCase();
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(sub);
    });

    return Object.keys(grouped)
      .sort(compareSubjects)
      .map((subjectName) => {
        const entries = grouped[subjectName];

        // Sort classes cleanly from Nursery -> PP1 -> PP2 -> 1st..10th
        const sortedClasses = Array.from(
          new Set(
            entries
              .map((e) => (e.class ? `${e.class.name}-${e.class.section}` : null))
              .filter(Boolean) as string[]
          )
        ).sort((a, b) => {
          const rA = getClassRank(a);
          const rB = getClassRank(b);
          if (rA !== rB) return rA - rB;
          return a.localeCompare(b, undefined, { numeric: true });
        });

        const uniqueBaseGrades = Array.from(
          new Set(entries.map((e) => e.class?.name).filter(Boolean) as string[])
        ).sort((a, b) => getClassRank(a) - getClassRank(b));

        const gradeRange =
          uniqueBaseGrades.length === 0
            ? 'Not Mapped'
            : uniqueBaseGrades.length === 1
              ? uniqueBaseGrades[0]
              : `${uniqueBaseGrades[0]} – ${uniqueBaseGrades[uniqueBaseGrades.length - 1]}`;

        const teacherNames = Array.from(
          new Set(
            entries
              .map((e) => e.classSubjectTeachers?.[0]?.teacher?.user?.name)
              .filter(Boolean) as string[]
          )
        );

        const category = getSubjectCategory(subjectName);

        return {
          subjectName,
          abbr: subjectName.substring(0, 2).toUpperCase(),
          classCount: entries.length,
          sortedClasses,
          gradeRange,
          teacherNames,
          category,
        };
      });
  }, [subjects]);

  const filteredSummaries = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return subjectSummaries;
    return subjectSummaries.filter(
      (item) =>
        item.subjectName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.sortedClasses.some((c) => c.toLowerCase().includes(q)) ||
        item.teacherNames.some((t) => t.toLowerCase().includes(q))
    );
  }, [subjectSummaries, searchQuery]);

  const toggleModalClassId = (cid: string) => {
    setSelectedClassIds((prev) =>
      prev.includes(cid) ? prev.filter((id) => id !== cid) : [...prev, cid]
    );
  };

  const selectClassGroup = (group: 'PRE' | 'PRIMARY' | 'HIGH' | 'ALL' | 'CLEAR') => {
    if (group === 'CLEAR') {
      setSelectedClassIds([]);
      return;
    }
    if (group === 'ALL') {
      setSelectedClassIds(classesList.map((c) => c.id));
      return;
    }
    const matched = classesList.filter((c) => {
      const rank = getClassRank(c.name);
      if (group === 'PRE') return rank <= 3; // NUR, PP1, PP2
      if (group === 'PRIMARY') return rank >= 11 && rank <= 15; // 1st to 5th
      return rank >= 16; // 6th to 10th+
    });
    setSelectedClassIds(matched.map((c) => c.id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (targetScope === 'selected' && selectedClassIds.length === 0) {
      toast.error('Please select at least one class or switch to All Classes');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/subjects', {
        name: name.trim(),
        teacherId: teacherId || undefined,
        ...(targetScope === 'selected' ? { classIds: selectedClassIds } : {}),
      });
      toast.success('Subject created successfully!');
      setShowModal(false);
      setName('');
      setTeacherId('');
      setSelectedClassIds([]);
      DataCache.invalidate('subjects');
      DataCache.invalidate('classes');
      fetchData(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error.message || 'Error saving subject details');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#F4F7FC] text-slate-800 overflow-hidden">
      <PageHeader
        title="Subjects & Curriculum"
        icon={<BookOpen className="w-5 h-5 text-white" />}
        action={
          <button
            type="button"
            onClick={() => {
              setName('');
              setTeacherId('');
              setTargetScope('selected');
              setSelectedClassIds([]);
              setShowModal(true);
            }}
            className="px-4 py-2 rounded-xl bg-white hover:bg-indigo-50 text-[#1E1B4B] text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4 text-[#5B21B6]" />
            <span>New Subject</span>
          </button>
        }
      />

      <div className="flex-1 overflow-auto p-4 sm:p-6">
        <div className="w-full max-w-7xl mx-auto space-y-5 pb-10">

          {/* Clean Compact Workspace Control Strip (No KPI Clutter) */}
          <div className="bg-white/90 backdrop-blur-md border border-[#E2DDF5] rounded-[20px] p-3 sm:p-3.5 shadow-[0_6px_22px_rgba(91,33,182,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F4F2FC] border border-[#DDD6FE] text-[#5B21B6] shrink-0">
                <Sparkles className="w-4 h-4" />
                <span className="text-xs font-black">{filteredSummaries.length} Subjects</span>
              </div>

              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-indigo-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search subjects, categories or classes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#F8FAFF] border border-[#E7E4F6] rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 bg-white rounded-[22px] border border-indigo-100/80 shadow-xs">
              <LoadingSpinner size="lg" />
              <p className="text-xs font-bold text-slate-400 mt-3 uppercase tracking-wider">Loading curriculum...</p>
            </div>
          ) : filteredSummaries.length === 0 ? (
            <div className="bg-white border border-[#DDD7F3] rounded-[22px] p-14 text-center shadow-xs flex flex-col items-center justify-center">
              <div className="w-16 h-16 rounded-2xl bg-[#EFEAFE] border border-[#DDD6FE] flex items-center justify-center mb-4">
                <BookOpen className="w-8 h-8 text-[#5B21B6]" />
              </div>
              <h3 className="text-lg font-black text-[#1E1B4B] mb-1">No Subjects Found</h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-sm">
                {subjects.length === 0
                  ? 'Click "New Subject" above to add your first curriculum subject.'
                  : 'Try searching with a different keyword.'}
              </p>
            </div>
          ) : (
            /* ── PURPLE GRID LIST TABLE VIEW ── */
            <div className="bg-white border border-[#DDD7F3] rounded-[20px] overflow-hidden shadow-[0_12px_32px_-6px_rgba(91,33,182,0.10)]">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs student-grid-table">
                  <thead>
                    <tr className="bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6] !text-white font-extrabold uppercase text-[11px] tracking-wider">
                      <th className="py-3.5 px-3 w-14 text-center border-r border-white/20 !text-white">#</th>
                      <th className="py-3.5 px-4 text-center border-r border-white/20 !text-white">Code</th>
                      <th className="py-3.5 px-5 text-left border-r border-white/20 !text-white">Subject Name</th>
                      <th className="py-3.5 px-5 text-left border-r border-white/20 !text-white">Category</th>
                      <th className="py-3.5 px-4 text-center border-r border-white/20 !text-white">Sections</th>
                      <th className="py-3.5 px-5 text-left border-r border-white/20 !text-white">Grade Span</th>
                      <th className="py-3.5 px-4 text-center !text-white">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSummaries.map((item, idx) => {
                      const rowBorderBottom = idx === filteredSummaries.length - 1 ? '' : 'border-b border-[#EAE7F6]';
                      return (
                        <tr
                          key={item.subjectName}
                          onClick={() => navigate('/subjects/' + encodeURIComponent(item.subjectName))}
                          className="even:bg-[#FAF9FF] hover:bg-[#F3EFFE]/60 transition-colors bg-white cursor-pointer"
                        >
                          <td className={`py-3 px-3 text-center font-bold text-[#1E1B4B] border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                            {idx + 1}
                          </td>
                          <td className={`py-3 px-4 text-center border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-black text-[#5B21B6] bg-[#EFEAFE] border border-[#DDD6FE] font-mono">
                              {item.abbr}
                            </span>
                          </td>
                          <td className={`py-3 px-5 font-extrabold text-[#1E1B4B] border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                            {item.subjectName}
                          </td>
                          <td className={`py-3 px-5 font-semibold text-slate-600 border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                            {item.category}
                          </td>
                          <td className={`py-3 px-4 text-center font-black text-[#5B21B6] border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                            {item.classCount}
                          </td>
                          <td className={`py-3 px-5 font-bold text-slate-700 border-r border-[#EAE7F6] ${rowBorderBottom}`}>
                            {item.gradeRange}
                          </td>
                          <td className={`py-3 px-4 text-center ${rowBorderBottom}`}>
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#EFEAFE] text-[#5B21B6] font-extrabold text-[11px] hover:bg-[#5B21B6] hover:text-white transition-colors">
                              Open <ArrowUpRight className="w-3.5 h-3.5" />
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Add Subject Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-[24px] shadow-2xl w-full max-w-lg overflow-hidden border border-[#DDD7F3] flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-gradient-to-r from-[#F2EDFF] to-[#EAF2FF] border-b border-indigo-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#5B21B6] to-[#7C3AED] text-white flex items-center justify-center shadow-sm">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#1E1B4B]">Add New Subject</h3>
                  <p className="text-[11px] font-semibold text-slate-500">Choose target classes instead of adding to every grade</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-white/80 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-[11px] font-extrabold text-[#5B21B6] uppercase tracking-wider mb-1.5">
                  Subject Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Physics, Computer Science"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-[#5B21B6] uppercase tracking-wider mb-1.5">
                  Assign Teacher (Optional)
                </label>
                <select
                  value={teacherId}
                  onChange={(e) => setTeacherId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition cursor-pointer"
                >
                  <option value="">Select Teacher</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.user?.name} ({t.employeeId})
                    </option>
                  ))}
                </select>
              </div>

              {/* Target Classes Picker */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[11px] font-extrabold text-[#5B21B6] uppercase tracking-wider">
                    Assign to Classes
                  </label>
                  <div className="inline-flex bg-[#F3F1FC] p-0.5 rounded-lg border border-indigo-100 text-[11px] font-extrabold">
                    <button
                      type="button"
                      onClick={() => setTargetScope('selected')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-all ${
                        targetScope === 'selected' ? 'bg-[#5B21B6] text-white shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      Select Classes ({selectedClassIds.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetScope('all')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-all ${
                        targetScope === 'all' ? 'bg-[#5B21B6] text-white shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      All Classes ({classesList.length})
                    </button>
                  </div>
                </div>

                {targetScope === 'selected' && (
                  <div className="p-3 rounded-2xl bg-[#F8FAFF] border border-indigo-100 space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => selectClassGroup('PRE')} className="px-2 py-0.5 rounded-md bg-pink-50 text-pink-700 border border-pink-200 text-[10px] font-extrabold cursor-pointer">Pre-Primary</button>
                      <button type="button" onClick={() => selectClassGroup('PRIMARY')} className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-extrabold cursor-pointer">1st–5th</button>
                      <button type="button" onClick={() => selectClassGroup('HIGH')} className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold cursor-pointer">6th–10th</button>
                      <button type="button" onClick={() => selectClassGroup('ALL')} className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-extrabold cursor-pointer">All</button>
                      <button type="button" onClick={() => selectClassGroup('CLEAR')} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-extrabold cursor-pointer">Clear</button>
                    </div>

                    <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                      {classesList.map((c) => {
                        const active = selectedClassIds.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => toggleModalClassId(c.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-all cursor-pointer ${
                              active
                                ? 'bg-[#5B21B6] text-white border-[#5B21B6] shadow-2xs'
                                : 'bg-white text-slate-700 border-indigo-100 hover:border-indigo-300'
                            }`}
                          >
                            {c.name}-{c.section}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2.5 justify-end pt-3 border-t border-indigo-50">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-extrabold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-extrabold text-white bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] hover:opacity-95 rounded-xl transition-all cursor-pointer shadow-md disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Create Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubjectPage;
