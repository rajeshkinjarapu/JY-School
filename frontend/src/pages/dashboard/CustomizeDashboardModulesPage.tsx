import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  LayoutGrid,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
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
  DEFAULT_DASHBOARD_MODULES,
  MASTER_DASHBOARD_CATALOG,
  PASTEL_BG_PRESETS,
  type DashboardModuleItem,
} from '../../config/dashboardModulesCatalog';
import { DashboardModuleIconVisual } from '../../components/Dashboard/DashboardModuleIconVisual';
import { compressImageToWebp } from '../../utils/compressWebpIcon';

interface CustomizeDashboardModulesPageProps {
  embedded?: boolean;
}

export const CustomizeDashboardModulesPage: React.FC<CustomizeDashboardModulesPageProps> = ({
  embedded = false,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const tenantScope = user?.tenant?.id || user?.tenant?.schoolCode || 'primary';
  const modulesCacheKey = `jy_dashboard_modules_v1_${tenantScope}`;

  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<DashboardModuleItem[]>(() =>
    DEFAULT_DASHBOARD_MODULES.map((m) => ({ ...m }))
  );
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'MAIN' | 'SUB'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [showLivePreview, setShowLivePreview] = useState(false);

  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [uploadingSlug, setUploadingSlug] = useState<string | null>(null);
  const uploadTargetSlugRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res: any = await api.get('/api/settings/dashboard-modules');
        if (!active) return;
        const list = res?.data?.modules;
        if (Array.isArray(list) && list.length > 0) {
          setSelected(list.map((m: DashboardModuleItem) => ({ ...m })));
        } else {
          setSelected(DEFAULT_DASHBOARD_MODULES.map((m) => ({ ...m })));
        }
      } catch {
        if (active) {
          setSelected(DEFAULT_DASHBOARD_MODULES.map((m) => ({ ...m })));
          toast.error('Failed to load saved modules, showing defaults');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [tenantScope]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    MASTER_DASHBOARD_CATALOG.forEach((m) => set.add(m.category));
    return ['ALL', ...Array.from(set)];
  }, []);

  const selectedSlugSet = useMemo(() => new Set(selected.map((s) => s.slug)), [selected]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MASTER_DASHBOARD_CATALOG.filter((item) => {
      if (typeFilter === 'MAIN' && item.isSubModule) return false;
      if (typeFilter === 'SUB' && !item.isSubModule) return false;
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.label} ${item.slug} ${item.link} ${item.category} ${item.subtitle || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [search, typeFilter, categoryFilter]);

  const toggleModule = (item: DashboardModuleItem) => {
    if (selectedSlugSet.has(item.slug)) {
      if (selected.length <= 1) {
        toast.error('At least 1 module must stay on the dashboard');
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
      const temp = copy[index];
      copy[index] = copy[nextIdx];
      copy[nextIdx] = temp;
      return copy;
    });
  };

  const updateSelectedItem = (slug: string, patch: Partial<DashboardModuleItem>) => {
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
      const optimizedFile = await compressImageToWebp(rawFile, 640, 360, 0.85, 'module-card');
      const fd = new FormData();
      fd.append('file', optimizedFile);
      const res: any = await api.post('/api/uploads/document', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res?.data?.url || res?.url || '';
      if (!url) {
        throw new Error('No uploaded icon URL returned');
      }
      updateSelectedItem(targetSlug, { customIconUrl: url });
      toast.success('Custom icon uploaded! Click "Save to Dashboard" to apply.');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to upload icon');
    } finally {
      setUploadingSlug(null);
      uploadTargetSlugRef.current = null;
    }
  };

  const handleSave = async () => {
    if (selected.length === 0) {
      toast.error('Please keep at least 1 module selected');
      return;
    }
    try {
      setSaving(true);
      const res: any = await api.put('/api/settings/dashboard-modules', { modules: selected });
      const savedList: DashboardModuleItem[] = res?.data?.modules || selected;
      try {
        localStorage.setItem(modulesCacheKey, JSON.stringify(savedList));
      } catch { }
      toast.success('Main Dashboard modules saved to database!');
      if (!embedded) {
        navigate('/dashboard');
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save dashboard modules');
    } finally {
      setSaving(false);
    }
  };

  const handleResetToDefault = async () => {
    try {
      setResetting(true);
      await api.delete('/api/settings/dashboard-modules');
      const defaults = DEFAULT_DASHBOARD_MODULES.map((m) => ({ ...m }));
      setSelected(defaults);
      try {
        localStorage.removeItem(modulesCacheKey);
      } catch { }
      toast.success('Reset to default 14 School Modules');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to reset dashboard modules');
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
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-black text-slate-700">
              Main Dashboard Modules ({selected.length} Pinned)
            </span>
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
              Auto WebP Optimized
            </span>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-[10.5px] font-extrabold text-indigo-700">
              Card Image Size: 640 &times; 360 px (16:9)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLivePreview((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-extrabold cursor-pointer transition"
            >
              {showLivePreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showLivePreview ? 'Hide Preview' : 'Live Preview'}</span>
            </button>
            <button
              type="button"
              disabled={resetting || saving}
              onClick={handleResetToDefault}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold cursor-pointer disabled:opacity-50 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{resetting ? 'Resetting...' : 'Reset Default 14'}</span>
            </button>
            <button
              type="button"
              disabled={saving || resetting}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60 transition"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save to Dashboard'}</span>
            </button>
          </div>
        </div>
      ) : (
        <PageHeader
          title="Customize Main Dashboard Modules & Sub-Modules"
          icon={<LayoutGrid className="w-5 h-5" />}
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
                <span>{resetting ? 'Resetting...' : 'Reset Default 14'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold cursor-pointer transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Dashboard</span>
              </button>
              <button
                type="button"
                disabled={saving || resetting}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60 transition"
              >
                {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>{saving ? 'Saving...' : 'Save to Dashboard'}</span>
              </button>
            </div>
          }
        />
      )}

      {/* Optional Collapsible Live 7-Column Dashboard Preview */}
      {showLivePreview && (
        <div className="px-4 py-3 bg-white border-b border-slate-200 shrink-0 max-h-56 overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black text-slate-700 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              Live Main Dashboard Preview ({selected.length} items)
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2.5">
            {selected.map((mod) => {
              const resolvedCustomImg = mod.customIconUrl
                ? getPhotoUrl(mod.customIconUrl) || mod.customIconUrl
                : '';
              if (resolvedCustomImg) {
                return (
                  <div
                    key={`preview-${mod.slug}`}
                    title={mod.label}
                    className={`relative overflow-hidden rounded-2xl border min-h-[82px] ${mod.bg}`}
                  >
                    <img
                      src={resolvedCustomImg}
                      alt={mod.label}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  </div>
                );
              }
              return (
                <div
                  key={`preview-${mod.slug}`}
                  className={`group rounded-2xl border min-h-[82px] px-2 py-2.5 flex flex-col items-center justify-center gap-1 text-center ${mod.bg}`}
                >
                  <DashboardModuleIconVisual
                    slug={mod.slug}
                    image={mod.image}
                    customIconUrl={mod.customIconUrl}
                    label={mod.label}
                    sizeClass="w-10 h-10"
                  />
                  <span className="text-[11.5px] font-extrabold text-slate-800 tracking-tight leading-tight line-clamp-1">
                    {mod.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Full-Height Dual Pane Studio Workspace */}
      <div className="flex-1 min-h-0 p-3 sm:p-4 overflow-hidden">
        <div className="w-full h-full bg-white rounded-2xl border border-slate-200 shadow-xs grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Pane: Master Catalog Picker (7 cols) */}
          <div className="lg:col-span-7 flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/70">
            <div className="p-3.5 sm:p-4 border-b border-slate-200 bg-white space-y-2.5 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search modules & sub-modules (e.g. Birthdays, MCQ, Talent Test, Enroll)..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  {(['ALL', 'MAIN', 'SUB'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTypeFilter(t)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition ${
                        typeFilter === t
                          ? 'bg-white text-indigo-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t === 'ALL' ? 'All' : t === 'MAIN' ? 'Main Modules' : 'Sub-Modules'}
                    </button>
                  ))}
                </div>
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
                    {cat === 'ALL' ? 'All Categories' : cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 sm:p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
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
                          : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-xs'
                      }`}
                    >
                      <DashboardModuleIconVisual
                        slug={item.slug}
                        image={item.image}
                        label={item.label}
                        sizeClass="w-10 h-10"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-black text-slate-900 truncate">
                            {item.label}
                          </span>
                          {item.isSubModule && (
                            <span className="px-1.5 py-0.2 rounded-md bg-violet-100 text-violet-700 text-[9px] font-black shrink-0">
                              SUB
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-slate-500 font-semibold truncate">
                          {item.subtitle || item.link}
                        </p>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition ${
                          isPinned
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-700'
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

          {/* Right Pane: Active Pinned Dashboard Tiles + Custom Icon Upload (5 cols) */}
          <div className="lg:col-span-5 flex flex-col min-h-0 bg-white">
            <div className="px-4 py-3 border-b border-slate-200 bg-[#F8FAFC] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h3 className="text-xs sm:text-sm font-black text-slate-900">
                  Pinned to Main Dashboard ({selected.length})
                </h3>
              </div>
              <span className="text-[11px] font-bold text-indigo-600">
                Upload Image &bull; Rename &bull; Reorder
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
              {selected.map((mod, idx) => {
                const isUploading = uploadingSlug === mod.slug;
                return (
                  <div
                    key={mod.slug}
                    className="p-3 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-[10px] font-black text-slate-400 w-5 text-center shrink-0">
                        {idx + 1}
                      </span>

                      {mod.customIconUrl ? (
                        <div className="w-16 h-10 rounded-xl border border-slate-200 overflow-hidden shrink-0 relative bg-slate-100">
                          <img
                            src={getPhotoUrl(mod.customIconUrl) || mod.customIconUrl}
                            alt={mod.label}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className={`p-1.5 rounded-xl border ${mod.bg || PASTEL_BG_PRESETS[0].bg} shrink-0`}>
                          <DashboardModuleIconVisual
                            slug={mod.slug}
                            image={mod.image}
                            customIconUrl={mod.customIconUrl}
                            label={mod.label}
                            sizeClass="w-9 h-9"
                          />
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
                          title="Move Up"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === selected.length - 1}
                          onClick={() => moveItem(idx, 1)}
                          title="Move Down"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleModule(mod)}
                          title="Remove from Dashboard"
                          className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Icon Upload & Pastel Color Controls */}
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
                          <span>{isUploading ? 'Uploading...' : mod.customIconUrl ? 'Change Image' : 'Upload Image'}</span>
                        </button>

                        <span
                          title="Recommended dimensions to generate custom card image (16:9 aspect ratio)"
                          className="px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600"
                        >
                          640 &times; 360 px
                        </span>

                        {mod.customIconUrl && (
                          <button
                            type="button"
                            onClick={() => updateSelectedItem(mod.slug, { customIconUrl: '' })}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10.5px] font-bold cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {PASTEL_BG_PRESETS.map((preset) => {
                          const isColorActive = mod.bg === preset.bg;
                          return (
                            <button
                              key={preset.key}
                              type="button"
                              title={preset.label}
                              onClick={() => updateSelectedItem(mod.slug, { bg: preset.bg })}
                              className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                                isColorActive ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : 'opacity-75 hover:opacity-100'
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
    </div>
  );
};

export default CustomizeDashboardModulesPage;
