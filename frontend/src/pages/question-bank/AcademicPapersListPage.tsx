import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  Trash2,
  Pencil,
  Layers,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
} from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { QuestionBankNav } from '../../components/UI/QuestionBankNav';
import { useAuth } from '../../hooks/useAuth';
import { EXAM_TYPES } from './AcademicQuestionForm';

interface ClassObj { id: string; name: string; section: string; }

interface AcademicPaperRow {
  id: string;
  title: string;
  examType: string;
  totalMarks: number;
  duration: number;
  isPublished: boolean;
  createdAt: string;
  class?: { name: string; section: string };
  subject?: { name: string; code?: string };
  createdBy?: { name: string; role: string };
  _count?: { items: number };
}

const examBadge: Record<string, string> = {
  SA_1: 'bg-sky-50 text-sky-700 border-sky-200',
  FA_1: 'bg-teal-50 text-teal-700 border-teal-200',
  SA_2: 'bg-sky-50 text-sky-700 border-sky-200',
  FA_2: 'bg-teal-50 text-teal-700 border-teal-200',
  UNIT: 'bg-amber-50 text-amber-700 border-amber-200',
  STATE_BOARD: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  MODEL: 'bg-violet-50 text-violet-700 border-violet-200',
  CUSTOM: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const AcademicPapersListPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const [papers, setPapers] = useState<AcademicPaperRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 20;

  const [classes, setClasses] = useState<ClassObj[]>([]);
  const [classFilter, setClassFilter] = useState('');
  const [examType, setExamType] = useState('');
  const [published, setPublished] = useState('');
  const [search, setSearch] = useState('');

  const inputCls = 'w-full border-2 border-gray-100 rounded-xl px-3 py-2 bg-gray-50 text-sm font-medium focus:bg-white outline-none focus:border-indigo-300 transition-all';

  const fetchClasses = useCallback(async () => {
    try {
      const res: any = await api.get('/api/classes?limit=5000');
      const data = (res.data as any)?.data ?? res.data ?? [];
      setClasses(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Classes are stored per-section (3rd-A, 3rd-B). Show one entry per class name — sections stay hidden.
  const classNames = useMemo(() => {
    const seen = new Set<string>();
    return classes.reduce<string[]>((out, c) => {
      const name = (c.name || '').trim();
      const key = name.toLowerCase();
      if (!name || seen.has(key)) return out;
      seen.add(key);
      out.push(name);
      return out;
    }, []);
  }, [classes]);

  const fetchPapers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (classFilter) params.set('className', classFilter);
      if (examType) params.set('examType', examType);
      if (published) params.set('isPublished', published);
      params.set('page', String(page));
      params.set('limit', String(limit));

      const res: any = await api.get(`/api/academic-question-bank/papers?${params.toString()}`);
      const body = res.data;
      const list: AcademicPaperRow[] = Array.isArray(body) ? body : (body?.data ?? []);
      setPapers(list);
      setTotal(body?.pagination?.total ?? list.length);
    } catch (e: any) {
      alert('Failed to load papers: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setLoading(false);
    }
  }, [classFilter, examType, published, page]);

  useEffect(() => { fetchClasses(); }, [fetchClasses]);
  useEffect(() => { fetchPapers(); }, [fetchPapers]);

  const togglePublish = async (paper: AcademicPaperRow) => {
    try {
      await api.put(`/api/academic-question-bank/papers/${paper.id}/publish`, { publish: !paper.isPublished });
      fetchPapers();
    } catch (e: any) {
      alert('Publish failed: ' + (e?.response?.data?.message ?? e.message));
    }
  };

  const handleDelete = async (paper: AcademicPaperRow) => {
    if (!confirm(`Delete paper "${paper.title}"?`)) return;
    try {
      await api.delete(`/api/academic-question-bank/papers/${paper.id}`);
      fetchPapers();
    } catch (e: any) {
      alert('Delete failed: ' + (e?.response?.data?.message ?? e.message));
    }
  };

  const resetFilters = () => {
    setClassFilter(''); setExamType(''); setPublished(''); setSearch(''); setPage(1);
  };

  const visible = search
    ? papers.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()))
    : papers;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="min-h-full bg-[#F4F7FC] pb-12">
      <PageHeader
        title="Saved Academic Papers"
        icon={<FileText className="w-5 h-5" />}
        action={
          <Link to="/question-bank/academic/builder" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-sm font-bold shadow-md transition-all cursor-pointer">
            <Plus className="w-4 h-4" /> New Paper
          </Link>
        }
      />
      <QuestionBankNav />

      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Filters */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-slate-700 text-sm">Filters</h3>
            <button onClick={resetFilters} className="ml-auto text-xs font-bold text-slate-500 hover:text-rose-600 cursor-pointer">Reset</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <select className={inputCls} value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setPage(1); }}>
              <option value="">All Classes</option>
              {classNames.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
            <select className={inputCls} value={examType} onChange={(e) => { setExamType(e.target.value); setPage(1); }}>
              <option value="">All Exam Types</option>
              {EXAM_TYPES.map((e) => <option key={e} value={e}>{e.replace('_', ' ')}</option>)}
            </select>
            <select className={inputCls} value={published} onChange={(e) => { setPublished(e.target.value); setPage(1); }}>
              <option value="">All Status</option>
              <option value="true">Published</option>
              <option value="false">Draft</option>
            </select>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className={`${inputCls} pl-9`} placeholder="Search title..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
        </div>

        {/* Papers */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-3 border-b bg-gray-50 flex items-center justify-between">
            <h3 className="font-bold text-slate-700 text-sm">Papers ({total})</h3>
            <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-400">Loading papers...</div>
          ) : visible.length === 0 ? (
            <div className="p-12 text-center">
              <Layers className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500 font-medium">No papers found</p>
              <p className="text-slate-400 text-sm mt-1">Click "New Paper" to build one from the question bank</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {visible.map((p) => (
                <div key={p.id} className="p-4 hover:bg-indigo-50/30 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0 cursor-pointer" onClick={() => navigate(`/question-bank/academic/papers/${p.id}`)}>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${examBadge[p.examType] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>{p.examType?.replace('_', ' ')}</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">{p.totalMarks}M</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">{p.duration} min</span>
                        {p.isPublished ? (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Published</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">Draft</span>
                        )}
                      </div>
                      <p className="text-sm text-slate-800 font-bold truncate">{p.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {p.class ? p.class.name : '—'}
                        {p.subject?.name ? ` · ${p.subject.name}` : ''}
                        {p._count?.items !== undefined ? ` · ${p._count.items} questions` : ''}
                        {p.createdBy?.name ? ` · by ${p.createdBy.name}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {isAdmin && (
                        <button onClick={() => togglePublish(p)} className={`p-1.5 rounded-lg cursor-pointer ${p.isPublished ? 'text-slate-400 hover:text-amber-600 hover:bg-amber-50' : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'}`} title={p.isPublished ? 'Unpublish' : 'Publish'}>
                          {p.isPublished ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      )}
                      <button onClick={() => navigate(`/question-bank/academic/papers/${p.id}`)} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer" title="View / Print">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button onClick={() => navigate(`/question-bank/academic/builder?id=${p.id}`)} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer" title="Edit">
                        <Pencil className="w-4 h-4" />
                      </button>
                      {isAdmin && (
                        <button onClick={() => handleDelete(p)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t bg-gray-50">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-sm font-medium disabled:opacity-40 hover:bg-white cursor-pointer">
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <span className="text-sm font-bold text-slate-600">Page {page} / {totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-sm font-medium disabled:opacity-40 hover:bg-white cursor-pointer">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AcademicPapersListPage;
