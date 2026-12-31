import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  BookOpen,
  Bus,
  CalendarDays,
  Check,
  CreditCard,
  Crown,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  IdCard,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  LayoutGrid,
  Megaphone,
  MessageSquare,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Save,
  School,
  Search,
  Settings2,
  Shield,
  Smartphone,
  Sparkles,
  Trophy,
  Upload,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  Wallet,
  Trash2,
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

const SCOPES: Array<{
  id: AppModuleScope;
  label: string;
  desc: string;
  icon: React.ElementType;
  accent: string;
}> = [
  { id: 'student', label: 'Student App', desc: 'Parents & students home', icon: GraduationCap, accent: 'from-blue-600 to-indigo-600' },
  { id: 'teacher', label: 'Teacher App', desc: 'Faculty daily workspace', icon: UserCheck, accent: 'from-emerald-600 to-teal-600' },
  { id: 'admin', label: 'Admin App', desc: 'School admin home', icon: Shield, accent: 'from-violet-600 to-purple-600' },
  { id: 'super_admin', label: 'Super Admin App', desc: 'Executive control home', icon: Crown, accent: 'from-amber-500 to-orange-600' },
];

function getModuleVisualIcon(slug: string): React.ElementType {
  switch (slug) {
    case 'students':
    case 'my-students':
      return Users;
    case 'teachers':
      return UserCog;
    case 'classes':
    case 'my-classes':
      return School;
    case 'admissions':
      return UserPlus;
    case 'collect-fee':
    case 'pay-fee':
    case 'fees':
      return Wallet;
    case 'transactions':
      return Receipt;
    case 'salary':
      return CreditCard;
    case 'results':
      return Trophy;
    case 'progress-card':
      return FileSpreadsheet;
    case 'staff-attendance':
    case 'attendance':
    case 'mark-attendance':
      return BadgeCheck;
    case 'homework':
    case 'assignment':
    case 'syllabus':
      return BookOpen;
    case 'exams':
    case 'marks-entry':
    case 'question-papers':
    case 'talent-test':
      return FileText;
    case 'timetable':
      return CalendarDays;
    case 'transport':
      return Bus;
    case 'announcements':
    case 'notices':
      return Megaphone;
    case 'messages':
    case 'message-teacher':
      return MessageSquare;
    case 'gallery':
      return ImageIcon;
    case 'id-card':
      return IdCard;
    case 'payment-settings':
    case 'app-installs':
      return Settings2;
    case 'reports':
      return Layers;
    default:
      return LayoutGrid;
  }
}

function resolveDefaultAppIcon(image?: string): string {
  if (!image) return '';
  if (image.startsWith('http') || image.startsWith('data:')) return image;
  const encoded = image.split('/').map((s) => encodeURIComponent(s)).join('/');
  return getPhotoUrl(`/${encoded}`) || `/${encoded}`;
}

export const AppModuleIconsPage: React.FC = () => {
  const { user } = useAuth();
  const tenantScope = user?.tenant?.id || user?.tenant?.schoolCode || 'primary';

  const [activeScope, setActiveScope] = useState<AppModuleScope>('student');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [selected, setSelected] = useState<AppModuleItem[]>(() =>
    APP_MODULE_DEFAULTS.student.map((m) => ({ ...m }))
  );
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [uploadingSlug, setUploadingSlug] = useState<string | null>(null);
  const [dragOverSlug, setDragOverSlug] = useState<string | null>(null);

  const selectedRef = useRef<AppModuleItem[]>(selected);
  selectedRef.current = selected;

  const uploadTargetSlugRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    setSearch('');
    setCategoryFilter('ALL');
    setDirty(false);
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
          toast.error('Failed to load saved modules — showing defaults');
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

  const markAndSet = (updater: (prev: AppModuleItem[]) => AppModuleItem[]) => {
    setDirty(true);
    setSelected(updater);
  };

  const toggleModule = (item: AppModuleItem) => {
    if (selectedSlugSet.has(item.slug)) {
      if (selected.length <= 1) {
        toast.error('At least 1 icon must stay pinned');
        return;
      }
      markAndSet((prev) => prev.filter((p) => p.slug !== item.slug));
    } else {
      if (selected.length >= 9) {
        toast('Tip: Home screen fits 9 icons cleanly on one screen (3×3)', { icon: '📱' });
      }
      markAndSet((prev) => [...prev, { ...item }]);
    }
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= selected.length) return;
    markAndSet((prev) => {
      const copy = [...prev];
      [copy[index], copy[nextIdx]] = [copy[nextIdx], copy[index]];
      return copy;
    });
  };

  const updateSelectedItem = (slug: string, patch: Partial<AppModuleItem>) => {
    markAndSet((prev) => prev.map((m) => (m.slug === slug ? { ...m, ...patch } : m)));
  };

  const uploadIconFileForSlug = async (rawFile: File, targetSlug: string) => {
    if (!rawFile.type.startsWith('image/')) {
      toast.error('Please select a PNG, JPG, or WebP image file');
      return;
    }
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

      // Race-free update using latest selectedRef!
      const nextSelected = selectedRef.current.map((m) =>
        m.slug === targetSlug ? { ...m, customIconUrl: url } : m
      );
      selectedRef.current = nextSelected;
      setSelected(nextSelected);

      try {
        await api.put('/api/settings/app-modules', { scope: activeScope, modules: nextSelected });
        setDirty(false);
        toast.success('Icon uploaded & synced live to the mobile app!');
      } catch {
        setDirty(true);
        toast('Icon uploaded. Click "Save Changes" to apply.');
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to upload icon');
    } finally {
      setUploadingSlug(null);
      uploadTargetSlugRef.current = null;
    }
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
    await uploadIconFileForSlug(rawFile, targetSlug);
  };

  const handleSave = async () => {
    if (selected.length === 0) {
      toast.error('Please keep at least 1 icon selected');
      return;
    }
    try {
      setSaving(true);
      await api.put('/api/settings/app-modules', { scope: activeScope, modules: selected });
      setDirty(false);
      toast.success(`${APP_MODULE_SCOPE_LABELS[activeScope]} saved! Live on mobile apps.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save app modules');
    } finally {
      setSaving(false);
    }
  };

  const handleResetToDefault = async () => {
    if (!window.confirm(`Reset ${APP_MODULE_SCOPE_LABELS[activeScope]} back to default 9 icons?`)) return;
    try {
      setResetting(true);
      await api.delete(`/api/settings/app-modules?scope=${activeScope}`);
      setSelected(APP_MODULE_DEFAULTS[activeScope].map((m) => ({ ...m })));
      setDirty(false);
      toast.success(`${APP_MODULE_SCOPE_LABELS[activeScope]} reset to defaults!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to reset app modules');
    } finally {
      setResetting(false);
    }
  };

  const activeScopeMeta = SCOPES.find((s) => s.id === activeScope)!;
  const previewModules = selected.slice(0, 9);

  return (
    <div className="min-h-[calc(100vh-64px)] lg:h-[calc(100vh-64px)] flex flex-col bg-[#F1F5F9] text-slate-800 lg:overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChosen}
      />

      <PageHeader
        title="App Module Icon Studio"
        icon={<Smartphone className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {dirty && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-100 text-[11px] font-black tracking-wide">
                <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse" />
                Unsaved Changes
              </span>
            )}
            <button
              type="button"
              disabled={resetting || saving}
              onClick={handleResetToDefault}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-rose-500/85 text-white border border-white/25 text-xs font-extrabold cursor-pointer disabled:opacity-50 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{resetting ? 'Resetting...' : 'Reset Default'}</span>
            </button>
            <button
              type="button"
              disabled={saving || resetting}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-md shadow-emerald-900/20 cursor-pointer disabled:opacity-60 transition"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        }
      />

      {/* Premium 4-Role Scope Switcher Bar */}
      <div className="px-4 py-3 bg-white border-b border-slate-200/90 shrink-0">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {SCOPES.map((sc) => {
            const Icon = sc.icon;
            const isActive = activeScope === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => setActiveScope(sc.id)}
                className={`group flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#0A1638] to-[#1E3A8A] border-[#0E2666] text-white shadow-md shadow-indigo-900/15'
                    : 'bg-[#F8FAFC] border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-white'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition ${
                    isActive
                      ? `bg-gradient-to-br ${sc.accent} text-white shadow-sm`
                      : 'bg-white border border-slate-200 text-slate-600 group-hover:text-indigo-600'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black truncate">{sc.label}</div>
                  <div className={`text-[10.5px] font-medium truncate ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                    {sc.desc}
                  </div>
                </div>
                {isActive && (
                  <span className="px-2 py-0.5 rounded-full bg-white/15 text-amber-300 text-[10px] font-black shrink-0">
                    {selected.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : (
        <div className="flex-1 min-h-0 p-3 sm:p-4 grid grid-cols-1 xl:grid-cols-12 gap-4 lg:overflow-hidden">
          {/* COLUMN 1 — MODULE LIBRARY */}
          <div className="xl:col-span-4 flex flex-col min-h-[420px] xl:min-h-0 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-3.5 border-b border-slate-200 bg-gradient-to-b from-white to-[#F8FAFC] space-y-2.5 shrink-0">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <LayoutGrid className="w-3.5 h-3.5 text-indigo-600" />
                  Module Library
                </h3>
                <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {filteredCatalog.length} items
                </span>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search module name or category..."
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold whitespace-nowrap cursor-pointer border transition ${
                      categoryFilter === cat
                        ? 'bg-[#0E2666] text-white border-[#0E2666]'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {cat === 'ALL' ? 'All' : cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#F8FAFC]/60">
              {filteredCatalog.map((item) => {
                const isPinned = selectedSlugSet.has(item.slug);
                const ModIcon = getModuleVisualIcon(item.slug);
                const defaultImg = !item.customIconUrl && item.image ? resolveDefaultAppIcon(item.image) : '';
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => toggleModule(item)}
                    className={`w-full text-left p-2.5 rounded-2xl border transition-all flex items-center gap-3 cursor-pointer ${
                      isPinned
                        ? 'bg-indigo-50/75 border-indigo-400 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-xs'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl border overflow-hidden flex items-center justify-center shrink-0 ${item.bg}`}>
                      {defaultImg ? (
                        <img
                          src={defaultImg}
                          alt={item.label}
                          className="w-full h-full object-cover"
                          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                        />
                      ) : (
                        <ModIcon className="w-4.5 h-4.5 text-indigo-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-black text-slate-900 truncate">{item.label}</div>
                      <div className="text-[10.5px] font-semibold text-slate-500 truncate">
                        {item.subtitle || item.category}
                      </div>
                    </div>
                    <span
                      className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition ${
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

          {/* COLUMN 2 — PINNED EDITOR */}
          <div className="xl:col-span-5 flex flex-col min-h-[480px] xl:min-h-0 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-gradient-to-b from-white to-[#F8FAFC] flex items-center justify-between gap-2 shrink-0">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Pinned on {activeScopeMeta.label} ({selected.length})
                </h3>
                <p className="text-[10.5px] text-slate-500 font-semibold">
                  Upload or drag &amp; drop square 512&times;512 PNG/WebP icons
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  markAndSet(() => APP_MODULE_DEFAULTS[activeScope].map((m) => ({ ...m })))
                }
                className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-extrabold cursor-pointer transition shrink-0"
              >
                Load Defaults
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#F8FAFC]/50">
              {selected.map((mod, idx) => {
                const isUploading = uploadingSlug === mod.slug;
                const isDragOver = dragOverSlug === mod.slug;
                const resolved = mod.customIconUrl
                  ? getPhotoUrl(mod.customIconUrl) || mod.customIconUrl
                  : resolveDefaultAppIcon(mod.image);
                const ModIcon = getModuleVisualIcon(mod.slug);

                return (
                  <div
                    key={mod.slug}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverSlug(mod.slug);
                    }}
                    onDragLeave={() => setDragOverSlug((cur) => (cur === mod.slug ? null : cur))}
                    onDrop={async (e) => {
                      e.preventDefault();
                      setDragOverSlug(null);
                      const file = e.dataTransfer?.files?.[0];
                      if (file) await uploadIconFileForSlug(file, mod.slug);
                    }}
                    className={`p-3 rounded-2xl border transition-all space-y-2.5 ${
                      isDragOver
                        ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200 border-dashed'
                        : 'border-slate-200 bg-white hover:border-slate-300 shadow-xs'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => triggerUploadIcon(mod.slug)}
                        title="Click or drag & drop icon image"
                        className={`relative w-14 h-14 rounded-2xl border-2 overflow-hidden shrink-0 flex items-center justify-center cursor-pointer group ${
                          mod.customIconUrl ? 'border-emerald-300 bg-white' : `border-slate-200 ${mod.bg || APP_PASTEL_PRESETS[0].bg}`
                        }`}
                      >
                        {resolved ? (
                          <img src={resolved} alt={mod.label} className="w-full h-full object-cover" />
                        ) : (
                          <ModIcon className="w-6 h-6 text-indigo-600" />
                        )}
                        <div className="absolute inset-0 bg-slate-900/55 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                          <Upload className="w-4 h-4 text-white" />
                        </div>
                      </button>

                      <div className="flex-1 min-w-0 space-y-1">
                        <input
                          type="text"
                          value={mod.label}
                          maxLength={32}
                          onChange={(e) => updateSelectedItem(mod.slug, { label: e.target.value })}
                          placeholder="Tile Label"
                          className="w-full px-2.5 py-1 rounded-lg border border-slate-200 bg-[#F8FAFC] focus:bg-white text-xs font-black text-slate-900 outline-none focus:border-indigo-500"
                        />
                        <input
                          type="text"
                          value={mod.subtitle || ''}
                          maxLength={48}
                          onChange={(e) => updateSelectedItem(mod.slug, { subtitle: e.target.value })}
                          placeholder="Short subtitle (optional)"
                          className="w-full px-2.5 py-1 rounded-lg border border-transparent hover:border-slate-200 focus:border-indigo-400 bg-transparent focus:bg-white text-[10.5px] font-semibold text-slate-500 outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1 shrink-0">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveItem(idx, -1)}
                            title="Move up"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === selected.length - 1}
                            onClick={() => moveItem(idx, 1)}
                            title="Move down"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleModule(mod)}
                            title="Remove from home"
                            className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => triggerUploadIcon(mod.slug)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10.5px] font-extrabold cursor-pointer transition disabled:opacity-60"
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
                            Remove Custom
                          </button>
                        )}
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

          {/* COLUMN 3 — REALISTIC MOBILE PHONE MOCKUP PREVIEW */}
          <div className="xl:col-span-3 flex flex-col items-center justify-center bg-gradient-to-br from-slate-200/70 via-[#EEF2FF] to-white rounded-2xl border border-slate-200 shadow-sm p-4 overflow-y-auto">
            <div className="flex items-center gap-1.5 mb-3">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                Live Mobile Preview
              </span>
            </div>

            {/* Sleek Phone Frame */}
            <div className="w-full max-w-[270px] rounded-[34px] border-[7px] border-slate-900 bg-[#F4F7FE] shadow-2xl shadow-slate-900/20 overflow-hidden">
              {/* Top AppBar */}
              <div className="bg-gradient-to-r from-[#0A1638] to-[#0E2666] px-3.5 pt-3 pb-2.5 text-white flex items-center justify-between">
                <div>
                  <div className="text-[8px] font-bold tracking-widest text-slate-300 uppercase">JY SCHOOL</div>
                  <div className="text-[11px] font-black text-amber-300 leading-tight">{activeScopeMeta.label}</div>
                </div>
                <div className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center">
                  <activeScopeMeta.icon className="w-3.5 h-3.5 text-amber-300" />
                </div>
              </div>

              <div className="p-2.5 space-y-2.5">
                {/* Mini Greeting Card */}
                <div className="rounded-xl bg-white border border-indigo-100 px-2.5 py-2 flex items-center justify-between shadow-xs">
                  <div>
                    <div className="text-[7.5px] font-extrabold text-indigo-600 tracking-wide">GOOD MORNING</div>
                    <div className="text-[10.5px] font-black text-slate-800">{user?.name?.split(' ')[0] || 'User'}</div>
                  </div>
                  <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center">
                    <activeScopeMeta.icon className="w-3.5 h-3.5 text-indigo-600" />
                  </div>
                </div>

                {/* Mini Banner Placeholder */}
                <div className="h-14 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-3 flex items-center justify-between text-white">
                  <div>
                    <div className="text-[7px] font-bold text-white/80 uppercase">School Banner</div>
                    <div className="text-[10px] font-black">Live Announcements</div>
                  </div>
                  <Megaphone className="w-5 h-5 text-amber-300 shrink-0" />
                </div>

                {/* Live 3×3 Grid */}
                <div>
                  <div className="text-[9.5px] font-black text-slate-800 mb-1.5 px-0.5">
                    {activeScope === 'student' ? 'My Modules' : activeScope === 'teacher' ? 'Quick Access' : 'Academic & Management'}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {previewModules.map((mod) => {
                      const resolved = mod.customIconUrl
                        ? getPhotoUrl(mod.customIconUrl) || mod.customIconUrl
                        : resolveDefaultAppIcon(mod.image);
                      const ModIcon = getModuleVisualIcon(mod.slug);
                      return (
                        <div
                          key={`phone-${mod.slug}`}
                          title={mod.label}
                          className={`relative aspect-square rounded-xl border overflow-hidden flex flex-col items-center justify-center p-1 text-center bg-white shadow-xs ${
                            resolved ? 'border-slate-200' : mod.bg || APP_PASTEL_PRESETS[0].bg
                          }`}
                        >
                          {resolved ? (
                            <img src={resolved} alt={mod.label} className="absolute inset-0 w-full h-full object-cover" />
                          ) : (
                            <>
                              <ModIcon className="w-4 h-4 text-indigo-600 mb-0.5" />
                              <span className="text-[7.5px] font-extrabold text-slate-800 leading-tight line-clamp-2">
                                {mod.label}
                              </span>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Mini Bottom Nav */}
                <div className="pt-1.5 border-t border-slate-200 flex items-center justify-around text-[7px] font-bold text-slate-400">
                  <span className="text-indigo-600 font-black">Home</span>
                  <span>Exam</span>
                  <span>Finance</span>
                  <span>More</span>
                </div>
              </div>
            </div>

            {selected.length > 9 && (
              <p className="mt-2.5 text-[10.5px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 text-center">
                Showing first 9 of {selected.length} icons on single-screen grid
              </p>
            )}
            <p className="mt-2.5 text-[10.5px] font-semibold text-slate-500 text-center">
              All changes sync automatically to the Flutter mobile app within seconds.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppModuleIconsPage;
