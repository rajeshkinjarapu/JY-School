import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Search,
  User as UserIcon,
  Shield,
  Loader,
  Mail,
  Lock,
  Phone,
  Briefcase,
  X,
  Edit2,
  Key,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  Users,
  MessageCircle,
  Smartphone,
  LayoutDashboard,
  ShieldCheck,
  RefreshCw,
  FileDown,
  Copy,
  UserCheck,
  UserX,
  ChevronRight,
  RotateCcw,
  Crown,
  Activity,
  SlidersHorizontal,
  GraduationCap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { getPhotoUrl } from '../../utils/photo';
import {
  RBAC_MODULES,
  type RbacMatrixMap,
  type RbacModuleKey,
  type RbacRole,
  type AccessLevel,
  getCachedRbacMatrix,
  saveRbacMatrixCache,
} from '../../utils/rbac';
import { SCHOOL_SHORT_NAME } from '../../config/branding';

/* ────────────────────────────────────────────────────────────────────────── */
/* Types & constants                                                          */
/* ────────────────────────────────────────────────────────────────────────── */

interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
  photoUrl?: string | null;
  isActive: boolean;
  createdAt?: string;
  plainPassword?: string | null;
  isAppInstalled?: boolean;
  lastAppLoginAt?: string | null;
  deviceModel?: string | null;
  teacher?: {
    id: string;
    employeeId: string;
    qualification?: string | null;
    specialization?: string | null;
    canEditStudents: boolean;
    canUploadQuestionPapers: boolean;
    canViewAllStudents: boolean;
  } | null;
}

type RoleMeta = {
  label: string;
  badge: string;
  dot: string;
  bar: string;
  soft: string;
  chipIdle: string;
  chipActive: string;
  avatarBg: string;
  desc: string;
  formHint: string;
};

const ROLE_META: Record<string, RoleMeta> = {
  GROUP_CHAIRMAN: {
    label: 'Chairman',
    badge: 'bg-amber-50 text-amber-800 border-amber-300',
    dot: 'bg-amber-500',
    bar: 'from-amber-500 to-yellow-500',
    soft: 'bg-amber-50 text-amber-700',
    chipIdle: 'bg-white text-amber-800 border-amber-200 hover:bg-amber-50',
    chipActive: 'bg-gradient-to-r from-amber-500 to-yellow-500 text-white border-transparent shadow-md shadow-amber-500/25',
    avatarBg: 'from-amber-500 to-yellow-600',
    desc: 'Institution-wide executive oversight & group analytics',
    formHint: 'Executive oversight',
  },
  SUPER_ADMIN: {
    label: 'Super Admin',
    badge: 'bg-purple-50 text-purple-700 border-purple-200',
    dot: 'bg-purple-500',
    bar: 'from-purple-500 to-fuchsia-500',
    soft: 'bg-purple-50 text-purple-600',
    chipIdle: 'bg-white text-purple-700 border-purple-200 hover:bg-purple-50',
    chipActive: 'bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white border-transparent shadow-md shadow-purple-500/25',
    avatarBg: 'from-purple-600 to-fuchsia-600',
    desc: 'Unrestricted school-wide control, system settings & danger zone',
    formHint: 'Unrestricted access',
  },
  ADMIN: {
    label: 'Admin',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500',
    bar: 'from-indigo-500 to-blue-500',
    soft: 'bg-indigo-50 text-indigo-600',
    chipIdle: 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50',
    chipActive: 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white border-transparent shadow-md shadow-indigo-500/25',
    avatarBg: 'from-indigo-600 to-blue-600',
    desc: 'Students, admissions, exams, attendance, timetable & reports',
    formHint: 'Campus management',
  },
  ACCOUNTANT: {
    label: 'Accountant',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    bar: 'from-emerald-500 to-teal-500',
    soft: 'bg-emerald-50 text-emerald-600',
    chipIdle: 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50',
    chipActive: 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white border-transparent shadow-md shadow-emerald-500/25',
    avatarBg: 'from-emerald-500 to-teal-600',
    desc: 'Fee collections, fee approvals, receipts & salary payroll',
    formHint: 'Finance & fees',
  },
  TEACHER: {
    label: 'Teacher',
    badge: 'bg-sky-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
    bar: 'from-blue-500 to-cyan-500',
    soft: 'bg-sky-50 text-blue-600',
    chipIdle: 'bg-white text-blue-700 border-blue-200 hover:bg-sky-50',
    chipActive: 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white border-transparent shadow-md shadow-blue-500/25',
    avatarBg: 'from-blue-600 to-cyan-600',
    desc: 'Attendance, homework, marks entry, exams & assigned classes',
    formHint: 'Teaching faculty',
  },
  TRANSPORT_MANAGER: {
    label: 'Transport Mgr',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    bar: 'from-amber-500 to-orange-500',
    soft: 'bg-amber-50 text-amber-600',
    chipIdle: 'bg-white text-amber-800 border-amber-200 hover:bg-amber-50',
    chipActive: 'bg-gradient-to-r from-amber-500 to-orange-600 text-white border-transparent shadow-md shadow-amber-500/25',
    avatarBg: 'from-amber-500 to-orange-600',
    desc: 'Fleet vehicles, bus routes, fuel & maintenance logs',
    formHint: 'Fleet & routes',
  },
  SECURITY: {
    label: 'Security',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
    bar: 'from-rose-500 to-pink-500',
    soft: 'bg-rose-50 text-rose-600',
    chipIdle: 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50',
    chipActive: 'bg-gradient-to-r from-rose-500 to-pink-600 text-white border-transparent shadow-md shadow-rose-500/25',
    avatarBg: 'from-rose-500 to-pink-600',
    desc: 'Campus gate pass verification & visitor entry logs',
    formHint: 'Gate pass & campus',
  },
  FRONT_OFFICE: {
    label: 'Front Office',
    badge: 'bg-teal-50 text-teal-700 border-teal-200',
    dot: 'bg-teal-500',
    bar: 'from-teal-500 to-cyan-500',
    soft: 'bg-teal-50 text-teal-600',
    chipIdle: 'bg-white text-teal-700 border-teal-200 hover:bg-teal-50',
    chipActive: 'bg-gradient-to-r from-teal-500 to-cyan-600 text-white border-transparent shadow-md shadow-teal-500/25',
    avatarBg: 'from-teal-500 to-cyan-600',
    desc: 'Enquiries, visitors, phone calls, postal, complaints & reception desk',
    formHint: 'Reception & enquiries',
  },
};

const FALLBACK_META: RoleMeta = {
  label: 'Staff',
  badge: 'bg-slate-100 text-slate-700 border-slate-200',
  dot: 'bg-slate-400',
  bar: 'from-slate-400 to-slate-500',
  soft: 'bg-slate-100 text-slate-600',
  chipIdle: 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50',
  chipActive: 'bg-slate-700 text-white border-transparent',
  avatarBg: 'from-slate-500 to-slate-600',
  desc: '',
  formHint: '',
};

const getMeta = (role: string): RoleMeta => ROLE_META[role] || { ...FALLBACK_META, label: role };

const RBAC_ROLE_ORDER: RbacRole[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'ACCOUNTANT',
  'TEACHER',
  'TRANSPORT_MANAGER',
  'SECURITY',
  'FRONT_OFFICE',
];

const FORM_ROLE_ORDER = ['ACCOUNTANT', 'ADMIN', 'TEACHER', 'TRANSPORT_MANAGER', 'SECURITY', 'FRONT_OFFICE', 'SUPER_ADMIN'];

const TEACHER_PERMS = [
  { key: 'canEditStudents' as const, label: 'Edit Students', short: 'Edit Students', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { key: 'canUploadQuestionPapers' as const, label: 'Upload Question Papers', short: 'Papers', tone: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { key: 'canViewAllStudents' as const, label: 'View All Students', short: 'All View', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
];

const formatWhatsAppHref = (phone?: string | null) => {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}`;
};

const getAccessChip = (level: AccessLevel) => {
  if (level === 'Full') return 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100';
  if (level === 'Manage') return 'bg-indigo-50 text-indigo-800 border border-indigo-300 hover:bg-indigo-100';
  if (level === 'View') return 'bg-sky-50 text-sky-800 border border-sky-300 hover:bg-sky-100';
  return 'bg-slate-50 text-slate-400 border border-slate-200 hover:bg-slate-100';
};

/* Local keyframes — no extra dependencies required */
const PAGE_STYLES = `
@keyframes smFadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
@keyframes smFadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes smPop { from { opacity: 0; transform: translateY(12px) scale(.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes smShimmer { 0% { background-position: -400px 0; } 100% { background-position: 400px 0; } }
.sm-fade-up { animation: smFadeUp .35s cubic-bezier(.22,1,.36,1) both; }
.sm-fade-in { animation: smFadeIn .2s ease-out both; }
.sm-pop { animation: smPop .3s cubic-bezier(.22,1,.36,1) both; }
.sm-skeleton { background: linear-gradient(90deg,#eef1f7 0px,#f7f8fc 120px,#eef1f7 240px); background-size: 800px 100%; animation: smShimmer 1.3s linear infinite; }
.sm-scroll::-webkit-scrollbar { height: 8px; width: 8px; }
.sm-scroll::-webkit-scrollbar-thumb { background: #dfe3f0; border-radius: 999px; }
.sm-no-scrollbar::-webkit-scrollbar { display: none; }
.sm-no-scrollbar { scrollbar-width: none; }
`;

/* ────────────────────────────────────────────────────────────────────────── */
/* Small presentational helpers                                               */
/* ────────────────────────────────────────────────────────────────────────── */

const StaffAvatar: React.FC<{ member: StaffMember; size?: 'md' | 'lg' }> = ({ member, size = 'md' }) => {
  const meta = getMeta(member.role);
  const dim = size === 'lg' ? 'w-12 h-12 text-base' : 'w-10 h-10 text-sm';
  return (
    <div className="relative shrink-0">
      {member.photoUrl ? (
        <img
          src={getPhotoUrl(member.photoUrl)}
          alt={member.name}
          className={`${dim} rounded-2xl object-cover ring-2 ring-white shadow-sm`}
        />
      ) : (
        <div
          className={`${dim} rounded-2xl bg-gradient-to-br ${meta.avatarBg} text-white font-black flex items-center justify-center shadow-sm ring-2 ring-white`}
        >
          {(member.name || 'S').charAt(0).toUpperCase()}
        </div>
      )}
      <span
        className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
          member.isActive ? 'bg-emerald-500' : 'bg-rose-500'
        }`}
      />
    </div>
  );
};

const RoleBadge: React.FC<{ role: string }> = ({ role }) => {
  const meta = getMeta(role);
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold border whitespace-nowrap ${meta.badge}`}>
      <Briefcase className="w-3 h-3" />
      <span>{meta.label}</span>
    </span>
  );
};

const StatusPill: React.FC<{ active: boolean }> = ({ active }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border whitespace-nowrap ${
      active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
    }`}
  >
    <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
    <span>{active ? 'Active' : 'Suspended'}</span>
  </span>
);

const AppPill: React.FC<{ installed?: boolean }> = ({ installed }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap ${
      installed ? 'bg-sky-50 text-sky-700 border border-sky-200' : 'bg-slate-100 text-slate-500 border border-slate-200'
    }`}
  >
    <Smartphone className="w-2.5 h-2.5" />
    <span>{installed ? 'App Active' : 'Web Only'}</span>
  </span>
);

const ToggleSwitch: React.FC<{ checked: boolean; onChange: () => void; label: string }> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onChange}
    className={`group inline-flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
      checked
        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
        : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
    }`}
  >
    <span
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-300 ${
        checked ? 'bg-emerald-500' : 'bg-slate-300'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-300 ${
          checked ? 'translate-x-[18px]' : 'translate-x-0.5'
        }`}
      />
    </span>
    <span>{label}</span>
  </button>
);

const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, maxWidth = 'max-w-lg', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm sm-fade-in" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full ${maxWidth} max-h-[92vh] overflow-y-auto sm-scroll bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl shadow-indigo-950/20 border border-slate-200/70 sm-pop`}
      >
        {children}
      </div>
    </div>
  );
};

const inputBase =
  'w-full py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-medium outline-none transition-all focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10';

const FieldLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">{children}</label>
);

/* ────────────────────────────────────────────────────────────────────────── */
/* Page                                                                       */
/* ────────────────────────────────────────────────────────────────────────── */

export const StaffManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'directory' | 'matrix'>('directory');
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');
  const [auditFilter, setAuditFilter] = useState<'ALL' | 'NO_PHONE' | 'OVERRIDES' | 'NO_APP'>('ALL');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});

  // Create / Edit Staff Modal
  const [showModal, setShowModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState('ACCOUNTANT');
  const [formPhone, setFormPhone] = useState('');
  const [showPasswordField, setShowPasswordField] = useState(false);
  const [savingForm, setSavingForm] = useState(false);

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<StaffMember | null>(null);
  const [newPasswordValue, setNewPasswordValue] = useState('');
  const [resettingPwd, setResettingPwd] = useState(false);

  // Live Interactive RBAC Matrix
  const [rbacMatrix, setRbacMatrix] = useState<RbacMatrixMap>(() => getCachedRbacMatrix());
  const [savingMatrix, setSavingMatrix] = useState(false);

  useEffect(() => {
    fetchStaff();
    fetchRbacMatrix();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchRbacMatrix = async () => {
    try {
      const res: any = await api.get('/api/users/rbac-matrix');
      const payload = res?.data?.data !== undefined ? res.data.data : res?.data;
      if (payload?.matrix) {
        setRbacMatrix(payload.matrix);
        saveRbacMatrixCache(payload.matrix);
      }
    } catch {
      // Fall back cleanly to cached/default RBAC matrix
    }
  };

  const handleMatrixChange = async (modKey: RbacModuleKey, roleKey: RbacRole, newLevel: AccessLevel) => {
    if (roleKey === 'SUPER_ADMIN') return;
    const prevMatrix = rbacMatrix;
    const updated: RbacMatrixMap = {
      ...prevMatrix,
      [modKey]: {
        ...prevMatrix[modKey],
        [roleKey]: newLevel,
      },
    };
    setRbacMatrix(updated);
    saveRbacMatrixCache(updated);
    setSavingMatrix(true);
    try {
      const res: any = await api.put('/api/users/rbac-matrix', { matrix: updated });
      const payload = res?.data?.data !== undefined ? res.data.data : res?.data;
      if (payload?.matrix) {
        setRbacMatrix(payload.matrix);
        saveRbacMatrixCache(payload.matrix);
      }
      const modLabel = RBAC_MODULES.find(m => m.key === modKey)?.label || modKey;
      toast.success(`${ROLE_META[roleKey]?.label || roleKey} • ${modLabel} → ${newLevel}`);
    } catch (err: any) {
      setRbacMatrix(prevMatrix);
      saveRbacMatrixCache(prevMatrix);
      toast.error(err?.response?.data?.message || 'Failed to update RBAC permission');
    } finally {
      setSavingMatrix(false);
    }
  };

  const handleResetMatrix = async () => {
    setSavingMatrix(true);
    try {
      const res: any = await api.post('/api/users/rbac-matrix/reset');
      const payload = res?.data?.data !== undefined ? res.data.data : res?.data;
      if (payload?.matrix) {
        setRbacMatrix(payload.matrix);
        saveRbacMatrixCache(payload.matrix);
      }
      toast.success('RBAC permission matrix restored to defaults');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to reset RBAC matrix');
    } finally {
      setSavingMatrix(false);
    }
  };

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const res: any = await api.get('/api/users?excludeRole=STUDENT&limit=500');
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setStaff(list);
    } catch (error) {
      toast.error('Failed to fetch staff records');
    } finally {
      setLoading(false);
    }
  };

  // KPI & Role Metrics
  const kpis = useMemo(() => {
    const total = staff.length;
    const active = staff.filter(s => s.isActive).length;
    const suspended = total - active;
    const privilegeAdmins = staff.filter(s => ['GROUP_CHAIRMAN', 'SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'].includes(s.role)).length;
    const teachersList = staff.filter(s => s.role === 'TEACHER');
    const elevatedTeachers = teachersList.filter(
      t => t.teacher?.canEditStudents || t.teacher?.canUploadQuestionPapers || t.teacher?.canViewAllStudents
    ).length;
    const appInstalled = staff.filter(s => s.isAppInstalled).length;
    const appAdoptionPct = total > 0 ? Math.round((appInstalled / total) * 100) : 0;
    const missingPhone = staff.filter(s => !s.phone).length;

    const roleCounts: Record<string, number> = {};
    Object.keys(ROLE_META).forEach(r => {
      roleCounts[r] = 0;
    });
    staff.forEach(s => {
      roleCounts[s.role] = (roleCounts[s.role] || 0) + 1;
    });

    return {
      total,
      active,
      suspended,
      privilegeAdmins,
      teachersCount: teachersList.length,
      elevatedTeachers,
      operationalCount: total - teachersList.length,
      appInstalled,
      appAdoptionPct,
      missingPhone,
      roleCounts,
    };
  }, [staff]);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return staff.filter(s => {
      const matchesRole = roleFilter === 'ALL' || s.role === roleFilter;
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && s.isActive) ||
        (statusFilter === 'SUSPENDED' && !s.isActive);
      const matchesAudit =
        auditFilter === 'ALL' ||
        (auditFilter === 'NO_PHONE' && !s.phone) ||
        (auditFilter === 'OVERRIDES' &&
          s.role === 'TEACHER' &&
          Boolean(s.teacher?.canEditStudents || s.teacher?.canUploadQuestionPapers || s.teacher?.canViewAllStudents)) ||
        (auditFilter === 'NO_APP' && !s.isAppInstalled);
      const matchesQuery =
        !q ||
        (s.name || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.teacher?.employeeId || '').toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q);
      return matchesRole && matchesStatus && matchesAudit && matchesQuery;
    });
  }, [staff, searchQuery, roleFilter, statusFilter, auditFilter]);

  const teachersDirectory = useMemo(() => staff.filter(s => s.role === 'TEACHER'), [staff]);

  const hasActiveFilters = searchQuery.trim() !== '' || roleFilter !== 'ALL' || statusFilter !== 'ALL' || auditFilter !== 'ALL';

  const clearFilters = () => {
    setSearchQuery('');
    setRoleFilter('ALL');
    setStatusFilter('ALL');
    setAuditFilter('ALL');
  };

  const openCreateModal = () => {
    setEditingStaff(null);
    setFormName('');
    setFormEmail('');
    setFormPassword('');
    setFormRole('ACCOUNTANT');
    setFormPhone('');
    setShowPasswordField(false);
    setShowModal(true);
  };

  const openEditModal = (member: StaffMember) => {
    setEditingStaff(member);
    setFormName(member.name || '');
    setFormEmail(member.email || '');
    setFormPassword('');
    setFormRole(member.role || 'ACCOUNTANT');
    setFormPhone(member.phone || '');
    setShowPasswordField(false);
    setShowModal(true);
  };

  const closeStaffModal = () => setShowModal(false);
  const closeResetModal = () => setResetTarget(null);

  const openResetModal = (member: StaffMember) => {
    setResetTarget(member);
    setNewPasswordValue('');
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingForm(true);
    try {
      if (editingStaff) {
        const payload: any = {
          name: formName,
          email: formEmail,
          role: formRole,
          phone: formPhone || null,
        };
        if (formPassword.trim()) payload.password = formPassword.trim();
        await api.put(`/api/users/${editingStaff.id}`, payload);
        toast.success('Staff profile & role updated!');
      } else {
        await api.post('/api/users', {
          name: formName,
          email: formEmail,
          password: formPassword,
          role: formRole,
          phone: formPhone || null,
        });
        toast.success('New staff account created!');
      }
      setShowModal(false);
      fetchStaff();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error?.message || 'Failed to save staff account');
    } finally {
      setSavingForm(false);
    }
  };

  const handleToggleActive = async (member: StaffMember) => {
    const nextState = !member.isActive;
    const actionLabel = nextState ? 'activate' : 'suspend';
    if (!window.confirm(`Are you sure you want to ${actionLabel} "${member.name}"?`)) return;
    try {
      await api.put(`/api/users/${member.id}`, { isActive: nextState });
      toast.success(`Account ${nextState ? 'activated' : 'suspended'} successfully`);
      setStaff(prev => prev.map(item => (item.id === member.id ? { ...item, isActive: nextState } : item)));
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to update status');
    }
  };

  const handleHardDelete = async (member: StaffMember) => {
    if (!window.confirm(`WARNING: Permanently delete "${member.name}" (${member.role})? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/users/${member.id}?hard=true`);
      toast.success('Staff account deleted');
      setStaff(prev => prev.filter(item => item.id !== member.id));
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to delete staff');
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || !newPasswordValue.trim()) return;
    setResettingPwd(true);
    try {
      await api.put(`/api/users/${resetTarget.id}`, { password: newPasswordValue.trim() });
      toast.success(`Password updated for ${resetTarget.name}`);
      setResetTarget(null);
      setNewPasswordValue('');
      fetchStaff();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to reset password');
    } finally {
      setResettingPwd(false);
    }
  };

  const handleToggleTeacherPermission = async (
    teacherUser: StaffMember,
    field: 'canEditStudents' | 'canUploadQuestionPapers' | 'canViewAllStudents',
    nextVal: boolean
  ) => {
    try {
      await api.put(`/api/users/${teacherUser.id}`, { [field]: nextVal });
      toast.success(`Permission updated for ${teacherUser.name}`);
      setStaff(prev =>
        prev.map(item =>
          item.id === teacherUser.id && item.teacher ? { ...item, teacher: { ...item.teacher, [field]: nextVal } } : item
        )
      );
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to update permission');
    }
  };

  const handleExportStaffPDF = async () => {
    if (staff.length === 0) {
      toast.error('No staff records to export');
      return;
    }
    try {
      const { default: jsPDF } = await import('jspdf');
      const autoTableModule: any = await import('jspdf-autotable');
      const autoTable = autoTableModule.default || autoTableModule;

      const doc = new jsPDF();
      doc.setFontSize(17);
      doc.setTextColor(30, 27, 75);
      doc.text(`${SCHOOL_SHORT_NAME} - Staff Roles & Access Directory`, 14, 15);
      doc.setFontSize(9);
      doc.setTextColor(100);
      doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')} | Total Staff: ${staff.length}`, 14, 22);

      autoTable(doc, {
        startY: 28,
        head: [['#', 'Staff Name', 'Email / Login', 'Phone', 'Role', 'Status']],
        body: staff.map((s, i) => [
          i + 1,
          s.name,
          s.email,
          s.phone || '-',
          ROLE_META[s.role]?.label || s.role,
          s.isActive ? 'Active' : 'Suspended',
        ]),
        theme: 'grid',
        headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255], fontStyle: 'bold' },
        styles: { fontSize: 8.5, cellPadding: 2.5 },
      });

      doc.save(`JY_Staff_Directory_${new Date().toISOString().slice(0, 10)}.pdf`);
      toast.success('Staff directory PDF downloaded!');
    } catch {
      toast.error('Failed to export PDF');
    }
  };

  const handleCopyText = (txt: string, label: string) => {
    navigator.clipboard.writeText(txt);
    toast.success(`${label} copied!`);
  };

  const jumpToRole = (role: string) => {
    setRoleFilter(role);
    setStatusFilter('ALL');
    setAuditFilter('ALL');
    setActiveTab('directory');
  };

  const jumpToAudit = (audit: 'NO_PHONE' | 'OVERRIDES' | 'NO_APP') => {
    setRoleFilter('ALL');
    setStatusFilter('ALL');
    setSearchQuery('');
    setAuditFilter(audit);
    setActiveTab('directory');
  };

  /* ── Reusable row pieces (directory) ── */

  const renderCredential = (s: StaffMember) => {
    const isPwdShown = revealedPasswords[s.id];
    if (!s.plainPassword) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-bold text-slate-500">
          <Lock className="w-3 h-3" />
          <span>Encrypted</span>
        </span>
      );
    }
    return (
      <div className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-800">
        <span className="min-w-[64px]">{isPwdShown ? s.plainPassword : '••••••••'}</span>
        <button
          type="button"
          onClick={() => setRevealedPasswords(p => ({ ...p, [s.id]: !p[s.id] }))}
          className="p-1 rounded-md text-slate-400 hover:text-indigo-700 hover:bg-white cursor-pointer transition-colors"
          title={isPwdShown ? 'Hide' : 'Show'}
          aria-label={isPwdShown ? 'Hide password' : 'Show password'}
        >
          {isPwdShown ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => handleCopyText(s.plainPassword || '', 'Password')}
          className="p-1 rounded-md text-slate-400 hover:text-indigo-700 hover:bg-white cursor-pointer transition-colors"
          title="Copy Password"
          aria-label="Copy password"
        >
          <Copy className="w-3 h-3" />
        </button>
      </div>
    );
  };

  const renderPhone = (s: StaffMember) => {
    const waHref = formatWhatsAppHref(s.phone);
    return waHref ? (
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        title="Message on WhatsApp"
        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold transition-colors"
      >
        <MessageCircle className="w-3 h-3 text-emerald-600 shrink-0" />
        <span>{s.phone}</span>
      </a>
    ) : (
      <span className="inline-flex items-center gap-1.5 text-slate-400 italic text-[11px] font-medium">
        <Phone className="w-3 h-3 shrink-0" />
        <span>Phone not set</span>
      </span>
    );
  };

  const renderTeacherPerms = (s: StaffMember) => {
    if (!s.teacher) return null;
    const on = TEACHER_PERMS.filter(p => s.teacher?.[p.key]);
    if (on.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-1 mt-1.5">
        {on.map(p => (
          <span key={p.key} className={`text-[9px] font-extrabold border px-1.5 py-0.5 rounded-md ${p.tone}`}>
            {p.short}
          </span>
        ))}
      </div>
    );
  };

  const renderActions = (s: StaffMember, full = false) => {
    const btn = `inline-flex items-center justify-center gap-1.5 rounded-xl border transition-all duration-200 cursor-pointer active:scale-95 ${
      full ? 'flex-1 py-2 text-[11px] font-extrabold' : 'w-8 h-8'
    }`;
    return (
      <div className={`flex items-center gap-1.5 ${full ? 'w-full' : 'justify-end'}`}>
        <button
          type="button"
          onClick={() => openEditModal(s)}
          className={`${btn} bg-white hover:bg-indigo-600 text-indigo-600 hover:text-white border-indigo-200 hover:border-indigo-600`}
          title="Edit Profile & Role"
          aria-label={`Edit ${s.name}`}
        >
          <Edit2 className="w-3.5 h-3.5" />
          {full && <span>Edit</span>}
        </button>
        <button
          type="button"
          onClick={() => openResetModal(s)}
          className={`${btn} bg-white hover:bg-amber-500 text-amber-600 hover:text-white border-amber-200 hover:border-amber-500`}
          title="Reset Password"
          aria-label={`Reset password for ${s.name}`}
        >
          <Key className="w-3.5 h-3.5" />
          {full && <span>Password</span>}
        </button>
        <button
          type="button"
          onClick={() => handleToggleActive(s)}
          className={`${btn} bg-white ${
            s.isActive
              ? 'hover:bg-orange-500 text-orange-600 border-orange-200 hover:border-orange-500'
              : 'hover:bg-emerald-600 text-emerald-600 border-emerald-200 hover:border-emerald-600'
          } hover:text-white`}
          title={s.isActive ? 'Suspend Account' : 'Activate Account'}
          aria-label={s.isActive ? `Suspend ${s.name}` : `Activate ${s.name}`}
        >
          {s.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
          {full && <span>{s.isActive ? 'Suspend' : 'Activate'}</span>}
        </button>
        <button
          type="button"
          onClick={() => handleHardDelete(s)}
          className={`${btn} ${full ? '!flex-none px-3' : ''} bg-white hover:bg-rose-600 text-rose-600 hover:text-white border-rose-200 hover:border-rose-600`}
          title="Permanent Delete"
          aria-label={`Delete ${s.name}`}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  /* ── KPI cards ── */
  const kpiCards = [
    {
      label: 'Total Staff',
      value: kpis.total,
      sub: `${kpis.teachersCount} teaching • ${kpis.operationalCount} operational`,
      icon: Users,
      iconBg: 'from-indigo-500 to-violet-600',
      glow: 'bg-indigo-400/20',
    },
    {
      label: 'Active Accounts',
      value: kpis.active,
      sub: kpis.suspended > 0 ? `${kpis.suspended} suspended` : 'No suspended accounts',
      icon: Activity,
      iconBg: 'from-emerald-500 to-teal-600',
      glow: 'bg-emerald-400/20',
      warn: kpis.suspended > 0,
    },
    {
      label: 'Privileged Access',
      value: kpis.privilegeAdmins,
      sub: `${kpis.elevatedTeachers} teachers with overrides`,
      icon: Crown,
      iconBg: 'from-purple-500 to-fuchsia-600',
      glow: 'bg-purple-400/20',
    },
    {
      label: 'App Adoption',
      value: `${kpis.appAdoptionPct}%`,
      sub: `${kpis.appInstalled} of ${kpis.total} on mobile app`,
      icon: Smartphone,
      iconBg: 'from-sky-500 to-cyan-600',
      glow: 'bg-sky-400/20',
      progress: kpis.appAdoptionPct,
    },
  ];

  const tabs = [
    { key: 'directory' as const, label: 'Staff Directory', short: 'Directory', icon: Users, count: kpis.total },
    { key: 'matrix' as const, label: 'RBAC Matrix & Perms', short: 'Permissions', icon: ShieldCheck },
    { key: 'dashboard' as const, label: 'Role Overview', short: 'Overview', icon: LayoutDashboard },
  ];

  const headerBtn =
    'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold transition-all cursor-pointer active:scale-95';

  return (
    <div className="min-h-full bg-[#F4F6FB] text-slate-800 flex flex-col font-sans">
      <style>{PAGE_STYLES}</style>

      {/* Unified Top Bar */}
      <PageHeader
        title="Staff Roles & Access Center"
        icon={<Shield className="w-5 h-5 text-white" />}
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <button type="button" onClick={fetchStaff} className={headerBtn} title="Refresh">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button type="button" onClick={handleExportStaffPDF} className={headerBtn} title="Export PDF">
              <FileDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export PDF</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-xs font-extrabold shadow-sm transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Staff</span>
            </button>
          </div>
        }
      />

      <div className="p-3 sm:p-4 lg:p-6 w-full space-y-4 sm:space-y-5">
        {/* ── TAB BAR & QUICK LINKS ── */}
        <div className="sticky top-0 z-20 -mx-3 sm:mx-0 px-3 sm:px-0 py-1 bg-[#F4F6FB]/85 backdrop-blur-md">
          <div className="bg-white rounded-2xl p-1.5 shadow-[0_1px_2px_rgba(16,24,40,.04)] border border-slate-200/70 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto sm-no-scrollbar">
              {tabs.map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`relative shrink-0 px-3 sm:px-4 py-2 rounded-xl text-xs font-extrabold transition-all duration-300 cursor-pointer flex items-center gap-2 ${
                      isActive
                        ? 'bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white shadow-md shadow-indigo-500/25'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{tab.label}</span>
                    <span className="sm:hidden">{tab.short}</span>
                    {typeof tab.count === 'number' && (
                      <span
                        className={`px-1.5 min-w-[20px] py-0.5 rounded-full text-[10px] font-black tabular-nums ${
                          isActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="hidden md:flex items-center gap-2 pr-1 shrink-0">
              <Link
                to="/teachers/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 text-[11px] font-extrabold transition-colors"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Add Teacher</span>
              </Link>
              <Link
                to="/app-installs"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-100 text-[11px] font-extrabold transition-colors"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>App Installs</span>
              </Link>
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* TAB: ROLE OVERVIEW (KPI Summary Cards live cleanly here)        */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        {activeTab === 'dashboard' && (
          <div key="dashboard" className="sm-fade-up space-y-4">
            {/* ── KPI STRIP ── */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              {kpiCards.map((card, i) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    style={{ animationDelay: `${i * 50}ms` }}
                    className="sm-fade-up relative overflow-hidden bg-white rounded-2xl border border-slate-200/70 shadow-[0_1px_2px_rgba(16,24,40,.04)] p-3.5 sm:p-4 hover:shadow-lg hover:shadow-slate-200/60 hover:-translate-y-0.5 transition-all duration-300"
                  >
                    <div className={`absolute -top-10 -right-10 w-28 h-28 rounded-full blur-2xl ${card.glow}`} />
                    <div className="relative flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-400">{card.label}</p>
                        <p className="mt-1 text-2xl leading-none font-black text-slate-900 tabular-nums">
                          {loading ? <span className="inline-block w-12 h-7 rounded-lg sm-skeleton" /> : card.value}
                        </p>
                      </div>
                      <div className={`shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br ${card.iconBg} text-white flex items-center justify-center shadow-md`}>
                        <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                      </div>
                    </div>
                    {typeof card.progress === 'number' && (
                      <div className="relative mt-2.5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-500 transition-all duration-700"
                          style={{ width: `${card.progress}%` }}
                        />
                      </div>
                    )}
                    <p className={`relative mt-2 text-[11px] font-semibold truncate ${card.warn ? 'text-rose-600' : 'text-slate-500'}`}>
                      {card.sub}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Left: Compact Role-Wise Distribution (fits all 8 roles in 2 clean rows) */}
              <div className="lg:col-span-8 bg-white rounded-[22px] border border-slate-200/70 shadow-[0_1px_2px_rgba(16,24,40,.04)] p-4 sm:p-5 flex flex-col">
                <div className="flex items-start sm:items-center justify-between gap-3 pb-3 mb-3.5 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-slate-900">Role-Wise Distribution &amp; Access Scope</h3>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5">Click any role card to inspect or manage those accounts</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('matrix')}
                    className="shrink-0 inline-flex items-center gap-1 text-xs font-extrabold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    <span>Full Matrix</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 flex-1">
                  {Object.entries(ROLE_META).map(([roleKey, meta], i) => {
                    const count = kpis.roleCounts[roleKey] || 0;
                    const pct = kpis.total > 0 ? Math.round((count / kpis.total) * 100) : 0;
                    return (
                      <button
                        key={roleKey}
                        type="button"
                        onClick={() => jumpToRole(roleKey)}
                        style={{ animationDelay: `${i * 35}ms` }}
                        className="sm-fade-up group text-left p-3 rounded-2xl border border-slate-200/80 bg-white hover:border-transparent hover:shadow-lg hover:shadow-slate-200/70 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-2.5 relative overflow-hidden"
                      >
                        <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${meta.bar}`} />
                        <div className="flex items-center justify-between gap-1.5">
                          <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${meta.avatarBg} text-white flex items-center justify-center shadow-sm shrink-0`}>
                            <Briefcase className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xl font-black text-slate-900 tabular-nums">{count}</span>
                        </div>
                        <div>
                          <p className="text-xs font-black text-slate-900 truncate">{meta.label}</p>
                          <p className="text-[10px] text-slate-400 font-medium line-clamp-2 leading-tight mt-0.5 min-h-[24px]">{meta.desc}</p>
                        </div>
                        <div>
                          <div className="h-1 rounded-full bg-slate-100 overflow-hidden">
                            <div className={`h-full rounded-full bg-gradient-to-r ${meta.bar} transition-all duration-700`} style={{ width: `${pct}%` }} />
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[10px] font-extrabold">
                            <span className="text-slate-400 tabular-nums">{pct}%</span>
                            <span className="inline-flex items-center gap-0.5 text-indigo-600 opacity-75 group-hover:opacity-100">
                              View
                              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Actionable Security Audit (no duplicates, every row clickable) */}
              <div className="lg:col-span-4 bg-white rounded-[22px] border border-slate-200/70 shadow-[0_1px_2px_rgba(16,24,40,.04)] p-4 sm:p-5 flex flex-col">
                <div className="flex items-center gap-2.5 pb-3 mb-3.5 border-b border-slate-100">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">Actionable Security Audit</h3>
                    <p className="text-[11px] text-slate-400 font-medium">Click any alert to filter &amp; fix right away</p>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs flex-1">
                  <button
                    type="button"
                    onClick={() => jumpToAudit('NO_PHONE')}
                    className={`w-full p-3.5 rounded-2xl border flex items-center justify-between transition-all cursor-pointer hover:-translate-y-0.5 hover:shadow-sm ${
                      kpis.missingPhone === 0
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                        : 'bg-amber-50/80 border-amber-200 text-amber-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-left min-w-0">
                      {kpis.missingPhone === 0 ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      )}
                      <span className="min-w-0">
                        <span className="block font-extrabold">Missing Contact Phone</span>
                        <span className="block text-[10px] opacity-75 font-semibold">Click to update numbers</span>
                      </span>
                    </span>
                    <span className="font-black min-w-[30px] text-center px-2 py-0.5 rounded-lg bg-white tabular-nums shrink-0">
                      {kpis.missingPhone}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => jumpToAudit('OVERRIDES')}
                    className="w-full p-3.5 rounded-2xl border bg-purple-50/70 border-purple-200 text-purple-900 flex items-center justify-between transition-all cursor-pointer hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <span className="flex items-center gap-2.5 text-left min-w-0">
                      <Crown className="w-4 h-4 text-purple-600 shrink-0" />
                      <span className="min-w-0">
                        <span className="block font-extrabold">Teachers with Overrides</span>
                        <span className="block text-[10px] opacity-75 font-semibold">Elevated student/paper access</span>
                      </span>
                    </span>
                    <span className="font-black min-w-[30px] text-center px-2 py-0.5 rounded-lg bg-white tabular-nums shrink-0">
                      {kpis.elevatedTeachers}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => jumpToAudit('NO_APP')}
                    className="w-full p-3.5 rounded-2xl border bg-sky-50/70 border-sky-200 text-sky-900 flex items-center justify-between transition-all cursor-pointer hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <span className="flex items-center gap-2.5 text-left min-w-0">
                      <Smartphone className="w-4 h-4 text-sky-600 shrink-0" />
                      <span className="min-w-0">
                        <span className="block font-extrabold">Staff Without Mobile App</span>
                        <span className="block text-[10px] opacity-75 font-semibold">Web-only accounts right now</span>
                      </span>
                    </span>
                    <span className="font-black min-w-[30px] text-center px-2 py-0.5 rounded-lg bg-white tabular-nums shrink-0">
                      {Math.max(0, kpis.total - kpis.appInstalled)}
                    </span>
                  </button>

                  {kpis.suspended > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuditFilter('ALL');
                        setRoleFilter('ALL');
                        setStatusFilter('SUSPENDED');
                        setActiveTab('directory');
                      }}
                      className="w-full p-3.5 rounded-2xl border bg-rose-50/80 border-rose-200 text-rose-900 flex items-center justify-between transition-all cursor-pointer hover:-translate-y-0.5 hover:shadow-sm"
                    >
                      <span className="flex items-center gap-2.5 text-left min-w-0">
                        <UserX className="w-4 h-4 text-rose-600 shrink-0" />
                        <span className="font-extrabold">Suspended Accounts</span>
                      </span>
                      <span className="font-black min-w-[30px] text-center px-2 py-0.5 rounded-lg bg-white tabular-nums shrink-0">
                        {kpis.suspended}
                      </span>
                    </button>
                  )}
                </div>

                <Link
                  to="/app-installs"
                  className="mt-3.5 pt-3 border-t border-slate-100 inline-flex items-center justify-between text-xs font-extrabold text-indigo-600 hover:text-indigo-800 transition-colors"
                >
                  <span>Open Mobile App Installs Tracker</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* TAB: STAFF DIRECTORY                                            */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        {activeTab === 'directory' && (
          <div key="directory" className="sm-fade-up space-y-4">
            {/* Search & Filters */}
            <div className="bg-white rounded-[22px] border border-slate-200/70 shadow-[0_1px_2px_rgba(16,24,40,.04)] p-3 sm:p-4 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                <div className="relative flex-1 lg:max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search name, email, phone or employee ID…"
                    className={`${inputBase} pl-10 pr-9 text-xs sm:text-sm`}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Segmented status control */}
                <div className="flex items-center gap-2 lg:ml-auto">
                  <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/70 w-full sm:w-auto">
                    {(['ALL', 'ACTIVE', 'SUSPENDED'] as const).map(st => {
                      const isSelected = statusFilter === st;
                      const label = st === 'ALL' ? 'All' : st === 'ACTIVE' ? 'Active' : 'Suspended';
                      const count = st === 'ALL' ? kpis.total : st === 'ACTIVE' ? kpis.active : kpis.suspended;
                      const dot = st === 'ACTIVE' ? 'bg-emerald-500' : st === 'SUSPENDED' ? 'bg-rose-500' : 'bg-indigo-500';
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatusFilter(st)}
                          className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-all duration-200 ${
                            isSelected ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                          <span>{label}</span>
                          <span className="text-[10px] font-black text-slate-400 tabular-nums">{count}</span>
                        </button>
                      );
                    })}
                  </div>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] font-extrabold text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span className="hidden sm:inline">Clear</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Role chips — horizontal scroll on mobile */}
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
                <div className="flex items-center gap-2 overflow-x-auto sm-no-scrollbar -mx-1 px-1 pb-0.5">
                  <button
                    type="button"
                    onClick={() => setRoleFilter('ALL')}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-extrabold border cursor-pointer transition-all duration-200 ${
                      roleFilter === 'ALL'
                        ? 'bg-slate-900 text-white border-transparent shadow-md shadow-slate-900/20'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    All Roles <span className="opacity-60 tabular-nums">{kpis.total}</span>
                  </button>
                  {Object.entries(ROLE_META).map(([roleKey, meta]) => {
                    const selected = roleFilter === roleKey;
                    return (
                      <button
                        key={roleKey}
                        type="button"
                        onClick={() => setRoleFilter(roleKey)}
                        className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold border cursor-pointer transition-all duration-200 ${
                          selected ? meta.chipActive : meta.chipIdle
                        }`}
                      >
                        {!selected && <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />}
                        <span>{meta.label}</span>
                        <span className="opacity-60 tabular-nums">{kpis.roleCounts[roleKey] || 0}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Result summary */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-xs font-bold text-slate-500">
                Showing <span className="text-slate-900">{filteredStaff.length}</span> of {kpis.total} staff
                {roleFilter !== 'ALL' && (
                  <>
                    {' '}in <span className="text-slate-900">{getMeta(roleFilter).label}</span>
                  </>
                )}
              </p>
              {auditFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setAuditFilter('ALL')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[11px] font-extrabold cursor-pointer transition-colors"
                >
                  <span>
                    {auditFilter === 'NO_PHONE'
                      ? 'Audit: Missing Contact Phone'
                      : auditFilter === 'OVERRIDES'
                        ? 'Audit: Teachers with Overrides'
                        : 'Audit: Without Mobile App'}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Loading skeleton */}
            {loading ? (
              <div className="bg-white rounded-[24px] border border-slate-200/70 shadow-[0_1px_2px_rgba(16,24,40,.04)] p-4 space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl sm-skeleton shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-1/3 rounded sm-skeleton" />
                      <div className="h-2.5 w-1/5 rounded sm-skeleton" />
                    </div>
                    <div className="hidden md:block h-6 w-24 rounded-full sm-skeleton" />
                    <div className="hidden md:block h-6 w-20 rounded-full sm-skeleton" />
                  </div>
                ))}
                <p className="flex items-center justify-center gap-2 pt-2 text-xs font-bold text-slate-400">
                  <Loader className="w-3.5 h-3.5 animate-spin text-indigo-500" />
                  Loading staff directory…
                </p>
              </div>
            ) : filteredStaff.length === 0 ? (
              /* Empty state */
              <div className="bg-white rounded-[24px] border border-dashed border-slate-300 py-14 px-6 text-center">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                  <UserIcon className="w-7 h-7" />
                </div>
                <p className="mt-4 text-sm font-extrabold text-slate-800">
                  {kpis.total === 0 ? 'No staff accounts yet' : 'No matching staff found'}
                </p>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  {kpis.total === 0 ? 'Create the first staff login to get started.' : 'Try a different search or clear the filters.'}
                </p>
                <div className="mt-5 flex items-center justify-center gap-2">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white text-xs font-extrabold shadow-md shadow-indigo-500/25 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add New Staff
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden lg:block bg-white rounded-[24px] border border-slate-200/70 shadow-[0_1px_2px_rgba(16,24,40,.04)] overflow-hidden">
                  <div className="overflow-x-auto sm-scroll">
                    <table className="w-full student-grid-table text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500">
                          <th className="py-3.5 px-5">Staff Member</th>
                          <th className="py-3.5 px-4">Contact &amp; WhatsApp</th>
                          <th className="py-3.5 px-4">Role &amp; Privileges</th>
                          <th className="py-3.5 px-4">Credentials</th>
                          <th className="py-3.5 px-4">Status &amp; App</th>
                          <th className="py-3.5 px-5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredStaff.map(s => (
                          <tr key={s.id} className="group hover:bg-indigo-50/40 transition-colors">
                            <td className="py-3.5 px-5">
                              <div className="flex items-center gap-3">
                                <StaffAvatar member={s} />
                                <div className="min-w-0">
                                  <p className="font-extrabold text-slate-900 leading-tight truncate max-w-[220px]">{s.name}</p>
                                  <p className="text-[11px] font-mono text-slate-400 font-bold mt-0.5">
                                    {s.teacher?.employeeId ? `EMP: ${s.teacher.employeeId}` : `ID: ${s.id.slice(0, 8)}`}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 text-xs">
                              <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
                                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="truncate max-w-[200px]">{s.email}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(s.email, 'Email')}
                                  className="p-0.5 rounded text-slate-300 hover:text-indigo-600 opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer shrink-0 transition-opacity"
                                  title="Copy Email"
                                  aria-label="Copy email"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                              </div>
                              <div className="mt-1.5">{renderPhone(s)}</div>
                            </td>

                            <td className="py-3.5 px-4">
                              <RoleBadge role={s.role} />
                              {renderTeacherPerms(s)}
                            </td>

                            <td className="py-3.5 px-4">{renderCredential(s)}</td>

                            <td className="py-3.5 px-4">
                              <div className="flex flex-col items-start gap-1.5">
                                <StatusPill active={s.isActive} />
                                <AppPill installed={s.isAppInstalled} />
                              </div>
                            </td>

                            <td className="py-3.5 px-5 text-right">{renderActions(s)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile / tablet cards */}
                <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredStaff.map((s, i) => (
                    <div
                      key={s.id}
                      style={{ animationDelay: `${Math.min(i, 10) * 30}ms` }}
                      className="sm-fade-up bg-white rounded-[20px] border border-slate-200/70 shadow-[0_1px_2px_rgba(16,24,40,.04)] p-4 flex flex-col gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <StaffAvatar member={s} size="lg" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-extrabold text-slate-900 leading-tight truncate">{s.name}</p>
                            <StatusPill active={s.isActive} />
                          </div>
                          <p className="text-[11px] font-mono text-slate-400 font-bold mt-0.5">
                            {s.teacher?.employeeId ? `EMP: ${s.teacher.employeeId}` : `ID: ${s.id.slice(0, 8)}`}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <RoleBadge role={s.role} />
                            <AppPill installed={s.isAppInstalled} />
                          </div>
                          {renderTeacherPerms(s)}
                        </div>
                      </div>

                      <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-2.5 space-y-2 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-700 font-semibold min-w-0">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate flex-1">{s.email}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(s.email, 'Email')}
                            className="p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-white cursor-pointer shrink-0"
                            aria-label="Copy email"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {renderPhone(s)}
                          {renderCredential(s)}
                        </div>
                      </div>

                      {renderActions(s, true)}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* TAB: RBAC MATRIX & TEACHER PRIVILEGES                           */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        {activeTab === 'matrix' && (
          <div key="matrix" className="sm-fade-up space-y-4 sm:space-y-5">
            <div className="bg-white rounded-[24px] border border-slate-200/70 shadow-[0_1px_2px_rgba(16,24,40,.04)] overflow-hidden">
              <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/25 shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">Module-Wise RBAC Permission Matrix</h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      Change any permission to update ERP menus, route access &amp; API authorization instantly
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold border transition-colors ${
                      savingMatrix ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {savingMatrix ? (
                      <>
                        <Loader className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving to DB…</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Enforced Live • Auto-Saved</span>
                      </>
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={handleResetMatrix}
                    disabled={savingMatrix}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Defaults</span>
                  </button>
                </div>
              </div>

              {/* Legend */}
              <div className="px-4 sm:px-6 py-3 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-semibold text-slate-500">
                {(
                  [
                    ['Full', 'Full CRUD & Approvals'],
                    ['Manage', 'Create & Update'],
                    ['View', 'Read-Only'],
                    ['None', 'Hidden & API Blocked (403)'],
                  ] as [AccessLevel, string][]
                ).map(([lvl, txt]) => (
                  <span key={lvl} className="inline-flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${getAccessChip(lvl)}`}>{lvl}</span>
                    <span>{txt}</span>
                  </span>
                ))}
              </div>

              <div className="overflow-auto sm-scroll max-h-[70vh]">
                <table className="w-full text-left border-separate border-spacing-0 text-xs min-w-[860px]">
                  <thead>
                    <tr className="text-slate-500 font-extrabold uppercase text-[10px] tracking-wider">
                      <th className="sticky top-0 left-0 z-20 bg-white py-3.5 px-5 border-b border-slate-200 shadow-[1px_0_0_#e2e8f0]">ERP Module</th>
                      {RBAC_ROLE_ORDER.map(rKey => {
                        const meta = getMeta(rKey);
                        return (
                          <th key={rKey} className="sticky top-0 z-10 bg-white py-3.5 px-3 text-center border-b border-slate-200">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border whitespace-nowrap ${meta.badge}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                              {meta.label}
                            </span>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {RBAC_MODULES.map(mod => {
                      const rowPerms = rbacMatrix[mod.key] || {
                        SUPER_ADMIN: 'Full',
                        ADMIN: 'Full',
                        ACCOUNTANT: 'None',
                        TEACHER: 'None',
                        TRANSPORT_MANAGER: 'None',
                        SECURITY: 'None',
                        FRONT_OFFICE: 'None',
                      };
                      return (
                        <tr key={mod.key} className="group">
                          <td className="sticky left-0 z-[5] bg-white group-hover:bg-indigo-50/60 py-3 px-5 font-extrabold text-slate-800 whitespace-nowrap border-b border-slate-100 shadow-[1px_0_0_#e2e8f0] transition-colors">
                            {mod.label}
                          </td>
                          {RBAC_ROLE_ORDER.map(roleKey => {
                            const level: AccessLevel = roleKey === 'SUPER_ADMIN' ? 'Full' : (rowPerms[roleKey] || 'None');
                            if (roleKey === 'SUPER_ADMIN') {
                              return (
                                <td key={roleKey} className="py-3 px-3 text-center border-b border-slate-100 group-hover:bg-indigo-50/40 transition-colors">
                                  <span
                                    title="Super Admin always retains locked Full access"
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-800 border border-emerald-300"
                                  >
                                    <Lock className="w-2.5 h-2.5" />
                                    <span>Full</span>
                                  </span>
                                </td>
                              );
                            }
                            return (
                              <td key={roleKey} className="py-3 px-3 text-center border-b border-slate-100 group-hover:bg-indigo-50/40 transition-colors">
                                <select
                                  aria-label={`${mod.label} permission for ${ROLE_META[roleKey]?.label || roleKey}`}
                                  value={level}
                                  disabled={savingMatrix}
                                  onChange={e => handleMatrixChange(mod.key, roleKey, e.target.value as AccessLevel)}
                                  className={`appearance-none w-[84px] px-2.5 py-1 rounded-full text-[11px] font-black text-center cursor-pointer outline-none transition-all focus:ring-4 focus:ring-indigo-400/20 disabled:cursor-wait ${getAccessChip(level)}`}
                                >
                                  <option value="Full" className="bg-white text-emerald-800 font-bold">Full</option>
                                  <option value="Manage" className="bg-white text-indigo-800 font-bold">Manage</option>
                                  <option value="View" className="bg-white text-sky-800 font-bold">View</option>
                                  <option value="None" className="bg-white text-slate-600 font-bold">None</option>
                                </select>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Teacher privilege overrides */}
            <div className="bg-white rounded-[24px] border border-slate-200/70 shadow-[0_1px_2px_rgba(16,24,40,.04)] overflow-hidden">
              <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 flex items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">Live Teacher Privilege Overrides</h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      Toggle special student directory and question-paper permissions per teacher
                    </p>
                  </div>
                </div>
                <span className="shrink-0 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-extrabold tabular-nums">
                  {teachersDirectory.length} Teachers
                </span>
              </div>

              {teachersDirectory.length === 0 ? (
                <div className="p-10 text-center">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <p className="mt-3 text-xs font-bold text-slate-500">
                    No teachers found. Add teachers from the Teachers module or &ldquo;Add New Staff&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {teachersDirectory.map(t => (
                    <div
                      key={t.id}
                      className="p-4 sm:px-6 flex flex-col xl:flex-row xl:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <StaffAvatar member={t} />
                        <div className="min-w-0">
                          <p className="font-extrabold text-sm text-slate-900 truncate">{t.name}</p>
                          <p className="text-[11px] font-mono text-slate-400 truncate">
                            {t.teacher?.employeeId || t.email}
                            {t.teacher?.specialization ? ` • ${t.teacher.specialization}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {TEACHER_PERMS.map(perm => {
                          const enabled = Boolean(t.teacher?.[perm.key]);
                          return (
                            <ToggleSwitch
                              key={perm.key}
                              checked={enabled}
                              label={perm.label}
                              onChange={() => handleToggleTeacherPermission(t, perm.key, !enabled)}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── CREATE / EDIT STAFF MODAL ── */}
      <Modal open={showModal} onClose={closeStaffModal} maxWidth="max-w-2xl">
        <div className="relative px-5 sm:px-7 pt-6 pb-5 border-b border-slate-100">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#DB2777]" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/30">
                {editingStaff ? <Edit2 className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">{editingStaff ? 'Edit Staff Member' : 'Add New Staff Member'}</h3>
                <p className="text-xs text-slate-500 font-medium">
                  {editingStaff ? 'Update profile info, phone or role assignment' : 'Register an operational or teaching staff login'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeStaffModal}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveStaff} className="px-5 sm:px-7 py-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel>Full Name *</FieldLabel>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  autoFocus
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  placeholder="e.g. Rajesh Kumar"
                  className={`${inputBase} pl-10 pr-4`}
                />
              </div>
            </div>

            <div>
              <FieldLabel>Phone Number</FieldLabel>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  value={formPhone}
                  onChange={e => setFormPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className={`${inputBase} pl-10 pr-3`}
                />
              </div>
            </div>

            <div>
              <FieldLabel>Login Email / User ID *</FieldLabel>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={formEmail}
                  onChange={e => setFormEmail(e.target.value)}
                  placeholder="name@yourschool.edu.in"
                  className={`${inputBase} pl-10 pr-4`}
                />
              </div>
            </div>

            <div>
              <FieldLabel>{editingStaff ? 'New Password (Optional)' : 'Password *'}</FieldLabel>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPasswordField ? 'text' : 'password'}
                  required={!editingStaff}
                  value={formPassword}
                  onChange={e => setFormPassword(e.target.value)}
                  placeholder={editingStaff ? 'Leave blank to keep current' : '••••••••'}
                  className={`${inputBase} pl-10 pr-10 font-mono`}
                />
                <button
                  type="button"
                  onClick={() => setShowPasswordField(!showPasswordField)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-indigo-600 cursor-pointer"
                  aria-label={showPasswordField ? 'Hide password' : 'Show password'}
                >
                  {showPasswordField ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Role picker cards */}
          <div>
            <FieldLabel>Assigned Role *</FieldLabel>
            <div role="radiogroup" aria-label="Assigned role" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {FORM_ROLE_ORDER.map(roleKey => {
                const meta = getMeta(roleKey);
                const selected = formRole === roleKey;
                return (
                  <button
                    key={roleKey}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setFormRole(roleKey)}
                    className={`relative text-left p-3 rounded-xl border-2 transition-all duration-200 cursor-pointer ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50/60 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                      <span className="text-xs font-black text-slate-900">{meta.label}</span>
                    </div>
                    <p className="mt-1 text-[10.5px] font-medium text-slate-500 leading-snug">{meta.formHint}</p>
                    {selected && <CheckCircle2 className="absolute top-2.5 right-2.5 w-4 h-4 text-indigo-600" />}
                  </button>
                );
              })}
            </div>
            {formRole === 'SUPER_ADMIN' && (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                Super Admin has unrestricted access, including system settings and the danger zone.
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={closeStaffModal}
              className="sm:flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-extrabold rounded-xl cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingForm}
              className="sm:flex-[2] inline-flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] hover:brightness-110 text-white text-sm font-extrabold rounded-xl shadow-md shadow-indigo-500/25 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-all active:scale-[.99]"
            >
              {savingForm && <Loader className="w-4 h-4 animate-spin" />}
              <span>{savingForm ? 'Saving…' : editingStaff ? 'Update Staff' : 'Create Staff Account'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* ── RESET PASSWORD MODAL ── */}
      <Modal open={!!resetTarget} onClose={closeResetModal} maxWidth="max-w-md">
        {resetTarget && (
          <>
            <div className="relative px-5 sm:px-6 pt-6 pb-5 border-b border-slate-100">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500" />
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/30 shrink-0">
                    <Key className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-black text-slate-900">Reset Staff Password</h3>
                    <p className="text-xs text-slate-500 truncate">
                      {resetTarget.name} • {resetTarget.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeResetModal}
                  className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleResetPasswordSubmit} className="px-5 sm:px-6 py-5 space-y-4">
              <div>
                <FieldLabel>New Password</FieldLabel>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    autoFocus
                    minLength={6}
                    value={newPasswordValue}
                    onChange={e => setNewPasswordValue(e.target.value)}
                    placeholder="Enter new password (min 6 chars)"
                    className={`${inputBase} pl-10 pr-4 font-mono focus:border-amber-400 focus:ring-amber-500/10`}
                  />
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  {[0, 1, 2].map(i => {
                    const len = newPasswordValue.trim().length;
                    const level = len >= 12 ? 3 : len >= 8 ? 2 : len >= 6 ? 1 : 0;
                    const color = level === 3 ? 'bg-emerald-500' : level === 2 ? 'bg-amber-500' : 'bg-rose-500';
                    return <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < level ? color : 'bg-slate-200'}`} />;
                  })}
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={closeResetModal}
                  className="sm:flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-extrabold rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resettingPwd}
                  className="sm:flex-1 inline-flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-105 text-white text-sm font-extrabold rounded-xl shadow-md shadow-amber-500/25 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                >
                  {resettingPwd && <Loader className="w-4 h-4 animate-spin" />}
                  <span>{resettingPwd ? 'Updating…' : 'Update Password'}</span>
                </button>
              </div>
            </form>
          </>
        )}
      </Modal>
    </div>
  );
};

export default StaffManagement;
