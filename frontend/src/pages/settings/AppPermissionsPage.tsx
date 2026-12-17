import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Users,
  GraduationCap,
  Search,
  RotateCcw,
  Save,
  Smartphone,
  LayoutGrid,
  Navigation,
  Layers,
  ShieldAlert,
  Bus,
  Wallet,
  UserCog,
  ArrowUp,
  ArrowDown,
  EyeOff,
  Briefcase,
} from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

type AppRole = 'TEACHER' | 'STUDENT' | 'ADMIN' | 'ACCOUNTANT' | 'TRANSPORT_MANAGER' | 'SECURITY' | 'FRONT_OFFICE';
type PlacementZone = 'DASHBOARD' | 'BOTTOM_NAV' | 'MORE' | 'HIDDEN';

interface FeaturePlacement {
  placement: PlacementZone;
  order: number;
}

interface FeatureCatalogItem {
  key: string;
  label: string;
  category: string;
  defaultEnabled: boolean;
  defaultPlacement: PlacementZone;
  defaultOrder: number;
}

interface UserItem {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  subtitle?: string;
}

const ROLE_TABS: Array<{
  role: AppRole;
  label: string;
  plural: string;
  singular: string;
  icon: React.ReactNode;
  grad: string;
  soft: string;
}> = [
  { role: 'TEACHER', label: 'Teacher App', plural: 'Teachers', singular: 'Teacher', icon: <Users className="w-4 h-4" />, grad: 'from-indigo-500 to-blue-600', soft: 'text-indigo-600' },
  { role: 'STUDENT', label: 'Student App', plural: 'Students', singular: 'Student', icon: <GraduationCap className="w-4 h-4" />, grad: 'from-sky-500 to-cyan-600', soft: 'text-sky-600' },
  { role: 'ADMIN', label: 'Admin App', plural: 'Admins', singular: 'Admin', icon: <UserCog className="w-4 h-4" />, grad: 'from-violet-500 to-purple-600', soft: 'text-violet-600' },
  { role: 'ACCOUNTANT', label: 'Accountant App', plural: 'Accountants', singular: 'Accountant', icon: <Wallet className="w-4 h-4" />, grad: 'from-emerald-500 to-teal-600', soft: 'text-emerald-600' },
  { role: 'TRANSPORT_MANAGER', label: 'Transport App', plural: 'Transport Managers', singular: 'Transport Manager', icon: <Bus className="w-4 h-4" />, grad: 'from-amber-500 to-orange-600', soft: 'text-amber-600' },
  { role: 'SECURITY', label: 'Security App', plural: 'Security Staff', singular: 'Security Staff', icon: <ShieldAlert className="w-4 h-4" />, grad: 'from-rose-500 to-pink-600', soft: 'text-rose-600' },
  { role: 'FRONT_OFFICE', label: 'Front Office App', plural: 'Front Office Staff', singular: 'Front Office Staff', icon: <Briefcase className="w-4 h-4" />, grad: 'from-teal-500 to-emerald-600', soft: 'text-teal-600' },
];

const ZONES: Array<{
  zone: PlacementZone;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  grad: string;
  chip: string;
  rowHover: string;
}> = [
  {
    zone: 'DASHBOARD',
    title: 'Dashboard Grid (Home Screen)',
    subtitle: 'Icons shown directly on the main Home dashboard grid',
    icon: <LayoutGrid className="w-4 h-4" />,
    grad: 'from-amber-500 via-orange-500 to-amber-500',
    chip: 'from-amber-500 to-orange-500',
    rowHover: 'hover:border-amber-300 hover:bg-amber-50/50',
  },
  {
    zone: 'BOTTOM_NAV',
    title: 'Bottom Navigation Bar',
    subtitle: 'Tabs pinned at the bottom bar (recommended: up to 5 tabs including Home & More)',
    icon: <Navigation className="w-4 h-4" />,
    grad: 'from-indigo-500 via-blue-600 to-indigo-500',
    chip: 'from-indigo-500 to-blue-600',
    rowHover: 'hover:border-indigo-300 hover:bg-indigo-50/50',
  },
  {
    zone: 'MORE',
    title: 'More & Hubs Menu',
    subtitle: 'Modules listed inside the More tab',
    icon: <Layers className="w-4 h-4" />,
    grad: 'from-emerald-500 via-teal-600 to-emerald-500',
    chip: 'from-emerald-500 to-teal-600',
    rowHover: 'hover:border-emerald-300 hover:bg-emerald-50/50',
  },
  {
    zone: 'HIDDEN',
    title: 'Hidden / Disabled',
    subtitle: 'Not visible anywhere in the app',
    icon: <EyeOff className="w-4 h-4" />,
    grad: 'from-slate-500 via-slate-600 to-slate-500',
    chip: 'from-slate-500 to-slate-600',
    rowHover: 'hover:border-slate-300 hover:bg-slate-50',
  },
];

const EMPTY_CATALOG: Record<AppRole, FeatureCatalogItem[]> = {
  TEACHER: [],
  STUDENT: [],
  ADMIN: [],
  ACCOUNTANT: [],
  TRANSPORT_MANAGER: [],
  SECURITY: [],
  FRONT_OFFICE: [],
};

const EMPTY_DEFAULTS: Record<AppRole, Record<string, boolean>> = {
  TEACHER: {},
  STUDENT: {},
  ADMIN: {},
  ACCOUNTANT: {},
  TRANSPORT_MANAGER: {},
  SECURITY: {},
  FRONT_OFFICE: {},
};

const EMPTY_LAYOUT_DEFAULTS: Record<AppRole, Record<string, FeaturePlacement>> = {
  TEACHER: {},
  STUDENT: {},
  ADMIN: {},
  ACCOUNTANT: {},
  TRANSPORT_MANAGER: {},
  SECURITY: {},
  FRONT_OFFICE: {},
};

const AppPermissionsPage: React.FC = () => {
  const [activeRole, setActiveRole] = useState<AppRole>('TEACHER');
  const [scopeMode, setScopeMode] = useState<'ROLE_DEFAULT' | 'INDIVIDUAL'>('ROLE_DEFAULT');

  const [catalog, setCatalog] = useState<Record<AppRole, FeatureCatalogItem[]>>(EMPTY_CATALOG);
  const [defaults, setDefaults] = useState<Record<AppRole, Record<string, boolean>>>(EMPTY_DEFAULTS);
  const [overrides, setOverrides] = useState<Record<string, Record<string, boolean>>>({});
  const [layoutDefaults, setLayoutDefaults] = useState<Record<AppRole, Record<string, FeaturePlacement>>>(EMPTY_LAYOUT_DEFAULTS);
  const [layoutOverrides, setLayoutOverrides] = useState<Record<string, Record<string, FeaturePlacement>>>({});

  const [roleUsers, setRoleUsers] = useState<Record<AppRole, UserItem[]>>({
    TEACHER: [],
    STUDENT: [],
    ADMIN: [],
    ACCOUNTANT: [],
    TRANSPORT_MANAGER: [],
    SECURITY: [],
    FRONT_OFFICE: [],
  });
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const activeRoleMeta = useMemo(
    () => ROLE_TABS.find((r) => r.role === activeRole) || ROLE_TABS[0],
    [activeRole]
  );

  const loadAll = async () => {
    setLoading(true);
    try {
      const [configRes, teachersRes, studentsRes, usersRes] = await Promise.all([
        api.get('/api/app-permissions/config'),
        api.get('/api/teachers?limit=500').catch(() => ({ data: [] })),
        api.get('/api/students?limit=1000').catch(() => ({ data: [] })),
        api.get('/api/users?limit=500').catch(() => ({ data: [] })),
      ]);

      const cfg = configRes.data || {};
      setCatalog({ ...EMPTY_CATALOG, ...(cfg.catalog || {}) });
      setDefaults({ ...EMPTY_DEFAULTS, ...(cfg.defaults || {}) });
      setOverrides(cfg.overrides || {});
      setLayoutDefaults({ ...EMPTY_LAYOUT_DEFAULTS, ...(cfg.layoutDefaults || {}) });
      setLayoutOverrides(cfg.layoutOverrides || {});

      const rawTeachers = Array.isArray(teachersRes.data)
        ? teachersRes.data
        : teachersRes.data?.teachers || teachersRes.data?.data || [];
      const teacherItems: UserItem[] = rawTeachers
        .filter((t: any) => t.userId || t.user?.id)
        .map((t: any) => ({
          id: t.userId || t.user?.id,
          name: t.user?.name || t.name || 'Teacher',
          email: t.user?.email || '',
          phone: t.user?.phone || '',
          subtitle: t.employeeId ? `ID: ${t.employeeId}` : t.specialization || 'Teacher',
        }));

      const rawStudents = Array.isArray(studentsRes.data)
        ? studentsRes.data
        : studentsRes.data?.students || studentsRes.data?.data || [];
      const studentItems: UserItem[] = rawStudents
        .filter((s: any) => s.userId || s.user?.id)
        .map((s: any) => ({
          id: s.userId || s.user?.id,
          name: s.user?.name || s.name || 'Student',
          email: s.user?.email || '',
          phone: s.fatherPhone || s.user?.phone || '',
          subtitle: `${s.rollNo ? `Roll: ${s.rollNo}` : ''}${s.class?.name ? ` • ${s.class.name}` : ''}`.trim(),
        }));

      const rawUsers = Array.isArray(usersRes.data)
        ? usersRes.data
        : usersRes.data?.users || usersRes.data?.data || [];

      const byRole = (targetRole: string): UserItem[] =>
        rawUsers
          .filter((u: any) => String(u.role || '').toUpperCase() === targetRole)
          .map((u: any) => ({
            id: u.id,
            name: u.name || targetRole,
            email: u.email || '',
            phone: u.phone || '',
            subtitle: u.email || u.phone || targetRole,
          }));

      setRoleUsers({
        TEACHER: teacherItems,
        STUDENT: studentItems,
        ADMIN: byRole('ADMIN'),
        ACCOUNTANT: byRole('ACCOUNTANT'),
        TRANSPORT_MANAGER: byRole('TRANSPORT_MANAGER'),
        SECURITY: byRole('SECURITY'),
        FRONT_OFFICE: byRole('FRONT_OFFICE'),
      });
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to load app permissions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const currentCatalog = catalog[activeRole] || [];
  const currentUsers = roleUsers[activeRole] || [];

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return currentUsers;
    return currentUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        (u.subtitle || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q)
    );
  }, [currentUsers, searchQuery]);

  const selectedUser = useMemo(
    () => currentUsers.find((u) => u.id === selectedUserId) || null,
    [currentUsers, selectedUserId]
  );

  const effectiveFeatures: Record<string, boolean> = useMemo(() => {
    const base = defaults[activeRole] || {};
    if (scopeMode === 'ROLE_DEFAULT' || !selectedUserId) {
      return { ...base };
    }
    return { ...base, ...(overrides[selectedUserId] || {}) };
  }, [defaults, overrides, activeRole, scopeMode, selectedUserId]);

  const effectiveLayout: Record<string, FeaturePlacement> = useMemo(() => {
    const base = layoutDefaults[activeRole] || {};
    const merged =
      scopeMode === 'ROLE_DEFAULT' || !selectedUserId
        ? { ...base }
        : { ...base, ...(layoutOverrides[selectedUserId] || {}) };

    const result: Record<string, FeaturePlacement> = {};
    for (const item of currentCatalog) {
      const enabled = effectiveFeatures[item.key] !== false;
      const raw = merged[item.key] || {
        placement: item.defaultPlacement,
        order: item.defaultOrder,
      };
      result[item.key] = {
        placement: !enabled ? 'HIDDEN' : raw.placement,
        order: raw.order ?? item.defaultOrder,
      };
    }
    return result;
  }, [layoutDefaults, layoutOverrides, activeRole, scopeMode, selectedUserId, currentCatalog, effectiveFeatures]);

  const zoneItems = useMemo(() => {
    const map: Record<PlacementZone, Array<FeatureCatalogItem & FeaturePlacement>> = {
      DASHBOARD: [],
      BOTTOM_NAV: [],
      MORE: [],
      HIDDEN: [],
    };
    for (const item of currentCatalog) {
      const pl = effectiveLayout[item.key] || {
        placement: item.defaultPlacement,
        order: item.defaultOrder,
      };
      map[pl.placement].push({ ...item, ...pl });
    }
    (Object.keys(map) as PlacementZone[]).forEach((z) => {
      map[z].sort((a, b) => a.order - b.order);
    });
    return map;
  }, [currentCatalog, effectiveLayout]);

  const commitState = (
    nextFeatures: Record<string, boolean>,
    nextLayout: Record<string, FeaturePlacement>
  ) => {
    if (scopeMode === 'ROLE_DEFAULT') {
      setDefaults((prev) => ({ ...prev, [activeRole]: nextFeatures }));
      setLayoutDefaults((prev) => ({ ...prev, [activeRole]: nextLayout }));
    } else if (selectedUserId) {
      setOverrides((prev) => ({ ...prev, [selectedUserId]: nextFeatures }));
      setLayoutOverrides((prev) => ({ ...prev, [selectedUserId]: nextLayout }));
    }
  };

  const handleMovePlacement = (item: FeatureCatalogItem, targetZone: PlacementZone) => {
    const nextFeatures = { ...effectiveFeatures };
    const nextLayout = { ...effectiveLayout };
    const targetList = zoneItems[targetZone].filter((x) => x.key !== item.key);
    const maxOrder = targetList.reduce((m, x) => Math.max(m, x.order), 0);

    nextFeatures[item.key] = targetZone !== 'HIDDEN';
    nextLayout[item.key] = {
      placement: targetZone,
      order: maxOrder + 1,
    };
    commitState(nextFeatures, nextLayout);
  };

  const handleReorder = (zone: PlacementZone, key: string, direction: -1 | 1) => {
    const list = [...zoneItems[zone]];
    const idx = list.findIndex((x) => x.key === key);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return;

    const temp = list[idx];
    list[idx] = list[swapIdx];
    list[swapIdx] = temp;

    const nextLayout = { ...effectiveLayout };
    list.forEach((it, i) => {
      nextLayout[it.key] = { placement: zone, order: i + 1 };
    });
    commitState({ ...effectiveFeatures }, nextLayout);
  };

  const handleSetAll = (value: boolean) => {
    const nextFeatures: Record<string, boolean> = {};
    const nextLayout: Record<string, FeaturePlacement> = {};
    for (const item of currentCatalog) {
      nextFeatures[item.key] = value;
      nextLayout[item.key] = {
        placement: value ? item.defaultPlacement : 'HIDDEN',
        order: item.defaultOrder,
      };
    }
    commitState(nextFeatures, nextLayout);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (scopeMode === 'ROLE_DEFAULT') {
        await api.put(`/api/app-permissions/defaults/${activeRole}`, {
          features: defaults[activeRole],
          layout: layoutDefaults[activeRole],
        });
        toast.success(`${activeRoleMeta.label} layout & permissions saved!`);
      } else if (selectedUserId) {
        await api.put(`/api/app-permissions/user/${selectedUserId}`, {
          features: overrides[selectedUserId] || effectiveFeatures,
          layout: layoutOverrides[selectedUserId] || effectiveLayout,
        });
        toast.success(`Custom layout saved for ${selectedUser?.name || 'user'}!`);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to save permissions');
    } finally {
      setSaving(false);
    }
  };

  const handleResetUser = async () => {
    if (!selectedUserId) return;
    setSaving(true);
    try {
      await api.delete(`/api/app-permissions/user/${selectedUserId}`);
      setOverrides((prev) => {
        const copy = { ...prev };
        delete copy[selectedUserId];
        return copy;
      });
      setLayoutOverrides((prev) => {
        const copy = { ...prev };
        delete copy[selectedUserId];
        return copy;
      });
      toast.success('Reset to role defaults');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to reset');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50/70 via-slate-50 to-cyan-50/60 p-4 md:p-6">
      <div className="w-full space-y-5">
        {/* Header */}
        <div className="relative overflow-hidden rounded-2xl border border-indigo-900/20 bg-gradient-to-r from-[#0B1F5B] via-[#1D4ED8] to-[#6366F1] p-5 shadow-[0_20px_50px_-20px_rgba(29,78,216,0.55)] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="pointer-events-none absolute -top-16 -right-8 w-56 h-56 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 w-56 h-56 rounded-full bg-fuchsia-400/25 blur-3xl" />
          <div className="relative flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 backdrop-blur-sm">
              <Smartphone className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white">Mobile App Layout &amp; Icon Control</h1>
              <p className="text-sm text-white/80">
                Move icons between Dashboard, Bottom Navigation, More menu, or Hide them — per role or per user.
              </p>
            </div>
          </div>

          <div className="relative flex flex-wrap items-center gap-2">
            {scopeMode === 'INDIVIDUAL' &&
              selectedUserId &&
              (overrides[selectedUserId] || layoutOverrides[selectedUserId]) && (
                <button
                  onClick={handleResetUser}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/30 bg-white/10 text-white hover:bg-white/20 text-sm font-semibold backdrop-blur-sm transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset to Default
                </button>
              )}
            <button
              onClick={handleSave}
              disabled={saving || (scopeMode === 'INDIVIDUAL' && !selectedUserId)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 disabled:opacity-50 text-sm font-bold shadow-lg transition"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

        {/* 6 App Role Switcher */}
        <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-sm">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {ROLE_TABS.map((tab) => {
              const active = activeRole === tab.role;
              return (
                <button
                  key={tab.role}
                  onClick={() => {
                    setActiveRole(tab.role);
                    setSelectedUserId('');
                    setSearchQuery('');
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition ${
                    active
                      ? `bg-gradient-to-br ${tab.grad} text-white shadow-md`
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className={active ? 'text-white' : tab.soft}>{tab.icon}</span>
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scope Mode + Quick Enable/Disable All */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-1.5 flex gap-2 shadow-sm flex-1 max-w-xl">
            <button
              onClick={() => setScopeMode('ROLE_DEFAULT')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-sm font-bold transition ${
                scopeMode === 'ROLE_DEFAULT'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              All {activeRoleMeta.plural} (Default)
            </button>
            <button
              onClick={() => setScopeMode('INDIVIDUAL')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-sm font-bold transition ${
                scopeMode === 'INDIVIDUAL'
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Users className="w-4 h-4" />
              Individual {activeRoleMeta.singular}
            </button>
          </div>

          {(scopeMode === 'ROLE_DEFAULT' || selectedUserId) && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSetAll(true)}
                className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold transition"
              >
                Restore Defaults
              </button>
              <button
                type="button"
                onClick={() => handleSetAll(false)}
                className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold transition"
              >
                Hide All
              </button>
            </div>
          )}
        </div>

        {/* Main Content */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
            Loading app layout & permissions...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left User Selector (Only in INDIVIDUAL mode) */}
            {scopeMode === 'INDIVIDUAL' && (
              <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col max-h-[760px]">
                <div className="relative mb-3">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${activeRoleMeta.singular.toLowerCase()}...`}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="overflow-y-auto space-y-1.5 pr-1 flex-1">
                  {filteredUsers.length === 0 ? (
                    <div className="text-center py-8 text-sm text-slate-400">
                      No {activeRoleMeta.plural.toLowerCase()} found
                    </div>
                  ) : (
                    filteredUsers.map((u) => {
                      const hasCustom = Boolean(
                        (overrides[u.id] && Object.keys(overrides[u.id]).length > 0) ||
                          (layoutOverrides[u.id] && Object.keys(layoutOverrides[u.id]).length > 0)
                      );
                      const isSelected = selectedUserId === u.id;
                      return (
                        <button
                          key={u.id}
                          onClick={() => setSelectedUserId(u.id)}
                          className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between ${
                            isSelected
                              ? 'bg-gradient-to-r from-indigo-50 to-violet-50 border-indigo-300 shadow-sm'
                              : 'bg-white border-slate-100 hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-slate-900 truncate">{u.name}</div>
                            <div className="text-xs text-slate-500 truncate">{u.subtitle || u.phone || u.email}</div>
                          </div>
                          {hasCustom && (
                            <span className="ml-2 shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              Custom
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Right Placement Zones */}
            <div className={`${scopeMode === 'INDIVIDUAL' ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-5`}>
              {scopeMode === 'INDIVIDUAL' && !selectedUserId ? (
                <div className="bg-white rounded-2xl border border-dashed border-indigo-200 p-12 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-100 to-violet-100 flex items-center justify-center mx-auto mb-3">
                    <Users className="w-7 h-7 text-indigo-500" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800">Select a {activeRoleMeta.singular}</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Choose a user from the left list to move or hide their app icons and navigation tabs.
                  </p>
                </div>
              ) : (
                ZONES.map(({ zone, title, subtitle, icon, grad, chip, rowHover }) => {
                  const list = zoneItems[zone];
                  return (
                    <div key={zone} className="group bg-white rounded-2xl border border-slate-200/80 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.3)] hover:shadow-[0_20px_50px_-26px_rgba(79,70,229,0.4)] transition-all duration-300 overflow-hidden">
                      <div className={`relative overflow-hidden bg-gradient-to-r ${grad} px-5 py-3.5 flex flex-wrap items-center justify-between gap-2`}>
                        <div className="pointer-events-none absolute -top-10 -right-6 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
                        <div className="relative flex items-center gap-2.5">
                          <span className="w-9 h-9 rounded-xl bg-white/20 border border-white/25 text-white flex items-center justify-center shrink-0">
                            {icon}
                          </span>
                          <div>
                            <h2 className="text-sm font-black text-white uppercase tracking-wider">{title}</h2>
                            <p className="text-[11px] text-white/85 font-medium">{subtitle}</p>
                          </div>
                        </div>
                        <span className="relative px-2.5 py-1 rounded-full text-xs font-black bg-white/20 text-white border border-white/25">
                          {list.length} {list.length === 1 ? 'item' : 'items'}
                        </span>
                      </div>

                      <div className="p-5">
                      {zone === 'BOTTOM_NAV' && list.length > 5 && (
                        <div className="mb-3 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
                          Tip: Mobile Bottom Navigation looks best with up to 5 tabs. Extra tabs beyond 5 will be trimmed on mobile.
                        </div>
                      )}

                      {list.length === 0 ? (
                        <div className="py-6 text-center text-xs font-semibold text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                          No icons in this section. Move any icon here using its location dropdown.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {list.map((item, idx) => (
                            <div
                              key={item.key}
                              className={`rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between gap-2 shadow-sm transition ${rowHover}`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className={`w-6 h-6 rounded-lg bg-gradient-to-br ${chip} text-white text-[11px] font-black flex items-center justify-center shrink-0 shadow-sm`}>
                                  {idx + 1}
                                </span>
                                <span className="text-sm font-semibold text-slate-800 truncate">{item.label}</span>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleReorder(zone, item.key, -1)}
                                  title="Move Up"
                                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === list.length - 1}
                                  onClick={() => handleReorder(zone, item.key, 1)}
                                  title="Move Down"
                                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>

                                <select
                                  value={zone}
                                  onChange={(e) => handleMovePlacement(item, e.target.value as PlacementZone)}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                  <option value="DASHBOARD">Dashboard</option>
                                  <option value="BOTTOM_NAV">Bottom Nav</option>
                                  <option value="MORE">More Menu</option>
                                  <option value="HIDDEN">Hidden</option>
                                </select>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AppPermissionsPage;
