import React, { useEffect, useState } from 'react';
import {
  Users,
  Search,
  Plus,
  Edit,
  Trash2,
  Key,
  Eye,
  EyeOff,
  FileText,
  Shield,
  Mail,
  Phone,
  Save,
  Copy,
  Smartphone,
  UserCheck,
  UserX,
  RefreshCw,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { Button, ConfirmDialog, Switch } from '../../components/shadcn';
import { SCHOOL_SHORT_NAME } from '../../config/branding';

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
  photoUrl?: string | null;
  isActive: boolean;
  plainPassword?: string | null;
  isAppInstalled?: boolean;
  lastAppLoginAt?: string | null;
  deviceModel?: string | null;
  teacher?: {
    id: string;
    employeeId: string;
    canEditStudents: boolean;
    canUploadQuestionPapers: boolean;
    canViewAllStudents: boolean;
  } | null;
}

const ALL_ROLES = [
  { value: '', label: 'All Roles' },
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
  { value: 'GROUP_CHAIRMAN', label: 'Chairman' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'ACCOUNTANT', label: 'Accountant' },
  { value: 'TEACHER', label: 'Teacher' },
  { value: 'TRANSPORT_MANAGER', label: 'Transport' },
  { value: 'SECURITY', label: 'Security' },
  { value: 'FRONT_OFFICE', label: 'Front Office' },
  { value: 'STUDENT', label: 'Student' },
];

const ROLE_BADGES: Record<string, string> = {
  SUPER_ADMIN: 'bg-purple-50 text-purple-700 ring-purple-200',
  GROUP_CHAIRMAN: 'bg-amber-50 text-amber-800 ring-amber-300',
  ADMIN: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  ACCOUNTANT: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  TEACHER: 'bg-sky-50 text-sky-700 ring-sky-200',
  TRANSPORT_MANAGER: 'bg-orange-50 text-orange-700 ring-orange-200',
  SECURITY: 'bg-rose-50 text-rose-700 ring-rose-200',
  FRONT_OFFICE: 'bg-teal-50 text-teal-700 ring-teal-200',
  STUDENT: 'bg-slate-100 text-slate-700 ring-slate-200',
};

const ROLE_AVATAR_GRAD: Record<string, string> = {
  SUPER_ADMIN: 'from-purple-600 to-fuchsia-600',
  GROUP_CHAIRMAN: 'from-amber-500 to-yellow-600',
  ADMIN: 'from-indigo-600 to-violet-600',
  ACCOUNTANT: 'from-emerald-500 to-teal-600',
  TEACHER: 'from-sky-500 to-blue-600',
  TRANSPORT_MANAGER: 'from-orange-500 to-amber-600',
  SECURITY: 'from-rose-500 to-pink-600',
  FRONT_OFFICE: 'from-teal-500 to-cyan-600',
  STUDENT: 'from-slate-500 to-slate-700',
};

interface Props {
  initialRoleFilter?: string;
  onUsersCountChange?: (total: number) => void;
}

export const UserManagementTab: React.FC<Props> = ({
  initialRoleFilter = '',
  onUsersCountChange,
}) => {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState(initialRoleFilter);
  const [statusFilter, setStatusFilter] = useState<'' | 'true' | 'false'>('');
  const [page, setPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [isExportingPDF, setIsExportingPDF] = useState(false);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState('ADMIN');
  const [formPhone, setFormPhone] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [canEditStudents, setCanEditStudents] = useState(false);
  const [canUploadQuestionPapers, setCanUploadQuestionPapers] = useState(false);
  const [canViewAllStudents, setCanViewAllStudents] = useState(false);
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Accessible shadcn ConfirmDialog state (replaces window.confirm)
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmText: string;
    variant: 'default' | 'destructive';
    action: () => Promise<void>;
  }>({
    open: false,
    title: '',
    description: '',
    confirmText: 'Confirm',
    variant: 'destructive',
    action: async () => {},
  });

  useEffect(() => {
    setRoleFilter(initialRoleFilter);
    setPage(1);
  }, [initialRoleFilter]);

  const fetchUsers = async (targetPage = page) => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page: targetPage, limit: 12 };
      if (search.trim()) params.search = search.trim();
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.isActive = statusFilter;

      const res: any = await api.get('/api/users', { params });
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      const metaTotal = res.data?.meta?.total ?? list.length;
      setUsers(list);
      setTotalUsers(metaTotal);
      if (!roleFilter && !search.trim() && !statusFilter) {
        onUsersCountChange?.(metaTotal);
      }
    } catch {
      toast.error('Failed to load users directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers(page);
    }, 250);
    return () => clearTimeout(timer);
  }, [page, roleFilter, statusFilter, search]);

  const openCreateModal = () => {
    setSelectedUser(null);
    setFormName('');
    setFormEmail('');
    setFormPassword('');
    setFormRole(roleFilter || 'ADMIN');
    setFormPhone('');
    setFormActive(true);
    setCanEditStudents(false);
    setCanUploadQuestionPapers(false);
    setCanViewAllStudents(false);
    setShowPasswordText(false);
    setShowModal(true);
  };

  const openEditModal = (user: UserRecord) => {
    setSelectedUser(user);
    setFormName(user.name || '');
    setFormEmail(user.email || '');
    setFormPassword(user.plainPassword || '');
    setFormRole(user.role || 'ADMIN');
    setFormPhone(user.phone || '');
    setFormActive(Boolean(user.isActive));
    setCanEditStudents(Boolean(user.teacher?.canEditStudents));
    setCanUploadQuestionPapers(Boolean(user.teacher?.canUploadQuestionPapers));
    setCanViewAllStudents(Boolean(user.teacher?.canViewAllStudents));
    setShowPasswordText(true);
    setShowModal(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload: Record<string, any> = {
        name: formName.trim(),
        email: formEmail.trim(),
        role: formRole,
        phone: formPhone.trim() || null,
        isActive: formActive,
      };
      if (formPassword) payload.password = formPassword;
      if (formRole === 'TEACHER') {
        payload.canEditStudents = canEditStudents;
        payload.canUploadQuestionPapers = canUploadQuestionPapers;
        payload.canViewAllStudents = canViewAllStudents;
      }

      if (selectedUser) {
        await api.put(`/api/users/${selectedUser.id}`, payload);
        toast.success('User updated successfully!');
      } else {
        if (!formPassword) {
          toast.error('Password is required for a new user');
          setIsSaving(false);
          return;
        }
        await api.post('/api/users', payload);
        toast.success('New user account created!');
      }
      setShowModal(false);
      fetchUsers(page);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Error saving user');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = (user: UserRecord) => {
    const nextState = !user.isActive;
    const label = nextState ? 'Activate' : 'Deactivate';
    setConfirmState({
      open: true,
      title: `${label} User Account?`,
      description: nextState
        ? `"${user.name}" will immediately regain login access to the web portal and mobile app.`
        : `"${user.name}" will be signed out and blocked from logging in until reactivated.`,
      confirmText: label,
      variant: nextState ? 'default' : 'destructive',
      action: async () => {
        try {
          await api.put(`/api/users/${user.id}`, { isActive: nextState });
          toast.success(`User ${nextState ? 'activated' : 'deactivated'}`, {
            description: user.name,
          });
          fetchUsers(page);
        } catch (err: any) {
          toast.error(err?.response?.data?.message || `Failed to ${label.toLowerCase()} user`);
        }
      },
    });
  };

  const handleHardDelete = (user: UserRecord) => {
    setConfirmState({
      open: true,
      title: 'Permanently Delete User?',
      description: `Are you sure you want to permanently delete "${user.name}" (${user.email})? This action cannot be undone.`,
      confirmText: 'Delete Permanently',
      variant: 'destructive',
      action: async () => {
        try {
          await api.delete(`/api/users/${user.id}?hard=true`);
          toast.success('User permanently deleted', {
            description: user.email,
          });
          fetchUsers(page);
        } catch (err: any) {
          toast.error(err?.response?.data?.message || 'Failed to delete user');
        }
      },
    });
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => toast.success(`${label} copied!`))
      .catch(() => toast.error('Copy failed'));
  };

  const handleExportPasswordsPDF = async () => {
    setIsExportingPDF(true);
    try {
      const res: any = await api.get('/api/students/export-credentials');
      const students: any[] = res.data?.data || res.data || [];
      if (!students.length) {
        toast.error('No student credentials found to export');
        return;
      }

      const { default: jsPDF } = await import('jspdf');
      const autoTableModule: any = await import('jspdf-autotable');
      const autoTable = autoTableModule.default || autoTableModule;

      const doc = new jsPDF();
      doc.setFontSize(18);
      doc.setTextColor(30, 27, 75);
      doc.text(SCHOOL_SHORT_NAME, 14, 15);
      doc.setFontSize(12);
      doc.setTextColor(100);
      doc.text('Student Login Credentials Report (Class-wise)', 14, 23);
      doc.setFontSize(9);
      doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN')}`, 14, 28);

      const grouped: Record<string, any[]> = {};
      students.forEach((st) => {
        const cls = st.className || 'Unassigned';
        if (!grouped[cls]) grouped[cls] = [];
        grouped[cls].push(st);
      });

      let startY = 35;
      Object.keys(grouped).forEach((className) => {
        if (startY > 250) {
          doc.addPage();
          startY = 15;
        }
        doc.setFontSize(12);
        doc.setTextColor(37, 99, 235);
        doc.setFont('helvetica', 'bold');
        doc.text(`Class: ${className}`, 14, startY);
        startY += 4;

        autoTable(doc, {
          startY,
          head: [['S.No', 'Student Name', 'Login Details (ID)', 'Password']],
          body: grouped[className].map((st, idx) => [
            idx + 1,
            st.name,
            st.loginId,
            st.password,
          ]),
          theme: 'grid',
          headStyles: { fillColor: [30, 27, 75], textColor: [255, 255, 255], fontStyle: 'bold' },
          styles: { fontSize: 9, cellPadding: 3 },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          margin: { left: 14, right: 14 },
        });
        startY = (doc as any).lastAutoTable.finalY + 10;
      });

      doc.save(`Student_Passwords_${new Date().toISOString().slice(0, 10)}.pdf`);
      toast.success('Student credentials PDF downloaded!');
    } catch {
      toast.error('Failed to export PDF');
    } finally {
      setIsExportingPDF(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalUsers / 12));

  return (
    <div className="h-full flex flex-col gap-3">
      {/* Top Toolbar */}
      <div className="shrink-0 bg-white/90 backdrop-blur rounded-2xl ring-1 ring-slate-200/70 shadow-sm p-3.5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-indigo-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, email, or phone..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 ring-1 ring-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as '' | 'true' | 'false');
                setPage(1);
              }}
              className="bg-slate-50 ring-1 ring-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
            >
              <option value="">All Status</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 justify-end">
            <button
              type="button"
              onClick={() => fetchUsers(page)}
              className="p-2 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 ring-1 ring-slate-200 cursor-pointer transition-colors"
              title="Refresh Users"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleExportPasswordsPDF}
              disabled={isExportingPDF}
              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200 font-extrabold py-2 px-3.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{isExportingPDF ? 'Exporting...' : 'Export Passwords PDF'}</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:opacity-95 text-white font-extrabold py-2 px-4 rounded-xl text-xs shadow-md shadow-indigo-500/25 flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create User</span>
            </button>
          </div>
        </div>

        {/* Role Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          {ALL_ROLES.map((r) => {
            const active = roleFilter === r.value;
            return (
              <button
                key={r.value || 'ALL'}
                type="button"
                onClick={() => {
                  setRoleFilter(r.value);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-indigo-50 hover:text-indigo-700'
                }`}
              >
                {r.label}
              </button>
            );
          })}
          <span className="ml-auto text-[11px] font-black text-slate-400 whitespace-nowrap pl-2">
            {totalUsers} Total
          </span>
        </div>
      </div>

      {/* Table Card */}
      <div className="flex-1 min-h-0 flex flex-col bg-white/90 backdrop-blur ring-1 ring-slate-200/70 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex-1 flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-auto">
            <table className="w-full text-xs sm:text-sm text-left border-collapse">
              <thead className="sticky top-0 z-10">
                <tr className="bg-gradient-to-r from-indigo-50 via-violet-50 to-fuchsia-50 text-slate-700 font-black text-[11px] uppercase tracking-wider">
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Login ID &amp; Phone</th>
                  <th className="px-4 py-3">Password</th>
                  <th className="px-4 py-3">Role &amp; Flags</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-bold text-xs">
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => {
                    const pwdDisplay =
                      user.plainPassword || (user.role === 'STUDENT' ? 'Student2026' : '••••••••');
                    return (
                      <tr key={user.id} className="hover:bg-indigo-50/40 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-9 h-9 rounded-xl bg-gradient-to-br ${
                                ROLE_AVATAR_GRAD[user.role] || ROLE_AVATAR_GRAD.STUDENT
                              } text-white text-xs font-black flex items-center justify-center shrink-0 shadow-xs`}
                            >
                              {String(user.name || '?').charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="font-extrabold text-slate-900 truncate max-w-[190px]">
                                {user.name}
                              </p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {user.teacher?.employeeId && (
                                  <span className="text-[10px] font-bold text-slate-400">
                                    ID: {user.teacher.employeeId}
                                  </span>
                                )}
                                {user.isAppInstalled && (
                                  <span
                                    className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md ring-1 ring-emerald-200"
                                    title={user.deviceModel || 'Mobile app installed'}
                                  >
                                    <Smartphone className="w-2.5 h-2.5" /> App
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <p className="text-xs font-bold text-slate-700 truncate max-w-[200px]">
                            {user.email}
                          </p>
                          {user.phone && (
                            <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                              {user.phone}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <div className="inline-flex items-center gap-1.5">
                            <span className="font-mono font-bold text-indigo-800 bg-indigo-50 px-2 py-1 rounded-lg ring-1 ring-indigo-100 text-xs">
                              {pwdDisplay}
                            </span>
                            {user.plainPassword && (
                              <button
                                type="button"
                                onClick={() => handleCopy(user.plainPassword || '', 'Password')}
                                className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                                title="Copy password"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="space-y-1">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black ring-1 ${
                                ROLE_BADGES[user.role] || ROLE_BADGES.STUDENT
                              }`}
                            >
                              {user.role.replace('_', ' ')}
                            </span>
                            {user.role === 'TEACHER' && user.teacher && (
                              <div className="flex flex-wrap gap-1">
                                {user.teacher.canEditStudents && (
                                  <span className="text-[9px] font-bold bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded ring-1 ring-sky-200">
                                    Edit Students
                                  </span>
                                )}
                                {user.teacher.canUploadQuestionPapers && (
                                  <span className="text-[9px] font-bold bg-violet-50 text-violet-700 px-1.5 py-0.5 rounded ring-1 ring-violet-200">
                                    Q-Papers
                                  </span>
                                )}
                                {user.teacher.canViewAllStudents && (
                                  <span className="text-[9px] font-bold bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded ring-1 ring-emerald-200">
                                    All Students
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${
                              user.isActive ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                user.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                              }`}
                            />
                            {user.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(user)}
                              title="Edit User"
                              className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(user)}
                              title={user.isActive ? 'Deactivate User' : 'Activate User'}
                              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                                user.isActive
                                  ? 'text-slate-500 hover:text-amber-600 hover:bg-amber-50'
                                  : 'text-emerald-600 hover:bg-emerald-50'
                              }`}
                            >
                              {user.isActive ? (
                                <UserX className="w-4 h-4" />
                              ) : (
                                <UserCheck className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleHardDelete(user)}
                              title="Permanent Delete"
                              className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalUsers > 12 && (
          <div className="shrink-0 flex items-center justify-between px-4 py-2.5 bg-slate-50/80 border-t border-slate-100">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3.5 py-1.5 bg-white ring-1 ring-slate-200 rounded-xl text-xs font-extrabold text-slate-700 disabled:opacity-40 hover:bg-indigo-50 cursor-pointer"
            >
              Previous
            </button>
            <span className="text-xs font-extrabold text-slate-500">
              Page {page} of {totalPages} ({totalUsers} Total)
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3.5 py-1.5 bg-white ring-1 ring-slate-200 rounded-xl text-xs font-extrabold text-slate-700 disabled:opacity-40 hover:bg-indigo-50 cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Create / Edit User Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-indigo-950/40 backdrop-blur-sm">
          <div className="fixed inset-0" onClick={() => setShowModal(false)} />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-4 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  {selectedUser ? 'Edit User Account' : 'Create User Account'}
                </h3>
                <p className="text-xs text-white/80 mt-0.5 font-medium">
                  Manage credentials, role assignment, and status
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Principal John Doe"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 ring-1 ring-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                  Login ID (Email / Student ID) *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-rose-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="e.g. staff@yourschool.edu.in"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 ring-1 ring-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                  Password{' '}
                  {selectedUser && (
                    <span className="text-slate-400 font-normal normal-case">
                      (Leave blank to keep existing)
                    </span>
                  )}
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-amber-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPasswordText ? 'text' : 'password'}
                    required={!selectedUser}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 ring-1 ring-slate-200 rounded-xl text-sm font-mono font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordText((v) => !v)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-indigo-600 cursor-pointer"
                  >
                    {showPasswordText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                    Security Role
                  </label>
                  <div className="relative">
                    <Shield className="w-4 h-4 text-violet-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <select
                      value={formRole}
                      onChange={(e) => setFormRole(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 ring-1 ring-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
                    >
                      {ALL_ROLES.filter((r) => r.value !== '').map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                    Phone (Optional)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-emerald-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      placeholder="+91 XXXXXXXXXX"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 ring-1 ring-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/40"
                    />
                  </div>
                </div>
              </div>

              {selectedUser && (
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <p className="text-xs font-bold text-slate-800">Account Active Status</p>
                    <p className="text-[11px] text-slate-500">
                      Inactive users cannot log in to web or mobile app
                    </p>
                  </div>
                  <Switch checked={formActive} onCheckedChange={setFormActive} />
                </div>
              )}

              {formRole === 'TEACHER' && selectedUser && (
                <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-200 space-y-3">
                  <p className="text-[11px] font-black uppercase tracking-wider text-sky-800">
                    Teacher Special Permissions
                  </p>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Can Edit Student Profiles</span>
                    <Switch checked={canEditStudents} onCheckedChange={setCanEditStudents} />
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Can Upload Question Papers</span>
                    <Switch checked={canUploadQuestionPapers} onCheckedChange={setCanUploadQuestionPapers} />
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Can View All School Students</span>
                    <Switch checked={canViewAllStudents} onCheckedChange={setCanViewAllStudents} />
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowModal(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="gradient"
                  disabled={isSaving}
                  className="flex-1"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : 'Save User'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmState.open}
        onOpenChange={(open) => setConfirmState((prev) => ({ ...prev, open }))}
        title={confirmState.title}
        description={confirmState.description}
        confirmText={confirmState.confirmText}
        variant={confirmState.variant}
        onConfirm={confirmState.action}
      />
    </div>
  );
};
