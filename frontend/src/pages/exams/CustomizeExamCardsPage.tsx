import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  LayoutGrid,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { getPhotoUrl } from '../../utils/photo';
import {
  EXAM_HUB_CARDS_META,
  type ExamHubCardCustomItem,
} from '../../config/examHubCardsCatalog';
import { compressImageToWebp } from '../../utils/compressWebpIcon';

interface CustomizeExamCardsPageProps {
  embedded?: boolean;
}

export const CustomizeExamCardsPage: React.FC<CustomizeExamCardsPageProps> = ({
  embedded = false,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const tenantScope = user?.tenant?.id || user?.tenant?.schoolCode || 'primary';
  const cacheKey = `jy_exam_hub_cards_v1_${tenantScope}`;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [cardsMap, setCardsMap] = useState<Record<string, ExamHubCardCustomItem>>({});

  const targetKeyRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res: any = await api.get('/api/settings/exam-cards');
        if (!active) return;
        const list = res?.data?.cards;
        const map: Record<string, ExamHubCardCustomItem> = {};
        if (Array.isArray(list)) {
          list.forEach((item: any) => {
            if (item && typeof item.key === 'string') {
              map[item.key] = {
                key: item.key,
                customImageUrl: typeof item.customImageUrl === 'string' ? item.customImageUrl : '',
                showBadge: Boolean(item.showBadge),
              };
            }
          });
        }
        setCardsMap(map);
      } catch {
        if (active) toast.error('Failed to load saved card customizations');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [tenantScope]);

  const triggerUpload = (cardKey: string) => {
    targetKeyRef.current = cardKey;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    const cardKey = targetKeyRef.current;
    if (!rawFile || !cardKey) return;

    try {
      setUploadingKey(cardKey);
      const optimized = await compressImageToWebp(rawFile, 900, 440, 0.85, 'exam-card');
      const fd = new FormData();
      fd.append('file', optimized);
      const res: any = await api.post('/api/uploads/document', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res?.data?.url || res?.url || '';
      if (!url) throw new Error('No URL returned');
      setCardsMap((prev) => ({
        ...prev,
        [cardKey]: {
          key: cardKey,
          customImageUrl: url,
          showBadge: prev[cardKey]?.showBadge ?? false,
        },
      }));
      toast.success('Full-card image uploaded! Click "Save & Apply" to publish.');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to upload card image');
    } finally {
      setUploadingKey(null);
      targetKeyRef.current = null;
    }
  };

  const handleResetCard = (cardKey: string) => {
    setCardsMap((prev) => {
      const next = { ...prev };
      delete next[cardKey];
      return next;
    });
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const list = Object.values(cardsMap).filter((c) => c.customImageUrl.trim() !== '');
      await api.put('/api/settings/exam-cards', { cards: list });
      try {
        localStorage.setItem(cacheKey, JSON.stringify(list));
      } catch { }
      toast.success('Examination Hub card designs saved to database!');
      if (!embedded) {
        navigate('/exams');
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save card designs');
    } finally {
      setSaving(false);
    }
  };

  const handleResetAll = async () => {
    try {
      setResetting(true);
      await api.delete('/api/settings/exam-cards');
      setCardsMap({});
      try {
        localStorage.removeItem(cacheKey);
      } catch { }
      toast.success('All 9 Examination Hub cards reset to clean defaults');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to reset cards');
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[calc(100vh-64px)] flex items-center justify-center bg-[#F4F7FC]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div
      className={
        embedded
          ? 'flex-1 min-h-0 flex flex-col bg-[#F4F7FC] text-slate-800 overflow-hidden'
          : 'h-[calc(100vh-64px)] flex flex-col bg-[#F4F7FC] text-slate-800 overflow-hidden'
      }
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChosen}
      />

      {embedded ? (
        <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-slate-700">
              Examination Hub Cards ({Object.values(cardsMap).filter((c) => c.customImageUrl).length} / {EXAM_HUB_CARDS_META.length} Custom)
            </span>
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
              Auto WebP Optimized
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={resetting || saving}
              onClick={handleResetAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold cursor-pointer disabled:opacity-50 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{resetting ? 'Resetting...' : 'Reset All Default'}</span>
            </button>
            <button
              type="button"
              disabled={saving || resetting}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60 transition"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save & Apply'}</span>
            </button>
          </div>
        </div>
      ) : (
        <PageHeader
          title="Customize Examination Hub Cards"
          icon={<LayoutGrid className="w-5 h-5" />}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={resetting || saving}
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-rose-500/80 text-white border border-white/25 text-xs font-extrabold cursor-pointer disabled:opacity-50 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{resetting ? 'Resetting...' : 'Reset All Default'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/exams')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold cursor-pointer transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Examination Hub</span>
              </button>
              <button
                type="button"
                disabled={saving || resetting}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60 transition"
              >
                {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>{saving ? 'Saving...' : 'Save & Apply'}</span>
              </button>
            </div>
          }
        />
      )}

      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
        {/* Helpful Size & Behavior Banner */}
        <div className="bg-white rounded-2xl border border-indigo-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-black text-slate-900">
                Full-Card Design Upload (No Text Overlay)
              </p>
              <p className="text-[11px] font-semibold text-slate-500">
                Upload a custom image matching card proportions (Recommended: <strong>720 &times; 340 px</strong>, PNG/JPG/WebP). It fills the entire card cleanly without overlapping text.
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-black">
            {Object.values(cardsMap).filter((c) => c.customImageUrl).length} / {EXAM_HUB_CARDS_META.length} Custom Cards
          </span>
        </div>

        {/* 3x3 Cards Studio Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {EXAM_HUB_CARDS_META.map((meta, idx) => {
            const custom = cardsMap[meta.key];
            const customUrl = custom?.customImageUrl
              ? getPhotoUrl(custom.customImageUrl) || custom.customImageUrl
              : '';
            const showBadge = custom?.showBadge ?? false;
            const isUploading = uploadingKey === meta.key;

            return (
              <div
                key={meta.key}
                className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-black flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-black text-slate-900 truncate">{meta.label}</h3>
                      <p className="text-[10.5px] font-semibold text-slate-500 truncate">{meta.sub}</p>
                    </div>
                  </div>
                  {customUrl && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black shrink-0">
                      Custom Active
                    </span>
                  )}
                </div>

                {/* Live Card Preview */}
                <div
                  className={`relative overflow-hidden rounded-[20px] min-h-[154px] border flex flex-col justify-between p-4 ${meta.bgGradient} ${meta.borderClass}`}
                >
                  {customUrl ? (
                    <>
                      <img
                        src={customUrl}
                        alt={meta.label}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      {showBadge && (
                        <div className="relative z-10 flex justify-end items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/95 text-slate-800 border border-white shadow-xs">
                            {meta.badgeText}
                          </span>
                          <span className="w-7 h-7 rounded-full bg-white/95 text-slate-700 flex items-center justify-center shadow-xs">
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex items-start justify-between">
                        <span
                          className="w-9 h-9 rounded-xl text-white flex items-center justify-center shadow-sm text-xs font-black"
                          style={{ backgroundColor: meta.accentColor }}
                        >
                          {idx + 1}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-white/90 text-slate-700 border border-white shadow-2xs">
                          {meta.badgeText}
                        </span>
                      </div>
                      <div>
                        <div className="text-sm font-black text-slate-900">{meta.label}</div>
                        <div className="text-[11px] font-bold text-slate-600 truncate">{meta.sub}</div>
                      </div>
                    </>
                  )}
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => triggerUpload(meta.key)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60 transition"
                    >
                      {isUploading ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : customUrl ? (
                        <Upload className="w-3.5 h-3.5" />
                      ) : (
                        <ImagePlus className="w-3.5 h-3.5" />
                      )}
                      <span>{isUploading ? 'Uploading...' : customUrl ? 'Change Image' : 'Upload Full Image'}</span>
                    </button>
                    <span
                      title="Recommended dimensions to generate image cleanly for this card"
                      className="inline-flex items-center px-2 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[10.5px] font-bold text-slate-600"
                    >
                      720 &times; 340 px
                    </span>
                    {customUrl && (
                      <button
                        type="button"
                        onClick={() => handleResetCard(meta.key)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 text-xs font-bold cursor-pointer transition"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  {customUrl && (
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showBadge}
                        onChange={(e) =>
                          setCardsMap((prev) => ({
                            ...prev,
                            [meta.key]: {
                              key: meta.key,
                              customImageUrl: prev[meta.key]?.customImageUrl || '',
                              showBadge: e.target.checked,
                            },
                          }))
                        }
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      <span>Show Badge</span>
                    </label>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CustomizeExamCardsPage;
