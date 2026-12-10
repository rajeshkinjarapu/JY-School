import React, { useEffect, useState } from 'react';
import { Settings2, Layers, Info } from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { QUESTION_TYPE_OPTIONS } from './AcademicQuestionForm';

const STORAGE_KEY = 'academic-qb-settings';

interface ModuleStats {
  totalQuestions: number;
  totalSubjects: number;
  totalPapers: number;
  pendingQuestions: number;
  approvedQuestions: number;
  rejectedQuestions: number;
}

export const AcademicSettingsPage: React.FC = () => {
  const [defaultYear, setDefaultYear] = useState('');
  const [stats, setStats] = useState<ModuleStats | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setDefaultYear(JSON.parse(raw)?.defaultYear ?? '');
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res: any = await api.get('/api/academic-question-bank/stats/module');
        setStats(res.data?.data ?? res.data ?? null);
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  const save = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ defaultYear }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="min-h-full bg-slate-50">
      <PageHeader title="Question Bank Settings" icon={<Settings2 className="w-5 h-5" />} />

      <div className="p-4 sm:p-6 max-w-[1000px] mx-auto space-y-4">
        {/* Module info */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-4">
            <Info className="w-5 h-5 text-blue-800" />
            <h2 className="text-base font-black text-slate-800">Module Overview</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total Questions', value: stats?.totalQuestions ?? 0 },
              { label: 'Subjects', value: stats?.totalSubjects ?? 0 },
              { label: 'Papers', value: stats?.totalPapers ?? 0 },
              { label: 'Approved', value: stats?.approvedQuestions ?? 0 },
              { label: 'Pending', value: stats?.pendingQuestions ?? 0 },
              { label: 'Rejected', value: stats?.rejectedQuestions ?? 0 },
            ].map((c) => (
              <div key={c.label} className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-center">
                <div className="text-xl font-black text-slate-800">{c.value}</div>
                <div className="text-[11px] font-semibold text-slate-500 mt-0.5">{c.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Defaults */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-5 h-5 text-blue-800" />
            <h2 className="text-base font-black text-slate-800">Default Preferences</h2>
          </div>
          <div className="max-w-xs">
            <label className="block text-xs font-bold text-slate-500 mb-1">Default Academic Year</label>
            <input
              value={defaultYear}
              onChange={(e) => setDefaultYear(e.target.value)}
              placeholder="e.g. 2026-2027"
              className="w-full border-2 border-gray-100 rounded-xl px-3 py-2 bg-gray-50 text-sm font-medium focus:bg-white outline-none focus:border-blue-300 transition-all"
            />
          </div>
          <button
            onClick={save}
            className="mt-4 px-4 py-2 rounded-lg bg-gradient-to-b from-blue-900 to-indigo-900 text-white text-xs font-bold shadow-sm hover:from-blue-800 transition-all"
          >
            {saved ? 'Saved' : 'Save Preferences'}
          </button>
        </div>

        {/* Question types */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-5 h-5 text-blue-800" />
            <h2 className="text-base font-black text-slate-800">Question Types ({QUESTION_TYPE_OPTIONS.length})</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {QUESTION_TYPE_OPTIONS.map((t) => (
              <span
                key={t.value}
                className="px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-100 text-blue-800 text-xs font-bold"
              >
                {t.label}
              </span>
            ))}
          </div>
          <p className="text-xs text-slate-400 font-medium mt-3">
            Question types and marks are dynamic — custom marks can be set per question while adding.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AcademicSettingsPage;
