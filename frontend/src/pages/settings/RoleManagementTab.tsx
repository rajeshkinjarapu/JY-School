import React, { useEffect, useState } from 'react';
import {
  Shield,
  Crown,
  Users,
  Wallet,
  GraduationCap,
  Bus,
  ShieldAlert,
  Briefcase,
  UserCog,
  ArrowRight,
  Lock,
  Smartphone,
  RefreshCw,
} from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import {
  RBAC_MODULES,
  DEFAULT_RBAC_MATRIX,
  type RbacMatrixMap,
  type RbacRole,
} from '../../utils/rbac';

interface RoleDef {
  key: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  gradient: string;
  badgeClass: string;
  rbacRole?: RbacRole;
  hasMobileApp: boolean;
  locked?: boolean;
}

const SYSTEM_ROLES: RoleDef[] = [
  {
    key: 'SUPER_ADMIN',
    label: 'Super Admin',
    description: 'Unrestricted school-wide control over academics, finance, settings, and security.',
    icon: <Crown className="w-5 h-5" />,
    gradient: 'from-purple-600 to-fuchsia-600',
    badgeClass: 'bg-purple-50 text-purple-700 ring-purple-200',
    rbacRole: 'SUPER_ADMIN',
    hasMobileApp: true,
    locked: true,
  },
  {
    key: 'GROUP_CHAIRMAN',
    label: 'Group Chairman',
    description: 'Executive institution-wide oversight, reports, and multi-campus analytics.',
    icon: <Shield className="w-5 h-5" />,
    gradient: 'from-amber-500 to-yellow-600',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-300',
    hasMobileApp: false,
    locked: true,
  },
  {
    key: 'ADMIN',
    label: 'Admin / Principal',
    description: 'Day-to-day school operations, admissions, staff oversight, exams, and reports.',
    icon: <UserCog className="w-5 h-5" />,
    gradient: 'from-indigo-600 to-violet-600',
    badgeClass: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    rbacRole: 'ADMIN',
    hasMobileApp: true,
  },
  {
    key: 'TEACHER',
    label: 'Teacher',
    description: 'Classes, attendance, homework, exam marks, question bank, and student progress.',
    icon: <Users className="w-5 h-5" />,
    gradient: 'from-sky-500 to-blue-600',
    badgeClass: 'bg-sky-50 text-sky-700 ring-sky-200',
    rbacRole: 'TEACHER',
    hasMobileApp: true,
  },
  {
    key: 'ACCOUNTANT',
    label: 'Accountant',
    description: 'Fee collection, receipts, pending dues, finance approvals, and staff payroll.',
    icon: <Wallet className="w-5 h-5" />,
    gradient: 'from-emerald-500 to-teal-600',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    rbacRole: 'ACCOUNTANT',
    hasMobileApp: true,
  },
  {
    key: 'TRANSPORT_MANAGER',
    label: 'Transport Manager',
    description: 'Bus routes, fleet maintenance, driver assignments, and student pickup lists.',
    icon: <Bus className="w-5 h-5" />,
    gradient: 'from-orange-500 to-amber-600',
    badgeClass: 'bg-orange-50 text-orange-700 ring-orange-200',
    rbacRole: 'TRANSPORT_MANAGER',
    hasMobileApp: true,
  },
  {
    key: 'SECURITY',
    label: 'Security Guard',
    description: 'QR Gate Pass verification, visitor tracking, and campus entry/exit logs.',
    icon: <ShieldAlert className="w-5 h-5" />,
    gradient: 'from-rose-500 to-pink-600',
    badgeClass: 'bg-rose-50 text-rose-700 ring-rose-200',
    rbacRole: 'SECURITY',
    hasMobileApp: true,
  },
  {
    key: 'FRONT_OFFICE',
    label: 'Front Office',
    description: 'Admission enquiries, phone call logs, postal register, and visitor desk.',
    icon: <Briefcase className="w-5 h-5" />,
    gradient: 'from-teal-500 to-cyan-600',
    badgeClass: 'bg-teal-50 text-teal-700 ring-teal-200',
    rbacRole: 'FRONT_OFFICE',
    hasMobileApp: true,
  },
  {
    key: 'STUDENT',
    label: 'Student / Parent',
    description: 'Student portal for attendance, homework, online exams, results, and fee receipts.',
    icon: <GraduationCap className="w-5 h-5" />,
    gradient: 'from-slate-600 to-slate-800',
    badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200',
    hasMobileApp: true,
  },
];

interface Props {
  onViewUsersForRole: (roleKey: string) => void;
  onEditWebPermissions: (roleKey: string) => void;
  onEditAppPermissions: () => void;
}

export const RoleManagementTab: React.FC<Props> = ({
  onViewUsersForRole,
  onEditWebPermissions,
  onEditAppPermissions,
}) => {
  const [roleCounts, setRoleCounts] = useState<Record<string, number>>({});
  const [activeCounts, setActiveCounts] = useState<Record<string, number>>({});
  const [matrix, setMatrix] = useState<RbacMatrixMap>(DEFAULT_RBAC_MATRIX);
  const [loading, setLoading] = useState(true);

  const loadRoleStats = async () => {
    setLoading(true);
    try {
      const [usersRes, rbacRes]: any[] = await Promise.all([
        api.get('/api/users', { params: { page: 1, limit: 2000 } }),
        api.get('/api/users/rbac-matrix').catch(() => ({ data: null })),
      ]);

      const usersList: any[] = Array.isArray(usersRes.data)
        ? usersRes.data
        : usersRes.data?.data || [];

      const counts: Record<string, number> = {};
      const actives: Record<string, number> = {};
      usersList.forEach((u) => {
        const r = String(u.role || '').toUpperCase();
        counts[r] = (counts[r] || 0) + 1;
        if (u.isActive !== false) {
          actives[r] = (actives[r] || 0) + 1;
        }
      });
      setRoleCounts(counts);
      setActiveCounts(actives);

      const rbacData = rbacRes?.data?.data || rbacRes?.data;
      if (rbacData?.matrix) {
        setMatrix(rbacData.matrix);
      }
    } catch {
      toast.error('Failed to load role statistics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoleStats();
  }, []);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-white/80 rounded-2xl ring-1 ring-slate-200">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto space-y-4 pb-2">
      {/* Header Banner */}
      <div className="bg-white/90 backdrop-blur rounded-2xl ring-1 ring-slate-200/70 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900">System Roles Directory</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review live user counts and jump directly to Web RBAC or Mobile App permissions for any role.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200 text-xs font-extrabold">
            {SYSTEM_ROLES.length} Built-in Roles
          </span>
          <button
            type="button"
            onClick={loadRoleStats}
            className="p-2 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 ring-1 ring-slate-200 cursor-pointer transition-colors"
            title="Refresh role counts"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Role Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {SYSTEM_ROLES.map((role) => {
          const total = roleCounts[role.key] || 0;
          const active = activeCounts[role.key] || 0;

          let fullCount = 0;
          let manageCount = 0;
          let viewCount = 0;
          let noneCount = 0;
          if (role.rbacRole) {
            RBAC_MODULES.forEach((mod) => {
              const lvl = matrix[mod.key]?.[role.rbacRole!] || 'None';
              if (lvl === 'Full') fullCount++;
              else if (lvl === 'Manage') manageCount++;
              else if (lvl === 'View') viewCount++;
              else noneCount++;
            });
          }

          return (
            <div
              key={role.key}
              className="bg-white/95 rounded-2xl ring-1 ring-slate-200/80 shadow-xs hover:shadow-md hover:ring-indigo-200 transition-all overflow-hidden flex flex-col"
            >
              <div className={`h-1.5 bg-gradient-to-r ${role.gradient}`} />
              <div className="p-5 flex-1 flex flex-col gap-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${role.gradient} text-white flex items-center justify-center shrink-0 shadow-sm`}
                    >
                      {role.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-black text-slate-900 truncate">{role.label}</h3>
                        {role.locked && (
                          <span
                            title="Protected system role"
                            className="inline-flex items-center text-amber-600"
                          >
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 tracking-wide">
                        {role.key}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xl font-black text-slate-900 leading-none">{total}</p>
                    <p className="text-[10px] font-bold text-emerald-600 mt-0.5">
                      {active} active
                    </p>
                  </div>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed flex-1">
                  {role.description}
                </p>

                {role.rbacRole ? (
                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                      {fullCount} Full
                    </span>
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
                      {manageCount} Manage
                    </span>
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                      {viewCount} View
                    </span>
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-slate-100 text-slate-500 ring-1 ring-slate-200">
                      {noneCount} None
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>
                      {role.key === 'STUDENT'
                        ? 'Controlled via Student App Permissions'
                        : 'Executive read-only dashboard access'}
                    </span>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onViewUsersForRole(role.key)}
                    className="flex-1 min-w-[100px] py-2 px-3 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 ring-1 ring-slate-200 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span>View Users</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  {role.rbacRole && !role.locked ? (
                    <button
                      type="button"
                      onClick={() => onEditWebPermissions(role.key)}
                      className="flex-1 min-w-[115px] py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>Permissions</span>
                    </button>
                  ) : role.hasMobileApp && !role.locked ? (
                    <button
                      type="button"
                      onClick={onEditAppPermissions}
                      className="flex-1 min-w-[115px] py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>App Access</span>
                    </button>
                  ) : (
                    <span className="flex-1 min-w-[115px] py-2 px-3 rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200 text-[11px] font-extrabold flex items-center justify-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Protected
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
