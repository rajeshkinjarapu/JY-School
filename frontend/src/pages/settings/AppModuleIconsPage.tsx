import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { getPhotoUrl } from '../../utils/photo';
import {
  APP_MODULE_CATALOG,
  APP_MODULE_DEFAULTS,
  APP_MODULE_SCOPE_LABELS,
  APP_PASTEL_PRESETS,
  type AppModuleItem,
  type AppModuleScope,
} from '../../config/appModulesCatalog';
import { compressImageToWebp } from '../../utils/compressWebpIcon';

const SCOPES: AppModuleScope[] = ['student', 'teacher', 'admin'];

export const AppModuleIconsPage: React.FC = () => {
  const { user } = useAuth();
  const tenantScope = user?.tenant?.id || user?.tenant?.schoolCode || 'primary';

  const [activeScope, setActiveScope] = useState<AppModuleScope>('student');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [selected, setSelected] = useState<AppModuleItem[]>(() =>
    APP_MODULE_DEFAULTS.student.map((m) => ({ ...m }))
  );
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [uploadingSlug, setUploadingSlug] = useState<string | null>(null);

  const uploadTargetSlugRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res: any = await api.get(`/api/settings/app-modules?scope=${activeScope}`);
        if (!active) return;
        const list = res?.data?.modules;
        if (Array.isArray(list) && list.length > 0) {
          setSelected(list.map((m: AppModuleItem) => ({ ...m })));
        } else {
          setSelected(APP_MODULE_DEFAULTS[activeScope].map((m) => ({ ...m })));
        }
      } catch {
        if (active) {
          setSelected(APP_MODULE_DEFAULTS[activeScope].map((m) => ({ ...m })));
          toast.error('Failed to load saved app modules, showing defaults');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [activeScope, tenantScope]);

  const catalog = APP_MODULE_CATALOG[activeScope];

  const categories = useMemo(() => {
    const set = new Set<string>();
    catalog.forEach((m) => set.add(m.category));
    return ['ALL', ...Array.from(set)];
  }, [catalog]);

  const selectedSlugSet = useMemo(() => new Set(selected.map((s) => s.slug)), [selected]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.label} ${item.slug} ${item.category} ${item.subtitle || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catalog, search, categoryFilter]);

  const toggleModule = (item: AppModuleItem) => {
    if (selectedSlugSet.has(item.slug)) {
      if (selected.length <= 1) {
        toast.error('At least 1 icon must stay on the app home');
        return;
      }
      setSelected((prev) => prev.filter((p) => p.slug !== item.slug));
    } else {
      setSelected((prev) => [...prev, { ...item }]);
    }
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= selected.length) return;
    setSelected((prev) => {
      const copy = [...prev];
      [copy[index], copy[nextIdx]] = [copy[nextIdx], copy[index]];
      return copy;
    });
  };

  const updateSelectedItem = (slug: string, patch: Partial<AppModuleItem>) => {
    setSelected((prev) => prev.map((m) => (m.slug === slug ? { ...m, ...patch } : m)));
  };

  const triggerUploadIcon = (slug: string) => {
    uploadTargetSlugRef.current = slug;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    const targetSlug = uploadTargetSlugRef.current;
    if (!rawFile || !targetSlug) return;

    try {
      setUploadingSlug(targetSlug);
      const optimizedFile = await compressImageToWebp(rawFile, 512, 512, 0.9, 'app-icon');
      const fd = new FormData();
      fd.append('file', optimizedFile);
      const res: any = await api.post('/api/uploads/document', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res?.data?.url || res?.url || '';
      if (!url) throw new Error('No uploaded icon URL returned');
      const nextSelected = selected.map((m) => (m.slug === targetSlug ? { ...m, customIconUrl: url } : m));
      setSelected(nextSelected);
      // Auto-apply immediately so the mobile app picks up the new icon within seconds.
      try {
        await api.put('/api/settings/app-modules', { scope: activeScope, modules: nextSelected });
        toast.success('Icon uploaded & applied to the mobile app!');
      } catch {
        toast('Icon uploaded. Click "Save" to apply.');
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to upload icon');
    } finally {
      setUploadingSlug(null);
      uploadTargetSlugRef.current = null;
    }
  };

  const handleSave = async () => {
    if (selected.length === 0) {
      toast.error('Please keep at least 1 icon selected');
      return;
    }
    try {
      setSaving(true);
      await api.put('/api/settings/app-modules', { scope: activeScope, modules: selected });
      toast.success(`${APP_MODULE_SCOPE_LABELS[activeScope]} icons saved! They will now appear in the mobile app.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save app modules');
    } finally {
      setSaving(false);
    }
  };

  const handleResetToDefault = async () => {
    try {
      setResetting(true);
      await api.delete(`/api/settings/app-modules?scope=${activeScope}`);
      setSelected(APP_MODULE_DEFAULTS[activeScope].map((m) => ({ ...m })));
      toast.success('Reset to default icons');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to reset app modules');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col bg-[#F4F7FC] text-slate-800 overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChosen}
      />

      <PageHeader
        title="Mobile App Module Icons"
        icon={<Smartphone className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLivePreview((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold cursor-pointer transition"
            >
              {showLivePreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showLivePreview ? 'Hide Preview' : 'Live Preview'}</span>
            </button>
            <button
              type="button"
              disabled={resetting || saving}
              onClick={handleResetToDefault}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-rose-500/80 text-white border border-white/25 text-xs font-extrabold cursor-pointer disabled:opacity-50 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{resetting ? 'Resetting...' : 'Reset Default'}</span>
            </button>
            <button
              type="button"
              disabled={saving || resetting}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60 transition"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>
          </div>
        }
      />

      {/* Scope Tabs */}
      <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center gap-2 shrink-0">
        {SCOPES.map((sc) => (
          <button
            key={sc}
            type="button"
            onClick={() => setActiveScope(sc)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer border transition ${
              activeScope === sc
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50'
            }`}
          >
            {APP_MODULE_SCOPE_LABELS[sc]}
          </button>
        ))}
        <span className="ml-auto text-[11px] font-bold text-slate-500">
          {selected.length} icons pinned &bull; custom icon: square 512&times;512 px (PNG/WebP)
        </span>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : (
        <>
          {showLivePreview && (
            <div className="px-4 py-3 bg-white border-b border-slate-200 shrink-0 max-h-56 overflow-y-auto">
              <div className="flex items-center gap-1.5 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span className="text-xs font-black text-slate-700">
                  Live App Home Preview ({selected.length} icons)
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2.5">
                {selected.map((mod) => {
                  const resolved = mod.customIconUrl ? getPhotoUrl(mod.customIconUrl) || mod.customIconUrl : '';
                  return (
                    <div
                      key={`preview-${mod.slug}`}
                      className={`relative overflow-hidden rounded-2xl border min-h-[96px] p-2 flex flex-col items-center justify-center gap-1.5 text-center ${mod.bg || APP_PASTEL_PRESETS[0].bg}`}
                    >
                      {resolved ? (
                        // Matches the app: the uploaded image fills the whole tile (label hidden).
                        <img src={resolved} alt={mod.label} className="absolute inset-0 w-full h-full object-cover" />
                      ) : (
                        <>
                          <div className="w-12 h-12 rounded-xl bg-white/70 flex items-center justify-center">
                            <Sparkles className="w-5 h-5 text-indigo-400" />
                          </div>
                          <span className="text-[11px] font-extrabold text-slate-800 leading-tight line-clamp-2">
                            {mod.label}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex-1 min-h-0 p-3 sm:p-4 overflow-hidden">
            <div className="w-full h-full bg-white rounded-2xl border border-slate-200 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
              {/* Catalog */}
              <div className="lg:col-span-6 flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/70">
                <div className="p-3.5 border-b border-slate-200 bg-white space-y-2.5 shrink-0">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search app modules..."
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer border transition ${
                          categoryFilter === cat
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-indigo-50'
                        }`}
                      >
                        {cat === 'ALL' ? 'All' : cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredCatalog.map((item) => {
                      const isPinned = selectedSlugSet.has(item.slug);
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => toggleModule(item)}
                          className={`group text-left p-2.5 rounded-2xl border transition-all flex items-center gap-2.5 cursor-pointer ${
                            isPinned
                              ? 'bg-indigo-50/80 border-indigo-400 ring-1 ring-indigo-200'
                              : 'bg-white border-slate-200 hover:border-indigo-300'
                          }`}
                        >
                          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.bg}`}>
                            <Sparkles className="w-4 h-4 text-indigo-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-xs font-black text-slate-900 truncate block">{item.label}</span>
                            <p className="text-[10.5px] text-slate-500 font-semibold truncate">
                              {item.subtitle || item.link}
                            </p>
                          </div>
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                              isPinned ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {isPinned ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Pinned list */}
              <div className="lg:col-span-6 flex flex-col min-h-0 bg-white">
                <div className="px-4 py-3 border-b border-slate-200 bg-[#F8FAFC] flex items-center justify-between shrink-0">
                  <h3 className="text-xs sm:text-sm font-black text-slate-900">
                    Pinned on {APP_MODULE_SCOPE_LABELS[activeScope]} ({selected.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelected(APP_MODULE_DEFAULTS[activeScope].map((m) => ({ ...m })))}
                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    Load Defaults
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
                  {selected.map((mod, idx) => {
                    const isUploading = uploadingSlug === mod.slug;
                    const resolved = mod.customIconUrl ? getPhotoUrl(mod.customIconUrl) || mod.customIconUrl : '';
                    return (
                      <div key={mod.slug} className="p-3 rounded-2xl border border-slate-200 bg-white space-y-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="text-[10px] font-black text-slate-400 w-5 text-center shrink-0">
                            {idx + 1}
                          </span>

                          {resolved ? (
                            <div className="w-14 h-14 rounded-xl border border-slate-200 overflow-hidden shrink-0 bg-slate-50 flex items-center justify-center">
                              <img src={resolved} alt={mod.label} className="w-full h-full object-contain p-0.5" />
                            </div>
                          ) : (
                            <div className={`w-14 h-14 rounded-xl border flex items-center justify-center shrink-0 ${mod.bg || APP_PASTEL_PRESETS[0].bg}`}>
                              <Sparkles className="w-5 h-5 text-indigo-500" />
                            </div>
                          )}

                          <div className="flex-1 min-w-0">
                            <input
                              type="text"
                              value={mod.label}
                              maxLength={32}
                              onChange={(e) => updateSelectedItem(mod.slug, { label: e.target.value })}
                              className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs font-black text-slate-900 outline-none focus:border-indigo-500"
                            />
                            <div className="text-[10px] text-slate-400 font-semibold truncate mt-0.5 px-1">
                              {mod.link}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveItem(idx, -1)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === selected.length - 1}
                              onClick={() => moveItem(idx, 1)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleModule(mod)}
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isUploading}
                              onClick={() => triggerUploadIcon(mod.slug)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-extrabold cursor-pointer transition disabled:opacity-60"
                            >
                              {isUploading ? (
                                <RefreshCw className="w-3 h-3 animate-spin" />
                              ) : mod.customIconUrl ? (
                                <Upload className="w-3 h-3" />
                              ) : (
                                <ImagePlus className="w-3 h-3" />
                              )}
                              <span>{isUploading ? 'Uploading...' : mod.customIconUrl ? 'Change Icon' : 'Upload Icon'}</span>
                            </button>
                            {mod.customIconUrl && (
                              <button
                                type="button"
                                onClick={() => updateSelectedItem(mod.slug, { customIconUrl: '' })}
                                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10.5px] font-bold cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                            <span
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-700"
                              title="Square image works best — it fills the whole app tile"
                            >
                              <ImagePlus className="w-3 h-3" />
                              Square 512 &times; 512 px
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            {APP_PASTEL_PRESETS.map((preset) => {
                              const isActive = mod.bg === preset.bg;
                              return (
                                <button
                                  key={preset.key}
                                  type="button"
                                  title={preset.label}
                                  onClick={() => updateSelectedItem(mod.slug, { bg: preset.bg })}
                                  className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                                    isActive ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : 'opacity-75 hover:opacity-100'
                                  }`}
                                  style={{ backgroundColor: preset.swatch }}
                                />
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AppModuleIconsPage;
