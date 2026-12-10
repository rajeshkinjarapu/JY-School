import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Pencil, Layers, RefreshCw, Eye, EyeOff } from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { AcademicPaperPreview, type AcademicPreviewSection } from './AcademicPaperPreview';

interface PaperDetail {
  id: string;
  title: string;
  examType: string;
  totalMarks: number;
  duration: number;
  instructions: string | null;
  isPublished: boolean;
  class?: { name: string; section: string };
  subject?: { name: string };
  sections: AcademicPreviewSection[];
}

const SET_CODES = ['A', 'B', 'C', 'D'];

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
      <div className="min-h-full bg-[#F4F7FC] flex items-center justify-center text-slate-400">Loading paper...</div>
    );
  }

  if (!paper) {
    return (
      <div className="min-h-full bg-[#F4F7FC] flex items-center justify-center text-slate-400">Paper not found</div>
    );
  }

  return (
    <div className="min-h-full bg-[#F4F7FC] pb-12">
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

      <div className="w-full max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        {/* Set / scramble toolbar */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-3 flex flex-wrap items-center gap-3 print:hidden">
          <span className="text-xs font-bold text-slate-600 uppercase">Question Paper Set</span>
          <div className="flex items-center gap-1">
            {SET_CODES.map((c) => (
              <button
                key={c}
                onClick={() => applyScramble(c)}
                disabled={scrambling}
                className={`px-3 py-1.5 rounded-lg text-sm font-bold border-2 cursor-pointer disabled:opacity-50 ${
                  setCode === c ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-gray-200 hover:border-indigo-300'
                }`}
              >
                Set {c}
              </button>
            ))}
          </div>
          {scrambling && <RefreshCw className="w-4 h-4 text-indigo-500 animate-spin" />}
          <div className="ml-auto flex items-center gap-3">
            <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${paper.isPublished ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
              {paper.isPublished ? 'Published' : 'Draft'}
            </span>
            <span className="text-xs text-slate-500">{paper.totalMarks} Marks</span>
            {isAdmin && (
              <button
                onClick={togglePublish}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border-2 cursor-pointer ${
                  paper.isPublished ? 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50' : 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {paper.isPublished ? <><EyeOff className="w-4 h-4" /> Unpublish</> : <><Eye className="w-4 h-4" /> Publish</>}
              </button>
            )}
          </div>
        </div>

        <AcademicPaperPreview
          title={paper.title}
          className={paper.class ? `${paper.class.name} ${paper.class.section}` : undefined}
          subjectName={paper.subject?.name}
          examType={paper.examType}
          totalMarks={paper.totalMarks}
          duration={paper.duration}
          instructions={paper.instructions || ''}
          paperCode={`SET ${setCode}`}
          sections={paper.sections || []}
          showPrintButton
        />
      </div>
    </div>
  );
};

export default AcademicPaperDetailPage;
