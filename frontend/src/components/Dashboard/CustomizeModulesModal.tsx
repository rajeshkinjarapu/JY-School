import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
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
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import {
  DEFAULT_DASHBOARD_MODULES,
  MASTER_DASHBOARD_CATALOG,
  PASTEL_BG_PRESETS,
  type DashboardModuleItem,
} from '../../config/dashboardModulesCatalog';
import { DashboardModuleIconVisual } from './DashboardModuleIconVisual';

interface CustomizeModulesModalProps {
  open: boolean;
  onClose: () => void;
  currentModules: DashboardModuleItem[];
  onSaved: (nextModules: DashboardModuleItem[]) => void;
}

const resizeIconToPngFile = async (file: File): Promise<File> => {
  try {
    const objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = objectUrl;
    });
    URL.revokeObjectURL(objectUrl);

    const size = 160;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    const scale = Math.min(size / (img.naturalWidth || size), size / (img.naturalHeight || size));
    const w = Math.max(1, Math.round((img.naturalWidth || size) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || size) * scale));
    const x = Math.round((size - w) / 2);
    const y = Math.round((size - h) / 2);

    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(img, x, y, w, h);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png', 0.92)
    );
    if (!blob) return file;
    const cleanBase = (file.name || 'module-icon').replace(/\.[^.]+$/, '');
    return new File([blob], `${cleanBase}.png`, { type: 'image/png' });
  } catch {
    return file;
  }
};

export const CustomizeModulesModal: React.FC<CustomizeModulesModalProps> = ({
  open,
  onClose,
  currentModules,
  onSaved,
}) => {
  const [selected, setSelected] = useState<DashboardModuleItem[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'MAIN' | 'SUB'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [uploadingSlug, setUploadingSlug] = useState<string | null>(null);
  const uploadTargetSlugRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelected(currentModules.map((m) => ({ ...m })));
    setSearch('');
    setTypeFilter('ALL');
    setCategoryFilter('ALL');
  }, [open, currentModules]);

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
      const optimizedFile = await resizeIconToPngFile(rawFile);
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
      toast.success('Custom icon uploaded! Click Save to apply on Dashboard.');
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
      toast.success('Main Dashboard modules saved to database!');
      onSaved(savedList);
      onClose();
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
      onSaved(defaults);
      toast.success('Reset to default 14 School Modules');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to reset dashboard modules');
    } finally {
      setResetting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChosen}
      />

      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden">
        {/* Studio Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0E2666] via-[#1D4ED8] to-[#4F46E5] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <LayoutGrid className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black truncate">
                Customize Main Dashboard Modules &amp; Sub-Modules
              </h2>
              <p className="text-[11px] sm:text-xs text-blue-100 font-semibold truncate">
                Pin any Module or Sub-Module, upload custom icons, customize colors, reorder &amp; save to school database
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dual Pane Studio Content */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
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
                    placeholder="Search modules, sub-modules (e.g. Birthdays, MCQ, Talent Test)..."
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
                      {t === 'ALL' ? 'All' : t === 'MAIN' ? 'Main' : 'Sub-Modules'}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredCatalog.map((item) => {
                  const isPinned = selectedSlugSet.has(item.slug);
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => toggleModule(item)}
                      className={`group text-left p-2.5 rounded-2xl border transition-all flex items-center gap-3 cursor-pointer ${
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
                        <div className="flex items-center gap-1.5">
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
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition ${
                          isPinned
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-700'
                        }`}
                      >
                        {isPinned ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Pane: Active Pinned Dashboard Tiles + Icon Upload (5 cols) */}
          <div className="lg:col-span-5 flex flex-col min-h-0 bg-white">
            <div className="px-4 py-3 border-b border-slate-200 bg-[#F8FAFC] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h3 className="text-xs sm:text-sm font-black text-slate-900">
                  Active Dashboard Modules ({selected.length})
                </h3>
              </div>
              <span className="text-[10.5px] font-bold text-slate-500">7 per row grid</span>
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

                      <div className={`p-1.5 rounded-xl border ${mod.bg || PASTEL_BG_PRESETS[0].bg} shrink-0`}>
                        <DashboardModuleIconVisual
                          slug={mod.slug}
                          image={mod.image}
                          customIconUrl={mod.customIconUrl}
                          label={mod.label}
                          sizeClass="w-9 h-9"
                        />
                      </div>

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
                      <div className="flex items-center gap-1.5">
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
                            Reset Icon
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

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            disabled={resetting || saving}
            onClick={handleResetToDefault}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-700 hover:text-rose-700 text-xs font-extrabold cursor-pointer disabled:opacity-50 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{resetting ? 'Resetting...' : 'Reset to Default 14'}</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving || resetting}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B63CE] to-[#4F46E5] hover:opacity-95 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60 transition"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save to Dashboard'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
