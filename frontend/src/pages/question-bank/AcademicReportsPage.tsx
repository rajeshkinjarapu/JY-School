import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, RefreshCw } from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { QuestionBankNav } from '../../components/UI/QuestionBankNav';
import { QUESTION_TYPES, EXAM_TYPES, DIFFICULTIES } from './AcademicQuestionForm';

interface StatsData {
  total: number;
  bySubject: Record<string, number>;
  byType: Record<string, number>;
  byExamType: Record<string, number>;
  byDifficulty: Record<string, number>;
  byStatus: Record<string, number>;
}

const typeLabel = (t: string) => QUESTION_TYPES.find((q) => q.value === t)?.label ?? t;

const toRows = (obj: Record<string, number> | undefined, labelFn?: (k: string) => string) =>
  Object.entries(obj || {})
    .map(([key, value]) => ({ key, label: labelFn ? labelFn(key) : key, value }))
    .sort((a, b) => b.value - a.value);

const StatTable: React.FC<{ title: string; rows: { label: string; value: number }[]; total: number }> = ({
  title,
  rows,
  total,
}) => (
  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
    <div className="px-4 sm:px-5 py-3 border-b border-slate-100 shrink-0">
      <h3 className="text-sm font-black text-slate-800">{title}</h3>
    </div>
    <div className="flex-1 min-h-0 overflow-y-auto">
      <table className="w-full text-sm">
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="px-4 sm:px-5 py-6 text-center text-slate-400 font-medium">No data</td>
            </tr>
          ) : (
            rows.map((r) => {
              const pct = total > 0 ? Math.round((r.value / total) * 100) : 0;
              return (
                <tr key={r.label} className="border-t border-slate-100">
                  <td className="px-4 sm:px-5 py-2.5 font-semibold text-slate-700">{r.label}</td>
                  <td className="px-4 sm:px-5 py-2.5 w-24 text-right font-bold text-slate-600">{r.value}</td>
                  <td className="px-4 sm:px-5 py-2.5 w-16 text-right text-xs font-semibold text-slate-400">{pct}%</td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  </div>
);

export const AcademicReportsPage: React.FC = () => {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get('/api/academic-question-bank/questions/stats');
      const data = res.data?.data ?? res.data ?? {};
      setStats({
        total: data.total ?? 0,
        bySubject: data.bySubject ?? {},
        byType: data.byType ?? {},
        byExamType: data.byExamType ?? {},
        byDifficulty: data.byDifficulty ?? {},
        byStatus: data.byStatus ?? {},
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const total = stats?.total ?? 0;

  return (
    <div className="min-h-full bg-slate-50 flex flex-col">
      <PageHeader
        title="Reports"
        icon={<BarChart3 className="w-5 h-5" />}
        action={
          <button
            onClick={load}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        }
      />
      <QuestionBankNav />

      <div className="flex-1 min-h-0 w-full max-w-[1600px] mx-auto p-4 sm:p-6 flex flex-col gap-4">
        {/* Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
          {[
            { label: 'Total Questions', value: total },
            { label: 'Approved', value: stats?.byStatus?.APPROVED ?? 0 },
            { label: 'Pending', value: stats?.byStatus?.PENDING ?? 0 },
            { label: 'Rejected', value: stats?.byStatus?.REJECTED ?? 0 },
          ].map((c) => (
            <div key={c.label} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
              <div className="text-2xl font-black text-slate-800">{c.value}</div>
              <div className="text-xs font-semibold text-slate-500 mt-0.5">{c.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 min-h-0 auto-rows-fr">
          <StatTable title="By Subject" rows={toRows(stats?.bySubject)} total={total} />
          <StatTable title="By Question Type" rows={toRows(stats?.byType, typeLabel)} total={total} />
          <StatTable
            title="By Difficulty"
            rows={toRows(stats?.byDifficulty, (k) => DIFFICULTIES.find((d) => d === k) ?? k)}
            total={total}
          />
          <StatTable
            title="By Exam Type"
            rows={toRows(stats?.byExamType, (k) => EXAM_TYPES.find((e) => e === k) ?? k)}
            total={total}
          />
        </div>
      </div>
    </div>
  );
};

export default AcademicReportsPage;
