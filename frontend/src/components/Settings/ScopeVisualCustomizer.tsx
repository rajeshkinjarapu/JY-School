import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ImagePlus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { getPhotoUrl } from '../../utils/photo';
import { compressImageToWebp } from '../../utils/compressWebpIcon';
import { useGlobalVisuals } from '../../contexts/GlobalVisualsContext';
import {
  getVisualScopeMeta,
  type GlobalVisualItem,
  type VisualScopeId,
} from '../../config/globalVisualsCatalog';

interface ScopeVisualCustomizerProps {
  scope: VisualScopeId;
}

export const ScopeVisualCustomizer: React.FC<ScopeVisualCustomizerProps> = ({ scope }) => {
  const scopeMeta = getVisualScopeMeta(scope);
  const { getScopeMap, saveScopeVisuals, resetScopeVisuals } = useGlobalVisuals();

  const [draftMap, setDraftMap] = useState<Record<string, GlobalVisualItem>>(() => ({
    ...getScopeMap(scope),
  }));
  const [search, setSearch] = useState('');
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const targetKeyRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const serverScopeMap = getScopeMap(scope);
  const serverScopeSignature = useMemo(() => JSON.stringify(serverScopeMap), [serverScopeMap]);

  useEffect(() => {
    setDraftMap({ ...serverScopeMap });
    setSearch('');
  }, [scope, serverScopeSignature]);

  const filteredItems = useMemo(() => {
    if (!scopeMeta) return [];
    const q = search.trim().toLowerCase();
    if (!q) return scopeMeta.items;
    return scopeMeta.items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.sub.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q)
    );
  }, [scopeMeta, search]);

  if (!scopeMeta) return null;

  const customCount = Object.values(draftMap).filter((i) => i.customImageUrl?.trim()).length;

  const triggerUpload = (itemKey: string) => {
    targetKeyRef.current = itemKey;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    const itemKey = targetKeyRef.current;
    if (!rawFile || !itemKey) return;

    try {
      setUploadingKey(itemKey);
      const optimized = await compressImageToWebp(
        rawFile,
        scopeMeta.recommendedWidth,
        scopeMeta.recommendedHeight,
        0.85,
        `${scope}-${itemKey}`
      );
      const fd = new FormData();
      fd.append('file', optimized);
      const res: any = await api.post('/api/uploads/document', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res?.data?.url || res?.url || '';
      if (!url) throw new Error('No URL returned');

      setDraftMap((prev) => ({
        ...prev,
        [itemKey]: {
          key: itemKey,
          customImageUrl: url,
          showBadge: prev[itemKey]?.showBadge ?? false,
          displayMode: scopeMeta.mode,
        },
      }));
      toast.success('Icon uploaded in WebP! Click "Save & Apply" to publish live.');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to upload image');
    } finally {
      setUploadingKey(null);
      targetKeyRef.current = null;
    }
  };

  const handleResetSingle = (itemKey: string) => {
    setDraftMap((prev) => {
      const next = { ...prev };
      delete next[itemKey];
      return next;
    });
  };

  const handleSaveAll = async () => {
    try {
      setSaving(true);
      const list = Object.values(draftMap).filter((item) => item.customImageUrl?.trim());
      await saveScopeVisuals(scope, list);
      toast.success(`${scopeMeta.title} saved and applied live!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save customizations');
    } finally {
      setSaving(false);
    }
  };

  const handleResetAll = async () => {
    try {
      setResetting(true);
      await resetScopeVisuals(scope);
      setDraftMap({});
      toast.success(`All ${scopeMeta.title} reset to crisp defaults`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to reset visuals');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F7FC] text-slate-800 overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChosen}
      />

      {/* Sticky Sub-Toolbar */}
      <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-black text-slate-700">
            {scopeMeta.title} ({customCount} / {scopeMeta.items.length} Custom)
          </span>
          <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
            Auto WebP Optimized
          </span>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-[10.5px] font-extrabold text-indigo-700">
            Size: {scopeMeta.sizeLabel} ({scopeMeta.aspectLabel})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {scopeMeta.items.length > 6 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 w-44 outline-none focus:border-indigo-500"
              />
            </div>
          )}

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
            onClick={handleSaveAll}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60 transition"
          >
            {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saving ? 'Saving...' : 'Save & Apply'}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Workspace */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
        <div className="bg-white rounded-2xl border border-indigo-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-black text-slate-900">
                {scopeMeta.title} — Global Live Customization
              </p>
              <p className="text-[11px] font-semibold text-slate-500">
                {scopeMeta.description} Recommended size: <strong>{scopeMeta.sizeLabel}</strong> ({scopeMeta.aspectLabel}).
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-black">
            {customCount} / {scopeMeta.items.length} Active
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredItems.map((meta, idx) => {
            const entry = draftMap[meta.key];
            const customUrl = entry?.customImageUrl
              ? getPhotoUrl(entry.customImageUrl) || entry.customImageUrl
              : '';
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
                      Custom
                    </span>
                  )}
                </div>

                {/* Preview Stage: Sidebar Pill, Icon Card, or Full-Card */}
                {scope === 'sidebar' ? (
                  <div className="rounded-xl bg-gradient-to-r from-[#0E2666] via-[#0B1F54] to-[#081742] p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg shrink-0 overflow-hidden flex items-center justify-center ${
                          customUrl ? 'bg-transparent' : 'bg-white/15 text-white font-black text-xs'
                        }`}
                      >
                        {customUrl ? (
                          <img
                            src={customUrl}
                            alt={meta.label}
                            decoding="async"
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          meta.label.slice(0, 2).toUpperCase()
                        )}
                      </span>
                      <span className="text-xs font-bold text-white truncate">{meta.label}</span>
                    </div>

                    {customUrl ? (
                      <img
                        src={customUrl}
                        alt={meta.label}
                        decoding="async"
                        className="w-11 h-11 rounded-xl object-cover border border-white/25 bg-white/10 shrink-0"
                      />
                    ) : (
                      <span className="text-[10px] font-bold text-blue-200/80 shrink-0">
                        Default Icon
                      </span>
                    )}
                  </div>
                ) : scopeMeta.mode === 'icon-only' ? (
                  <div
                    className={`rounded-2xl border border-slate-200 bg-gradient-to-br ${meta.bgGradient} p-4 flex items-center gap-3`}
                  >
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden border border-white shadow-xs"
                      style={{ backgroundColor: customUrl ? '#ffffff' : meta.accentColor }}
                    >
                      {customUrl ? (
                        <img
                          src={customUrl}
                          alt={meta.label}
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-white font-black text-sm">{idx + 1}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-black text-slate-900 truncate">{meta.label}</div>
                      <div className="text-[10.5px] font-semibold text-slate-600 truncate">{meta.sub}</div>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`relative overflow-hidden rounded-[18px] min-h-[144px] border border-slate-200 bg-gradient-to-br ${meta.bgGradient} flex flex-col justify-between p-4`}
                  >
                    {customUrl ? (
                      <img
                        src={customUrl}
                        alt={meta.label}
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    ) : (
                      <>
                        <div className="flex items-start justify-between">
                          <span
                            className="w-9 h-9 rounded-xl text-white flex items-center justify-center shadow-sm text-xs font-black"
                            style={{ backgroundColor: meta.accentColor }}
                          >
                            {idx + 1}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase bg-white/90 text-slate-600 border border-white">
                            Default
                          </span>
                        </div>
                        <div>
                          <div className="text-sm font-black text-slate-900">{meta.label}</div>
                          <div className="text-[11px] font-bold text-slate-600 truncate">{meta.sub}</div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Upload Controls + Exact Dimension Badge */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-100">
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
                      <span>{isUploading ? 'Uploading...' : customUrl ? 'Change Icon' : 'Upload Icon'}</span>
                    </button>

                    <span
                      title={`Recommended size to generate image cleanly (${scopeMeta.aspectLabel})`}
                      className="inline-flex items-center px-2 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[10.5px] font-bold text-slate-600"
                    >
                      {scopeMeta.sizeLabel}
                    </span>
                  </div>

                  {customUrl && (
                    <button
                      type="button"
                      onClick={() => handleResetSingle(meta.key)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 text-xs font-bold cursor-pointer transition"
                    >
                      Reset
                    </button>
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
