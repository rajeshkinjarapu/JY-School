import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Search,
  ChevronLeft,
  ChevronRight,
  Layers,
  Inbox,
} from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { QuestionBankNav } from '../../components/UI/QuestionBankNav';
import { QUESTION_TYPES } from './AcademicQuestionForm';
import { MathText } from '../../components/MathText';

interface ReviewQuestion {
  id: string;
  type: string;
  examType: string;
  difficulty: string;
  marks: number;
  chapter: string | null;
  topic: string | null;
  questionText: string;
  academicYear: string | null;
  status: string;
  subject?: { name: string };
  class?: { name: string; section: string };
  createdBy?: { name: string; role: string };
  createdAt: string;
}

type Tab = 'PENDING' | 'APPROVED' | 'REJECTED';

const typeLabel = (t: string) => QUESTION_TYPES.find((q) => q.value === t)?.label ?? t;

const diffColor: Record<string, string> = {
  EASY: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
  HARD: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const AcademicReviewPage: React.FC = () => {
  const [tab, setTab] = useState<Tab>('PENDING');
  const [questions, setQuestions] = useState<ReviewQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [counts, setCounts] = useState<Record<string, number>>({ PENDING: 0, APPROVED: 0, REJECTED: 0 });
  const limit = 20;

  const fetchCounts = useCallback(async () => {
    try {
      const res: any = await api.get('/api/academic-question-bank/questions/stats');
      const byStatus = res.data?.data?.byStatus ?? res.data?.byStatus ?? {};
      setCounts({
        PENDING: byStatus.PENDING ?? 0,
        APPROVED: byStatus.APPROVED ?? 0,
        REJECTED: byStatus.REJECTED ?? 0,
      });
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('status', tab);
      params.set('page', String(page));
      params.set('limit', String(limit));
      if (search) params.set('search', search);
      const res: any = await api.get(`/api/academic-question-bank/questions?${params.toString()}`);
      const body = res.data;
      const list: ReviewQuestion[] = Array.isArray(body) ? body : body?.data ?? [];
      setQuestions(list);
      setTotal(body?.pagination?.total ?? list.length);
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [tab, page, search]);

  useEffect(() => {
    fetchCounts();
  }, [fetchCounts]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  const review = async (q: ReviewQuestion, status: 'APPROVED' | 'REJECTED') => {
    let remarks: string | undefined;
    if (status === 'REJECTED') {
      const input = window.prompt('Reason for rejection (optional):') ?? '';
      remarks = input;
    }
    try {
      await api.put(`/api/academic-question-bank/questions/${q.id}/review`, { status, remarks });
      setQuestions((prev) => prev.filter((item) => item.id !== q.id));
      setTotal((t) => Math.max(0, t - 1));
      fetchCounts();
    } catch (e: any) {
      alert('Review failed: ' + (e?.response?.data?.message ?? e.message));
    }
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: 'PENDING', label: 'Pending' },
    { key: 'APPROVED', label: 'Approved' },
    { key: 'REJECTED', label: 'Rejected' },
  ];

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="min-h-full bg-slate-50 flex flex-col">
      <PageHeader title="Review & Approval" icon={<ShieldCheck className="w-5 h-5" />} />
      <QuestionBankNav />

      <div className="flex-1 min-h-0 w-full max-w-[1600px] mx-auto p-4 sm:p-6 space-y-4">
        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all ${
                tab === t.key
                  ? 'bg-blue-900 text-white border-blue-900 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
              }`}
            >
              {t.label}
              <span
                className={`ml-2 px-2 py-0.5 rounded-full text-[11px] font-black ${
                  tab === t.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {counts[t.key] ?? 0}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3 flex items-center gap-2">
          <Search className="w-4 h-4 text-slate-400 ml-1" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search questions..."
            className="flex-1 bg-transparent outline-none text-sm font-medium text-slate-700 placeholder:text-slate-400"
          />
        </div>

        {/* List */}
        <div className="space-y-3">
          {loading ? (
            <div className="text-center py-16 text-slate-400 font-medium">Loading...</div>
          ) : questions.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-16 flex flex-col items-center gap-2 text-slate-400">
              <Inbox className="w-10 h-10" />
              <p className="text-sm font-semibold">No {tab.toLowerCase()} questions.</p>
            </div>
          ) : (
            questions.map((q) => (
              <div key={q.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold">
                    {typeLabel(q.type)}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold">
                    {q.marks} M
                  </span>
                  <span className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${diffColor[q.difficulty] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                    {q.difficulty}
                  </span>
                  {q.subject?.name && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                      {q.subject.name}
                    </span>
                  )}
                  {q.class && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold">
                      {q.class.name}
                      {q.class.section ? `-${q.class.section}` : ''}
                    </span>
                  )}
                  <span className="ml-auto text-[11px] font-medium text-slate-400">
                    by {q.createdBy?.name ?? 'Unknown'} · {new Date(q.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </div>

                <div className="text-sm text-slate-800 font-medium leading-relaxed">
                  <MathText text={q.questionText} />
                </div>

                {q.chapter && (
                  <p className="text-[11px] text-slate-400 font-medium mt-1">
                    Chapter: {q.chapter}
                    {q.topic ? ` · Topic: ${q.topic}` : ''}
                  </p>
                )}

                {tab === 'PENDING' ? (
                  <div className="flex items-center gap-2 mt-3">
                    <button
                      onClick={() => review(q, 'APPROVED')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Approve
                    </button>
                    <button
                      onClick={() => review(q, 'REJECTED')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
                    >
                      <XCircle className="w-4 h-4" /> Reject
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border ${
                        tab === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {tab === 'APPROVED' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      {tab === 'APPROVED' ? 'Approved' : 'Rejected'}
                    </span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-semibold text-slate-500">
              Page {page} of {totalPages} · {total} total
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-40 hover:border-blue-300 transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-40 hover:border-blue-300 transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <p className="text-center text-xs text-slate-400 font-medium">
          Questions added by teachers appear here for admin approval.{' '}
          <Link to="/question-bank/academic" className="text-blue-700 font-bold hover:underline inline-flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" /> Go to Question Bank
          </Link>
        </p>
      </div>
    </div>
  );
};

export default AcademicReviewPage;
