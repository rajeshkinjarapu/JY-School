import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Users,
  GraduationCap,
  Search,
  RotateCcw,
  Save,
  CheckCircle2,
  Smartphone,
  LayoutGrid,
  Navigation,
  Layers,
} from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

interface FeatureCatalogItem {
  key: string;
  label: string;
  category: string;
  defaultEnabled: boolean;
}

interface UserItem {
  id: string; // userId
  name: string;
  email?: string;
  phone?: string;
  subtitle?: string; // employeeId or rollNo + class
}

const categoryIcon = (category: string) => {
  if (category.toLowerCase().includes('bottom')) return <Navigation className="w-4 h-4 text-indigo-600" />;
  if (category.toLowerCase().includes('more')) return <Layers className="w-4 h-4 text-emerald-600" />;
  return <LayoutGrid className="w-4 h-4 text-amber-600" />;
};

const AppPermissionsPage: React.FC = () => {
  const [activeRole, setActiveRole] = useState<'TEACHER' | 'STUDENT'>('TEACHER');
  const [scopeMode, setScopeMode] = useState<'ROLE_DEFAULT' | 'INDIVIDUAL'>('ROLE_DEFAULT');

  const [catalog, setCatalog] = useState<{ TEACHER: FeatureCatalogItem[]; STUDENT: FeatureCatalogItem[] }>({
    TEACHER: [],
    STUDENT: [],
  });
  const [defaults, setDefaults] = useState<{ TEACHER: Record<string, boolean>; STUDENT: Record<string, boolean> }>({
    TEACHER: {},
    STUDENT: {},
  });
  const [overrides, setOverrides] = useState<Record<string, Record<string, boolean>>>({});

  const [teachers, setTeachers] = useState<UserItem[]>([]);
  const [students, setStudents] = useState<UserItem[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [configRes, teachersRes, studentsRes] = await Promise.all([
        api.get('/api/app-permissions/config'),
        api.get('/api/teachers?limit=500').catch(() => ({ data: [] })),
        api.get('/api/students?limit=1000').catch(() => ({ data: [] })),
      ]);

      const cfg = configRes.data || {};
      setCatalog(cfg.catalog || { TEACHER: [], STUDENT: [] });
      setDefaults(cfg.defaults || { TEACHER: {}, STUDENT: {} });
      setOverrides(cfg.overrides || {});

      const rawTeachers = Array.isArray(teachersRes.data)
        ? teachersRes.data
        : teachersRes.data?.teachers || teachersRes.data?.data || [];
      setTeachers(
        rawTeachers
          .filter((t: any) => t.userId || t.user?.id)
          .map((t: any) => ({
            id: t.userId || t.user?.id,
            name: t.user?.name || t.name || 'Teacher',
            email: t.user?.email || '',
            phone: t.user?.phone || '',
            subtitle: t.employeeId ? `ID: ${t.employeeId}` : t.specialization || 'Teacher',
          }))
      );

      const rawStudents = Array.isArray(studentsRes.data)
        ? studentsRes.data
        : studentsRes.data?.students || studentsRes.data?.data || [];
      setStudents(
        rawStudents
          .filter((s: any) => s.userId || s.user?.id)
          .map((s: any) => ({
            id: s.userId || s.user?.id,
            name: s.user?.name || s.name || 'Student',
            email: s.user?.email || '',
            phone: s.fatherPhone || s.user?.phone || '',
            subtitle: `${s.rollNo ? `Roll: ${s.rollNo}` : ''}${s.class?.name ? ` • ${s.class.name}` : ''}`.trim(),
          }))
      );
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
  const currentUsers = activeRole === 'TEACHER' ? teachers : students;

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

  const effectiveMap: Record<string, boolean> = useMemo(() => {
    const base = defaults[activeRole] || {};
    if (scopeMode === 'ROLE_DEFAULT' || !selectedUserId) {
      return { ...base };
    }
    return { ...base, ...(overrides[selectedUserId] || {}) };
  }, [defaults, overrides, activeRole, scopeMode, selectedUserId]);

  const groupedFeatures = useMemo(() => {
    const groups: Record<string, FeatureCatalogItem[]> = {};
    for (const item of currentCatalog) {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    }
    return groups;
  }, [currentCatalog]);

  const handleToggle = (key: string) => {
    const nextVal = !(effectiveMap[key] !== false);
    if (scopeMode === 'ROLE_DEFAULT') {
      setDefaults((prev) => ({
        ...prev,
        [activeRole]: {
          ...prev[activeRole],
          [key]: nextVal,
        },
      }));
    } else if (selectedUserId) {
      setOverrides((prev) => ({
        ...prev,
        [selectedUserId]: {
          ...(prev[selectedUserId] || {}),
          [key]: nextVal,
        },
      }));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (scopeMode === 'ROLE_DEFAULT') {
        await api.put(`/api/app-permissions/defaults/${activeRole}`, {
          features: defaults[activeRole],
        });
        toast.success(`${activeRole === 'TEACHER' ? 'Teacher' : 'Student'} App default permissions saved!`);
      } else if (selectedUserId) {
        await api.put(`/api/app-permissions/user/${selectedUserId}`, {
          features: overrides[selectedUserId] || {},
        });
        toast.success(`Custom permissions saved for ${selectedUser?.name || 'user'}!`);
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
      toast.success('Reset to role defaults');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to reset');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
              <Smartphone className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Mobile App Feature & Icon Control</h1>
              <p className="text-sm text-slate-500">
                Control which icons, tabs, and modules appear in the Teacher & Student Flutter Apps (Role-wide or per user).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {scopeMode === 'INDIVIDUAL' && selectedUserId && overrides[selectedUserId] && (
              <button
                onClick={handleResetUser}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-sm font-semibold transition"
              >
                <RotateCcw className="w-4 h-4" />
                Reset to Default
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saving || (scopeMode === 'INDIVIDUAL' && !selectedUserId)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm transition"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

        {/* Role & Scope Switcher */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-2 flex gap-2 shadow-sm">
            <button
              onClick={() => {
                setActiveRole('TEACHER');
                setSelectedUserId('');
                setSearchQuery('');
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition ${
                activeRole === 'TEACHER'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Users className="w-4 h-4" />
              Teacher App
            </button>
            <button
              onClick={() => {
                setActiveRole('STUDENT');
                setSelectedUserId('');
                setSearchQuery('');
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition ${
                activeRole === 'STUDENT'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              Student App
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-2 flex gap-2 shadow-sm">
            <button
              onClick={() => setScopeMode('ROLE_DEFAULT')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition ${
                scopeMode === 'ROLE_DEFAULT'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              All {activeRole === 'TEACHER' ? 'Teachers' : 'Students'} (Default)
            </button>
            <button
              onClick={() => setScopeMode('INDIVIDUAL')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition ${
                scopeMode === 'INDIVIDUAL'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Users className="w-4 h-4" />
              Individual {activeRole === 'TEACHER' ? 'Teacher' : 'Student'}
            </button>
          </div>
        </div>

        {/* Main Content */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
            Loading app permissions...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left User Selector (Only in INDIVIDUAL mode) */}
            {scopeMode === 'INDIVIDUAL' && (
              <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col max-h-[680px]">
                <div className="relative mb-3">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${activeRole === 'TEACHER' ? 'teacher' : 'student'}...`}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="overflow-y-auto space-y-1.5 pr-1 flex-1">
                  {filteredUsers.length === 0 ? (
                    <div className="text-center py-8 text-sm text-slate-400">No users found</div>
                  ) : (
                    filteredUsers.map((u) => {
                      const hasCustom = Boolean(overrides[u.id] && Object.keys(overrides[u.id]).length > 0);
                      const isSelected = selectedUserId === u.id;
                      return (
                        <button
                          key={u.id}
                          onClick={() => setSelectedUserId(u.id)}
                          className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between ${
                            isSelected
                              ? 'bg-indigo-50 border-indigo-300'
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

            {/* Right Feature Toggles */}
            <div className={`${scopeMode === 'INDIVIDUAL' ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-5`}>
              {scopeMode === 'INDIVIDUAL' && !selectedUserId ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                  <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-slate-800">
                    Select a {activeRole === 'TEACHER' ? 'Teacher' : 'Student'}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Choose a user from the left list to customize their app icons and navigation tabs.
                  </p>
                </div>
              ) : (
                Object.entries(groupedFeatures).map(([category, items]) => (
                  <div key={category} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
                      {categoryIcon(category)}
                      <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">{category}</h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                      {items.map((item) => {
                        const enabled = effectiveMap[item.key] !== false;
                        return (
                          <div
                            key={item.key}
                            onClick={() => handleToggle(item.key)}
                            className={`cursor-pointer rounded-xl border p-3.5 flex items-center justify-between transition ${
                              enabled
                                ? 'bg-indigo-50/40 border-indigo-200 hover:border-indigo-300'
                                : 'bg-slate-50 border-slate-200 opacity-75 hover:opacity-100'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 ${enabled ? 'text-indigo-600' : 'text-slate-300'}`}
                              />
                              <span className="text-sm font-semibold text-slate-800 truncate">{item.label}</span>
                            </div>

                            <button
                              type="button"
                              aria-label={`Toggle ${item.label}`}
                              className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                                enabled ? 'bg-indigo-600' : 'bg-slate-300'
                              }`}
                            >
                              <div
                                className={`w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                                  enabled ? 'translate-x-5' : 'translate-x-0'
                                }`}
                              />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AppPermissionsPage;
