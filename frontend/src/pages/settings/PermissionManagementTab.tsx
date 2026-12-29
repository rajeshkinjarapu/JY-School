import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Smartphone,
  Save,
  RotateCcw,
  Lock,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import AppPermissionsPage from './AppPermissionsPage';
import {
  RBAC_MODULES,
  DEFAULT_RBAC_MATRIX,
  saveRbacMatrixCache,
  type AccessLevel,
  type RbacMatrixMap,
  type RbacRole,
} from '../../utils/rbac';

const ROLE_COLUMNS: Array<{ role: RbacRole; label: string; locked?: boolean }> = [
  { role: 'SUPER_ADMIN', label: 'Super Admin', locked: true },
  { role: 'ADMIN', label: 'Admin' },
  { role: 'ACCOUNTANT', label: 'Accountant' },
  { role: 'TEACHER', label: 'Teacher' },
  { role: 'TRANSPORT_MANAGER', label: 'Transport' },
  { role: 'SECURITY', label: 'Security' },
  { role: 'FRONT_OFFICE', label: 'Front Office' },
];

const LEVEL_OPTIONS: AccessLevel[] = ['Full', 'Manage', 'View', 'None'];

const LEVEL_STYLES: Record<AccessLevel, string> = {
  Full: 'bg-emerald-50 text-emerald-700 ring-emerald-300',
  Manage: 'bg-indigo-50 text-indigo-700 ring-indigo-300',
  View: 'bg-amber-50 text-amber-800 ring-amber-300',
  None: 'bg-slate-100 text-slate-500 ring-slate-200',
};

interface Props {
  initialSubTab?: 'web' | 'mobile';
  highlightedRole?: string;
}

export const PermissionManagementTab: React.FC<Props> = ({
  initialSubTab = 'web',
  highlightedRole = '',
}) => {
  const [subTab, setSubTab] = useState<'web' | 'mobile'>(initialSubTab);
  const [matrix, setMatrix] = useState<RbacMatrixMap>(DEFAULT_RBAC_MATRIX);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const loadMatrix = async () => {
    setLoading(true);
    try {
      const res: any = await api.get('/api/users/rbac-matrix');
      const payload = res?.data?.data !== undefined ? res.data.data : res?.data;
      if (payload?.matrix) {
        setMatrix(payload.matrix);
        saveRbacMatrixCache(payload.matrix);
      }
      setHasChanges(false);
    } catch {
      toast.error('Failed to load permission matrix');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatrix();
  }, []);

  const handleChangeLevel = (
    moduleKey: keyof RbacMatrixMap,
    role: RbacRole,
    level: AccessLevel
  ) => {
    if (role === 'SUPER_ADMIN') return;
    setMatrix((prev) => ({
      ...prev,
      [moduleKey]: {
        ...prev[moduleKey],
        [role]: level,
      },
    }));
    setHasChanges(true);
  };

  const handleSaveMatrix = async () => {
    setSaving(true);
    try {
      const res: any = await api.put('/api/users/rbac-matrix', { matrix });
      const payload = res?.data?.data !== undefined ? res.data.data : res?.data;
      if (payload?.matrix) {
        setMatrix(payload.matrix);
        saveRbacMatrixCache(payload.matrix);
      } else {
        saveRbacMatrixCache(matrix);
      }
      setHasChanges(false);
      toast.success('Web permissions saved & enforced immediately!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save permissions');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    if (!window.confirm('Reset all Web ERP module permissions back to system defaults?')) {
      return;
    }
    setSaving(true);
    try {
      const res: any = await api.post('/api/users/rbac-matrix/reset');
      const payload = res?.data?.data !== undefined ? res.data.data : res?.data;
      if (payload?.matrix) {
        setMatrix(payload.matrix);
        saveRbacMatrixCache(payload.matrix);
      }
      setHasChanges(false);
      toast.success('Permissions reset to defaults');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to reset permissions');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-full flex flex-col gap-3">
      {/* Sub-Tab Switcher */}
      <div className="shrink-0 bg-white/90 backdrop-blur rounded-2xl ring-1 ring-slate-200/70 shadow-xs p-2 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setSubTab('web')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
              subTab === 'web'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-indigo-700'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Web ERP Modules (RBAC)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('mobile')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
              subTab === 'mobile'
                ? 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-sky-700'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile App Permissions &amp; Layout</span>
          </button>
        </div>

        {subTab === 'web' && (
          <div className="flex flex-wrap items-center gap-2">
            {hasChanges ? (
              <span className="text-[11px] font-extrabold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full ring-1 ring-amber-200">
                Unsaved changes
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full ring-1 ring-emerald-200">
                <CheckCircle2 className="w-3 h-3" /> Synced with DB
              </span>
            )}
            <button
              type="button"
              onClick={handleResetDefaults}
              disabled={saving || loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 ring-1 ring-slate-200 text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
            <button
              type="button"
              onClick={handleSaveMatrix}
              disabled={saving || loading || !hasChanges}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white text-xs font-extrabold shadow-sm cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save & Enforce'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Sub-Tab Content */}
      {subTab === 'web' ? (
        <div className="flex-1 min-h-0 flex flex-col bg-white/95 rounded-2xl ring-1 ring-slate-200/70 shadow-sm overflow-hidden">
          <div className="shrink-0 px-5 py-3 bg-gradient-to-r from-indigo-50/80 via-white to-violet-50/80 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-black text-slate-800">
                Module Access Matrix ({RBAC_MODULES.length} Modules × {ROLE_COLUMNS.length} Roles)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold">
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                Full: All Actions
              </span>
              <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
                Manage: Create &amp; Edit
              </span>
              <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 ring-1 ring-amber-200">
                View: Read-Only
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 ring-1 ring-slate-200">
                None: Hidden
              </span>
            </div>
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-auto">
              <table className="w-full text-xs text-left border-collapse min-w-[780px]">
                <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 text-[11px] font-black uppercase tracking-wider text-slate-600 w-56">
                      Module
                    </th>
                    {ROLE_COLUMNS.map((col) => {
                      const isHl = highlightedRole === col.role;
                      return (
                        <th
                          key={col.role}
                          className={`px-3 py-3 text-center text-[11px] font-black uppercase tracking-wider ${
                            isHl
                              ? 'bg-indigo-100/80 text-indigo-800'
                              : 'text-slate-600'
                          }`}
                        >
                          <div className="inline-flex items-center gap-1">
                            <span>{col.label}</span>
                            {col.locked && <Lock className="w-3 h-3 text-amber-600" />}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {RBAC_MODULES.map((mod) => (
                    <tr key={mod.key} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3 font-extrabold text-slate-800 text-xs sm:text-sm">
                        {mod.label}
                      </td>
                      {ROLE_COLUMNS.map((col) => {
                        const val = matrix[mod.key]?.[col.role] || 'None';
                        const isHl = highlightedRole === col.role;
                        return (
                          <td
                            key={col.role}
                            className={`px-2.5 py-2.5 text-center ${
                              isHl ? 'bg-indigo-50/50' : ''
                            }`}
                          >
                            {col.locked ? (
                              <span className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 w-full max-w-[96px]">
                                <Lock className="w-2.5 h-2.5" /> Full
                              </span>
                            ) : (
                              <select
                                value={val}
                                onChange={(e) =>
                                  handleChangeLevel(
                                    mod.key,
                                    col.role,
                                    e.target.value as AccessLevel
                                  )
                                }
                                className={`w-full max-w-[96px] px-2 py-1.5 rounded-lg text-[11px] font-extrabold ring-1 outline-none cursor-pointer transition-all ${
                                  LEVEL_STYLES[val]
                                }`}
                              >
                                {LEVEL_OPTIONS.map((lvl) => (
                                  <option key={lvl} value={lvl}>
                                    {lvl}
                                  </option>
                                ))}
                              </select>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto rounded-2xl">
          <AppPermissionsPage />
        </div>
      )}
    </div>
  );
};
