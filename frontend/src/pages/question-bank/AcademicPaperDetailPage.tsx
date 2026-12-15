import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft, Pencil, Layers, RefreshCw, Eye, EyeOff,
  FileText, GraduationCap, BookOpen, Clock, Award, ListTree, Shuffle,
} from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { AcademicPaperPreview, type AcademicPreviewSection } from './AcademicPaperPreview';
import type { PaperMetaPayload } from './boardSlotTypes';

interface PaperDetail {
  id: string;
  title: string;
  examType: string;
  totalMarks: number;
  duration: number;
  instructions: string | null;
  paperMetaJson?: string | null;
  isPublished: boolean;
  class?: { name: string; section: string };
  subject?: { name: string };
  sections: AcademicPreviewSection[];
}

const SET_CODES = ['A', 'B', 'C', 'D'];

const formatDuration = (minutes: number): string => {
  if (!minutes || minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h} Hr ${m} Min`;
  if (h) return `${h} Hours`;
  return `${m} Min`;
};

const prettyExam = (t: string) => (t || '').replace(/_/g, ' ');

const InfoRow: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode }> = ({ icon, label, value }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
      {icon}
      {label}
    </span>
    <span className="text-sm font-bold text-slate-800 text-right truncate max-w-[62%]">{value}</span>
  </div>
);

export const AcademicPaperDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const [paper, setPaper] = useState<PaperDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [setCode, setSetCode] = useState('A');
  const [scrambling, setScrambling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get(`/api/academic-question-bank/papers/${id}`);
      const data = res.data?.data ?? res.data;
      setPaper(data);
      setSetCode('A');
    } catch (e: any) {
      alert('Failed to load paper: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { if (id) load(); }, [id, load]);

  const applyScramble = async (code: string) => {
    setScrambling(true);
    try {
      const res: any = await api.get(`/api/academic-question-bank/papers/${id}/scramble?set=${code}`);
      const data = res.data?.data ?? res.data;
      setPaper(data);
      setSetCode(code);
    } catch (e: any) {
      alert('Scramble failed: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setScrambling(false);
    }
  };

  const togglePublish = async () => {
    if (!paper) return;
    try {
      const res: any = await api.put(`/api/academic-question-bank/papers/${id}/publish`, { publish: !paper.isPublished });
      const data = res.data?.data ?? res.data;
      setPaper((prev) => (prev ? { ...prev, isPublished: data?.isPublished ?? !prev.isPublished } : prev));
    } catch (e: any) {
      alert('Publish failed: ' + (e?.response?.data?.message ?? e.message));
    }
  };

  if (loading) {
    return (
      <div className="h-full bg-slate-50 flex items-center justify-center text-slate-400 gap-2">
        <RefreshCw className="w-4 h-4 animate-spin" /> Loading paper...
      </div>
    );
  }

  if (!paper) {
    return (
      <div className="h-full bg-slate-50 flex items-center justify-center text-slate-400">Paper not found</div>
    );
  }

  const classLabel = paper.class ? paper.class.name : '—';
  const parsedPaperMeta: PaperMetaPayload | null = (() => {
    if (!paper.paperMetaJson) return null;
    try {
      return JSON.parse(paper.paperMetaJson) as PaperMetaPayload;
    } catch {
      return null;
    }
  })();
  const sectionCount = parsedPaperMeta?.templateSections?.length ?? paper.sections?.length ?? 0;

  return (
    <div className="h-full bg-slate-100 flex flex-col overflow-hidden">
      <PageHeader
        title={paper.title}
        icon={<Layers className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(`/question-bank/academic/builder?id=${paper.id}`)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-sm font-bold shadow-md cursor-pointer"
            >
              <Pencil className="w-4 h-4" /> Edit
            </button>
            <button
              onClick={() => navigate('/question-bank/academic')}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 text-white hover:bg-white/20 text-sm font-bold cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Bank
            </button>
          </div>
        }
      />

      <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden w-full max-w-[1500px] mx-auto px-3 sm:px-6 py-4">
        <div className="lg:h-full lg:min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-4">

          {/* Paper preview */}
          <div className="lg:h-full lg:min-h-0 lg:overflow-y-auto lg:pr-1">
            <AcademicPaperPreview
              title={paper.title}
              className={paper.class ? paper.class.name : undefined}
              subjectName={paper.subject?.name}
              examType={paper.examType}
              totalMarks={paper.totalMarks}
              duration={paper.duration}
              instructions={paper.instructions || ''}
              paperCode={`SET ${setCode}`}
              sections={paper.sections || []}
              paperMeta={parsedPaperMeta}
              showPrintButton
            />
          </div>

          {/* Control sidebar */}
          <aside className="lg:h-full lg:min-h-0 lg:overflow-y-auto space-y-3 print:hidden">

            {/* Paper details */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-indigo-500 via-blue-500 to-indigo-500" />
              <header className="flex items-center gap-3 px-4 py-2.5 border-b border-slate-100">
                <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-black text-slate-800">Paper Details</h2>
                  <p className="text-[11px] text-slate-400">Overview of this paper</p>
                </div>
              </header>
              <div className="p-4 space-y-2.5">
                <InfoRow icon={<GraduationCap className="w-3.5 h-3.5" />} label="Class" value={classLabel} />
                <InfoRow icon={<BookOpen className="w-3.5 h-3.5" />} label="Subject" value={paper.subject?.name || '—'} />
                <InfoRow icon={<Layers className="w-3.5 h-3.5" />} label="Exam Type" value={prettyExam(paper.examType)} />
                <InfoRow icon={<ListTree className="w-3.5 h-3.5" />} label="Sections" value={`${sectionCount}`} />
                <InfoRow icon={<Clock className="w-3.5 h-3.5" />} label="Duration" value={formatDuration(paper.duration)} />
                <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-slate-100">
                  <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    <Award className="w-3.5 h-3.5" /> Total Marks
                  </span>
                  <span className="text-lg font-black text-indigo-700 leading-none">{paper.totalMarks}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Status</span>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${paper.isPublished ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                    {paper.isPublished ? 'Published' : 'Draft'}
                  </span>
                </div>
                {isAdmin && (
                  <button
                    onClick={togglePublish}
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border-2 cursor-pointer transition-all ${
                      paper.isPublished
                        ? 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50'
                        : 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    {paper.isPublished ? <><EyeOff className="w-4 h-4" /> Unpublish</> : <><Eye className="w-4 h-4" /> Publish</>}
                  </button>
                )}
              </div>
            </section>

            {/* Question paper sets */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm">
              <header className="flex items-center gap-3 px-4 py-2.5 border-b border-slate-100">
                <span className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                  <Shuffle className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-black text-slate-800">Question Paper Set</h2>
                  <p className="text-[11px] text-slate-400">Shuffled order per set</p>
                </div>
                {scrambling && <RefreshCw className="w-4 h-4 text-indigo-500 animate-spin ml-auto shrink-0" />}
              </header>
              <div className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {SET_CODES.map((c) => (
                    <button
                      key={c}
                      onClick={() => applyScramble(c)}
                      disabled={scrambling}
                      className={`px-3 py-2 rounded-xl text-sm font-bold border-2 transition-all cursor-pointer disabled:opacity-50 ${
                        setCode === c
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/60'
                      }`}
                    >
                      Set {c}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-400">Each set reshuffles the questions and marks it with its own paper code.</p>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default AcademicPaperDetailPage;
