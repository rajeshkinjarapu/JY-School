import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Check,
  Edit3,
  Layers,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';

export type ExamCategoryKey = 'JEE' | 'BOARD_OBJECTIVE' | 'NAVODAYA' | 'FA' | 'SA';

export const EXAM_CATEGORIES: Array<{
  key: ExamCategoryKey;
  label: string;
  shortLabel: string;
  sub: string;
  accentBar: string;
  badgeCss: string;
  cardBg: string;
  iconGradient: string;
}> = [
  {
    key: 'JEE',
    label: 'JEE Exams',
    shortLabel: 'JEE',
    sub: 'IIT-JEE / Competitive (+4/-1 & Ranks)',
    accentBar: 'from-amber-500 to-orange-500',
    badgeCss: 'bg-amber-50 text-amber-800 border-amber-200',
    cardBg: 'bg-gradient-to-br from-[#FFF8EB] via-[#FEF3C7]/60 to-white border-amber-200/80',
    iconGradient: 'bg-gradient-to-br from-amber-500 to-orange-600',
  },
  {
    key: 'BOARD_OBJECTIVE',
    label: 'Board Objective',
    shortLabel: 'Objective',
    sub: 'Objective / OMR Core Subjects',
    accentBar: 'from-blue-500 to-indigo-600',
    badgeCss: 'bg-blue-50 text-blue-800 border-blue-200',
    cardBg: 'bg-gradient-to-br from-[#EFF6FF] via-[#DBEAFE]/60 to-white border-blue-200/80',
    iconGradient: 'bg-gradient-to-br from-blue-500 to-indigo-600',
  },
  {
    key: 'NAVODAYA',
    label: 'Navodaya Model',
    shortLabel: 'Navodaya',
    sub: '3-Section Mental Ability / Math / Lang',
    accentBar: 'from-cyan-500 to-teal-600',
    badgeCss: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    cardBg: 'bg-gradient-to-br from-[#ECFEFF] via-[#CFFAFE]/60 to-white border-cyan-200/80',
    iconGradient: 'bg-gradient-to-br from-cyan-500 to-teal-600',
  },
  {
    key: 'FA',
    label: 'Formative Assessment',
    shortLabel: 'FA (1-4)',
    sub: 'FA-1 to FA-4 (20/25M & CCE Grades)',
    accentBar: 'from-emerald-500 to-green-600',
    badgeCss: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    cardBg: 'bg-gradient-to-br from-[#ECFDF5] via-[#D1FAE5]/60 to-white border-emerald-200/80',
    iconGradient: 'bg-gradient-to-br from-emerald-500 to-green-600',
  },
  {
    key: 'SA',
    label: 'Summative Assessment',
    shortLabel: 'SA (1-2)',
    sub: 'SA-1 / SA-2 Full Progress Card',
    accentBar: 'from-[#5B21B6] to-[#7C3AED]',
    badgeCss: 'bg-[#F2EDFF] text-[#5B21B6] border-[#DDD7F3]',
    cardBg: 'bg-gradient-to-br from-[#F5F3FF] via-[#EDE9FE]/60 to-white border-violet-200/80',
    iconGradient: 'bg-gradient-to-br from-[#6366F1] to-[#5B21B6]',
  },
];

export const resolveExamCategory = (ex: any): ExamCategoryKey => {
  const c = String(ex?.category || '').toUpperCase();
  if (c === 'JEE' || c === 'BOARD_OBJECTIVE' || c === 'NAVODAYA' || c === 'FA' || c === 'SA') {
    return c as ExamCategoryKey;
  }
  const txt = `${ex?.name || ''} ${ex?.term || ''}`.toUpperCase();
  if (/\b(JEE|IIT|NEET|COMPETITIVE)\b/.test(txt)) return 'JEE';
  if (/BOARD\s*OBJECTIVE|\bOBJECTIVE\b/.test(txt)) return 'BOARD_OBJECTIVE';
  if (/NAVODAYA|\bJNV\b/.test(txt)) return 'NAVODAYA';
  if (/FORMATIVE|\bFA[\s\-_]*[1-4]?\b/.test(txt)) return 'FA';
  return 'SA';
};

const ALL_CLASS_LABELS = ['Nursery', 'LKG', 'UKG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];

interface ExamTemplatesModalProps {
  isOpen: boolean;
  initialCategory?: ExamCategoryKey | 'ALL';
  onClose: () => void;
  onUseTemplate: (template: any) => void;
  onTemplatesUpdated?: () => void;
}

export const ExamTemplatesModal: React.FC<ExamTemplatesModalProps> = ({
  isOpen,
  initialCategory = 'ALL',
  onClose,
  onUseTemplate,
  onTemplatesUpdated,
}) => {
  const [templates, setTemplates] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [catFilter, setCatFilter] = useState<ExamCategoryKey | 'ALL'>(initialCategory);
  const [editingTpl, setEditingTpl] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<ExamCategoryKey>('SA');
  const [formDesc, setFormDesc] = useState('');
  const [formClasses, setFormClasses] = useState<string[]>([]);
  const [formSubjects, setFormSubjects] = useState<Array<{ name: string; maxMarks: number }>>([
    { name: 'MATHEMATICS', maxMarks: 100 },
  ]);
  const [formMaxMarks, setFormMaxMarks] = useState(100);
  const [formPassingMarks, setFormPassingMarks] = useState(35);
  const [formNegativeMarks, setFormNegativeMarks] = useState(0);
  const [formTeacherMode, setFormTeacherMode] = useState<'ALL_TEACHERS' | 'CLASS_SUBJECT_TEACHERS' | 'SELECTED_TEACHERS'>('CLASS_SUBJECT_TEACHERS');
  const [formAllowedTeacherIds, setFormAllowedTeacherIds] = useState<string[]>([]);

  useEffect(() => {
    setCatFilter(initialCategory);
  }, [initialCategory]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tplRes, tchRes]: any[] = await Promise.all([
        api.get('/api/exams/templates'),
        api.get('/api/exams/teachers/options').catch(() => ({ data: { allTeachers: [] } })),
      ]);
      const tplList = Array.isArray(tplRes?.data) ? tplRes.data : (tplRes?.data?.data || []);
      setTemplates(tplList);
      const tPayload = tchRes?.data?.data || tchRes?.data || {};
      setTeachers(tPayload.allTeachers || []);
    } catch {
      toast.error('Failed to load exam templates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) loadData();
  }, [isOpen]);

  if (!isOpen) return null;

  const openEditor = (tpl?: any) => {
    if (tpl) {
      setEditingTpl(tpl);
      setFormName(tpl.name || '');
      setFormCategory(tpl.category || 'SA');
      setFormDesc(tpl.description || '');
      setFormClasses(Array.isArray(tpl.applicableClassNames) ? tpl.applicableClassNames : []);
      setFormSubjects(
        Array.isArray(tpl.defaultSubjects) && tpl.defaultSubjects.length > 0
          ? tpl.defaultSubjects
          : [{ name: 'MATHEMATICS', maxMarks: Number(tpl.maxMarks) || 100 }]
      );
      setFormMaxMarks(Number(tpl.maxMarks) || 100);
      setFormPassingMarks(Number(tpl.passingMarks) || 35);
      setFormNegativeMarks(Number(tpl.negativeMarks) || 0);
      setFormTeacherMode(tpl.teacherAccessMode || 'ALL_TEACHERS');
      setFormAllowedTeacherIds(Array.isArray(tpl.allowedTeacherIds) ? tpl.allowedTeacherIds : []);
    } else {
      const defaultCat = catFilter === 'ALL' ? 'SA' : catFilter;
      setEditingTpl({ isNew: true });
      setFormName('');
      setFormCategory(defaultCat);
      setFormDesc('');
      setFormClasses(defaultCat === 'NAVODAYA' ? ['5th'] : defaultCat === 'JEE' || defaultCat === 'BOARD_OBJECTIVE' ? ['6th', '7th', '8th', '9th', '10th'] : ALL_CLASS_LABELS);
      setFormSubjects([
        { name: 'MATHEMATICS', maxMarks: defaultCat === 'FA' ? 20 : 100 },
        { name: 'SCIENCE', maxMarks: defaultCat === 'FA' ? 20 : 100 },
      ]);
      setFormMaxMarks(defaultCat === 'FA' ? 20 : 100);
      setFormPassingMarks(defaultCat === 'FA' ? 7 : 35);
      setFormNegativeMarks(defaultCat === 'JEE' ? 1 : 0);
      setFormTeacherMode('CLASS_SUBJECT_TEACHERS');
      setFormAllowedTeacherIds([]);
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error('Enter template name');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: formName.trim(),
        category: formCategory,
        description: formDesc.trim(),
        applicableClassNames: formClasses,
        defaultSubjects: formSubjects.filter((s) => s.name.trim()),
        maxMarks: Number(formMaxMarks) || 100,
        passingMarks: Number(formPassingMarks) || 35,
        negativeMarks: Number(formNegativeMarks) || 0,
        teacherAccessMode: formTeacherMode,
        allowedTeacherIds: formTeacherMode === 'SELECTED_TEACHERS' ? formAllowedTeacherIds : [],
      };
      if (editingTpl?.id) {
        await api.put(`/api/exams/templates/${editingTpl.id}`, payload);
        toast.success('Template updated');
      } else {
        await api.post('/api/exams/templates', payload);
        toast.success('Template created');
      }
      setEditingTpl(null);
      await loadData();
      onTemplatesUpdated?.();
    } catch {
      toast.error('Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!window.confirm('Delete this exam template? Existing exams & marks are unaffected.')) return;
    try {
      await api.delete(`/api/exams/templates/${id}`);
      toast.success('Template deleted');
      loadData();
    } catch {
      toast.error('Failed to delete template');
    }
  };

  const visibleTemplates = templates.filter((t) => catFilter === 'ALL' || t.category === catFilter);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-[26px] border border-indigo-100 shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Light Pastel Studio Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#5B21B6] via-[#6D28D9] to-[#7C3AED] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black">Exam Templates &amp; Class Blueprints</h2>
              <p className="text-[11px] text-indigo-100 font-semibold">
                Configure class-wise subjects, marking rules &amp; teacher marks entry access per category
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!editingTpl && (
              <button
                type="button"
                onClick={() => openEditor()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-black shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" /> New Template
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 bg-[#F8FAFF] space-y-4">
          {editingTpl ? (
            <form onSubmit={handleSaveTemplate} className="bg-white rounded-2xl border border-indigo-100 p-5 space-y-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black text-slate-900">
                  {editingTpl.id ? `Edit Template — ${editingTpl.name}` : 'Create New Exam Template'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingTpl(null)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  ← Back to Templates
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-600 mb-1.5">Template Name *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Class 5 Navodaya Model Pattern"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-600 mb-1.5">Exam Category *</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as ExamCategoryKey)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    {EXAM_CATEGORIES.map((c) => (
                      <option key={c.key} value={c.key}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-slate-600 mb-1.5">Description</label>
                <input
                  type="text"
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Short rule summary for teachers & admins..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
                />
              </div>

              {/* Applicable Classes */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[11px] font-black uppercase text-slate-600">Applicable Classes</label>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => setFormClasses(['5th'])} className="px-2 py-0.5 rounded bg-cyan-50 text-cyan-700 text-[10px] font-bold cursor-pointer">5th Only</button>
                    <button type="button" onClick={() => setFormClasses(['6th', '7th', '8th', '9th', '10th'])} className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-bold cursor-pointer">6th–10th</button>
                    <button type="button" onClick={() => setFormClasses(ALL_CLASS_LABELS)} className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold cursor-pointer">All</button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_CLASS_LABELS.map((clsLabel) => {
                    const active = formClasses.includes(clsLabel);
                    return (
                      <button
                        key={clsLabel}
                        type="button"
                        onClick={() =>
                          setFormClasses((prev) =>
                            prev.includes(clsLabel) ? prev.filter((x) => x !== clsLabel) : [...prev, clsLabel]
                          )
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {clsLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Default Marks & Subjects */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10.5px] font-black uppercase text-slate-600 mb-1">Default Max Marks</label>
                  <input type="number" value={formMaxMarks} onChange={(e) => setFormMaxMarks(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black" />
                </div>
                <div>
                  <label className="block text-[10.5px] font-black uppercase text-slate-600 mb-1">Passing Marks</label>
                  <input type="number" value={formPassingMarks} onChange={(e) => setFormPassingMarks(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black" />
                </div>
                <div>
                  <label className="block text-[10.5px] font-black uppercase text-slate-600 mb-1">Negative Marking</label>
                  <input type="number" step="0.25" value={formNegativeMarks} onChange={(e) => setFormNegativeMarks(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black" />
                </div>
              </div>

              {/* Default Subjects */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-black uppercase text-slate-600">Template Subjects</label>
                  <button
                    type="button"
                    onClick={() => setFormSubjects((p) => [...p, { name: '', maxMarks: formMaxMarks }])}
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-black cursor-pointer"
                  >
                    + Add Subject
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {formSubjects.map((sub, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
                      <input
                        type="text"
                        value={sub.name}
                        placeholder="Subject Name"
                        onChange={(e) =>
                          setFormSubjects((p) => p.map((item, i) => (i === idx ? { ...item, name: e.target.value.toUpperCase() } : item)))
                        }
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                      />
                      <input
                        type="number"
                        value={sub.maxMarks}
                        onChange={(e) =>
                          setFormSubjects((p) => p.map((item, i) => (i === idx ? { ...item, maxMarks: Number(e.target.value) } : item)))
                        }
                        className="w-20 px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-black text-center"
                      />
                      <button
                        type="button"
                        onClick={() => setFormSubjects((p) => p.filter((_, i) => i !== idx))}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Teacher Marks Entry Access Control */}
              <div className="p-4 rounded-2xl bg-[#F8FAFF] border border-indigo-100 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black text-indigo-900">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  <span>Marks Entry Teacher Access Control</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { key: 'CLASS_SUBJECT_TEACHERS', label: 'Class & Subject Teachers Only' },
                    { key: 'SELECTED_TEACHERS', label: 'Selected Teachers' },
                    { key: 'ALL_TEACHERS', label: 'All Teachers' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setFormTeacherMode(opt.key as any)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-extrabold border text-left transition cursor-pointer ${
                        formTeacherMode === opt.key
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {formTeacherMode === 'SELECTED_TEACHERS' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto pt-1">
                    {teachers.map((t) => {
                      const picked = formAllowedTeacherIds.includes(t.id);
                      return (
                        <label
                          key={t.id}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                            picked ? 'bg-indigo-50 border-indigo-400 text-indigo-900' : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={picked}
                            onChange={() =>
                              setFormAllowedTeacherIds((prev) =>
                                prev.includes(t.id) ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                              )
                            }
                            className="w-3.5 h-3.5 text-indigo-600 rounded"
                          />
                          <span className="truncate">{t.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTpl(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Template'}
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Category Filter Bar */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCatFilter('ALL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer transition ${
                    catFilter === 'ALL'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
                  }`}
                >
                  All ({templates.length})
                </button>
                {EXAM_CATEGORIES.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setCatFilter(c.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer transition ${
                      catFilter === c.key
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {loading ? (
                <div className="py-12 text-center text-xs font-bold text-slate-500">Loading templates...</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {visibleTemplates.map((tpl) => {
                    const catMeta = EXAM_CATEGORIES.find((c) => c.key === tpl.category) || EXAM_CATEGORIES[4];
                    const clsList: string[] = Array.isArray(tpl.applicableClassNames) ? tpl.applicableClassNames : [];
                    const subList: any[] = Array.isArray(tpl.defaultSubjects) ? tpl.defaultSubjects : [];
                    return (
                      <div key={tpl.id} className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs flex flex-col justify-between">
                        <div className={`h-1.5 w-full bg-gradient-to-r ${catMeta.accentBar}`} />
                        <div className="p-4 space-y-3 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black border ${catMeta.badgeCss}`}>
                                {catMeta.label}
                              </span>
                              <h4 className="text-sm font-black text-slate-900 mt-1">{tpl.name}</h4>
                              {tpl.description && <p className="text-[11px] text-slate-500 mt-0.5">{tpl.description}</p>}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditor(tpl)}
                                className="p-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50 text-indigo-600 border border-slate-200 cursor-pointer"
                                title="Edit Template"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {!tpl.isDefault && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTemplate(tpl.id)}
                                  className="p-1.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 cursor-pointer"
                                  title="Delete Template"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {clsList.map((c) => (
                              <span key={c} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                                {c}
                              </span>
                            ))}
                          </div>

                          <div className="text-[11px] font-semibold text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                            <span>Subjects: <strong>{subList.length}</strong></span>
                            <span>Max: <strong>{tpl.maxMarks}</strong></span>
                            <span>Pass: <strong>{tpl.passingMarks}</strong></span>
                            <span>
                              Teachers:{' '}
                              <strong>
                                {tpl.teacherAccessMode === 'CLASS_SUBJECT_TEACHERS'
                                  ? 'Class Teachers Only'
                                  : tpl.teacherAccessMode === 'SELECTED_TEACHERS'
                                    ? `${(tpl.allowedTeacherIds || []).length} Selected`
                                    : 'All Teachers'}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
                          <button
                            type="button"
                            onClick={() => onUseTemplate(tpl)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] hover:opacity-95 text-white text-xs font-black shadow-xs cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            Create Exam from Template
                          </button>
                        </div>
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
  );
};

const BUILTIN_TEMPLATE_NAMES = new Set([
  'jee / iit–neet competitive model',
  'jee / iit-neet competitive model',
  'jee main / competitive exam',
  'jee exams',
  'board objective assessment',
  'board objective exam',
  'board objective',
  'navodaya model examination',
  'navodaya model',
  'formative assessment (fa)',
  'formative assessment',
  'summative assessment (sa)',
  'summative assessment',
]);

export const matchesStreamFilter = (ex: any, filter: string): boolean => {
  if (!filter || filter === 'ALL') return true;
  if (filter.startsWith('TPL:')) {
    return String(ex?.templateId || '') === filter.slice(4);
  }
  return resolveExamCategory(ex) === filter;
};

let cachedCustomTemplates: any[] | null = null;

export const ExamStreamSelectorGrid: React.FC<{
  exams: any[];
  onSelectStream: (category: string) => void;
}> = ({ exams, onSelectStream }) => {
  const [customTemplates, setCustomTemplates] = useState<any[]>(cachedCustomTemplates || []);

  useEffect(() => {
    let active = true;
    api
      .get('/api/exams/templates')
      .then((res: any) => {
        if (!active) return;
        const list: any[] = Array.isArray(res?.data) ? res.data : (res?.data?.data || []);
        const customs = list.filter((tpl) => {
          const n = String(tpl?.name || '').trim().toLowerCase();
          return n.length > 0 && !BUILTIN_TEMPLATE_NAMES.has(n);
        });
        cachedCustomTemplates = customs;
        setCustomTemplates(customs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="animate-fade-in">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {EXAM_CATEGORIES.map((cat) => {
          const streamCount = exams.filter((ex) => resolveExamCategory(ex) === cat.key).length;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => onSelectStream(cat.key)}
              className="group text-left rounded-[20px] border shadow-[0_6px_18px_-8px_rgba(79,70,229,0.12)] hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer overflow-hidden bg-white flex flex-col justify-between"
            >
              <div className={`h-1.5 w-full bg-gradient-to-r ${cat.accentBar}`} />
              <div className={`p-4 flex-1 flex flex-col justify-between gap-3 ${cat.cardBg}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className={`w-9 h-9 rounded-xl ${cat.iconGradient} text-white flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition-transform`}>
                    <Award className="w-4 h-4" />
                  </div>
                  <span className="text-2xl font-black text-[#1E1B4B] tabular-nums">{streamCount}</span>
                </div>
                <div>
                  <h3 className="text-xs font-black text-[#1E1B4B] group-hover:text-[#5B21B6] transition-colors truncate">
                    {cat.label}
                  </h3>
                  <p className="text-[10px] font-bold text-slate-500 mt-0.5 truncate">
                    {streamCount} {streamCount === 1 ? 'Exam' : 'Exams'} →
                  </p>
                </div>
              </div>
            </button>
          );
        })}

        {customTemplates.map((tpl) => {
          const tplCount = exams.filter((ex) => String(ex?.templateId || '') === String(tpl.id)).length;
          return (
            <button
              key={`tpl-${tpl.id}`}
              type="button"
              onClick={() => onSelectStream(`TPL:${tpl.id}`)}
              className="group text-left rounded-[20px] border shadow-[0_6px_18px_-8px_rgba(225,29,72,0.12)] hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer overflow-hidden bg-white flex flex-col justify-between"
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-rose-500 to-pink-600" />
              <div className="p-4 flex-1 flex flex-col justify-between gap-3 bg-gradient-to-br from-[#FFF1F2] via-[#FCE7F3]/50 to-white border-rose-200/80">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition-transform">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span className="text-2xl font-black text-[#1E1B4B] tabular-nums">{tplCount}</span>
                </div>
                <div>
                  <h3 className="text-xs font-black text-[#1E1B4B] group-hover:text-rose-700 transition-colors truncate" title={tpl.name}>
                    {tpl.name}
                  </h3>
                  <p className="text-[10px] font-bold text-slate-500 mt-0.5 truncate">
                    {tplCount} {tplCount === 1 ? 'Exam' : 'Exams'} →
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const getStreamDisplayLabel = (category: string): string => {
  if (!category || category === 'ALL') return 'All Streams';
  if (category.startsWith('TPL:')) {
    const id = category.slice(4);
    const hit = (cachedCustomTemplates || []).find((t) => String(t.id) === id);
    return hit?.name || 'Custom Stream';
  }
  const meta = EXAM_CATEGORIES.find((c) => c.key === category);
  return meta?.label || category;
};

export const ExamStreamDrillHeader: React.FC<{
  category: string;
  examCount: number;
  onBack: () => void;
}> = ({ category, examCount, onBack }) => {
  const navigate = useNavigate();
  const [tplObj, setTplObj] = useState<any | null>(() => {
    if (!category.startsWith('TPL:')) return null;
    const id = category.slice(4);
    return (cachedCustomTemplates || []).find((t) => String(t.id) === id) || null;
  });

  useEffect(() => {
    if (!category.startsWith('TPL:')) {
      setTplObj(null);
      return;
    }
    const id = category.slice(4);
    const hit = (cachedCustomTemplates || []).find((t) => String(t.id) === id);
    if (hit) {
      setTplObj(hit);
      return;
    }
    api.get('/api/exams/templates').then((res: any) => {
      const list: any[] = Array.isArray(res?.data) ? res.data : (res?.data?.data || []);
      const found = list.find((t) => String(t.id) === id);
      if (found) setTplObj(found);
    }).catch(() => {});
  }, [category]);

  const isCustomTpl = category.startsWith('TPL:');
  const meta = !isCustomTpl ? (EXAM_CATEGORIES.find((c) => c.key === category) || EXAM_CATEGORIES[0]) : null;
  const label = isCustomTpl ? (tplObj?.name || 'Custom Template') : meta!.label;
  const badgeCss = isCustomTpl ? 'bg-rose-50 text-rose-700 border-rose-200' : meta!.badgeCss;

  return (
    <div className="bg-white rounded-[18px] border border-[#DDD7F3] shadow-[0_4px_16px_-6px_rgba(79,70,229,0.08)] px-4 py-2.5 mb-4 flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-1.5 rounded-xl bg-[#F2EDFF] hover:bg-indigo-100 text-[#5B21B6] border border-[#DDD7F3] text-xs font-black transition cursor-pointer"
        >
          ← Change Exam Type
        </button>
        <span className={`px-3 py-1.5 rounded-xl text-xs font-black border ${badgeCss}`}>
          {label} ({examCount})
        </span>
      </div>
      {isCustomTpl && tplObj && (
        <button
          type="button"
          onClick={() => navigate('/exams/create', { state: { template: tplObj } })}
          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 text-white text-xs font-black flex items-center gap-1 shadow-xs hover:opacity-95 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Create Exam
        </button>
      )}
    </div>
  );
};
