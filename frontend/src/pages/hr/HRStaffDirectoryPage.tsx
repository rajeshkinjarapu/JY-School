import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Edit3,
  FileText,
  GraduationCap,
  IdCard,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { getPhotoUrl } from '../../utils/photo';

interface UnifiedStaffItem {
  id: string;
  staffType: 'TEACHER' | 'STAFF';
  employeeCode: string;
  fullName: string;
  phone: string;
  email: string;
  category: string;
  departmentName: string;
  designationName: string;
  qualification?: string;
  gender?: string;
  joiningDate?: string;
  basicSalary?: number;
  status: string;
  photoUrl?: string | null;
  address?: string;
  notes?: string;
  docsCount: number;
}

interface DepartmentItem {
  id: string;
  name: string;
  code: string;
}

interface DesignationItem {
  id: string;
  name: string;
  category: string;
}

const CATEGORIES = ['ALL', 'TEACHING', 'NON_TEACHING', 'SUPPORT', 'TRANSPORT'];

const AVATAR_TONES = [
  'from-indigo-500 to-violet-600',
  'from-emerald-500 to-teal-600',
  'from-sky-500 to-blue-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
];

export const HRStaffDirectoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [staffList, setStaffList] = useState<UnifiedStaffItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [designations, setDesignations] = useState<DesignationItem[]>([]);

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const [showAddModal, setShowAddModal] = useState<boolean>(searchParams.get('add') === '1');
  const [editingItem, setEditingItem] = useState<UnifiedStaffItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    employeeCode: '',
    fullName: '',
    phone: '',
    email: '',
    category: 'NON_TEACHING',
    departmentName: 'Administration & Accounts',
    designationName: 'Accountant',
    gender: 'MALE',
    joiningDate: new Date().toISOString().slice(0, 10),
    basicSalary: '15000',
    status: 'ACTIVE',
    address: '',
    notes: '',
  });

  const loadAll = async () => {
    try {
      setLoading(true);
      const [staffRes, deptRes, desigRes]: any = await Promise.all([
        api.get('/api/hr/staff'),
        api.get('/api/hr/departments'),
        api.get('/api/hr/designations'),
      ]);
      setStaffList(Array.isArray(staffRes?.data) ? staffRes.data : []);
      setDepartments(Array.isArray(deptRes?.data) ? deptRes.data : []);
      setDesignations(Array.isArray(desigRes?.data) ? desigRes.data : []);
    } catch {
      toast.error('Failed to load staff directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const stats = useMemo(() => {
    const total = staffList.length;
    const teaching = staffList.filter((s) => s.category === 'TEACHING').length;
    const nonTeaching = staffList.filter((s) => s.category !== 'TEACHING').length;
    const active = staffList.filter((s) => s.status === 'ACTIVE').length;
    return { total, teaching, nonTeaching, active };
  }, [staffList]);

  const deptNames = useMemo(() => {
    const set = new Set<string>();
    staffList.forEach((s) => {
      if (s.departmentName) set.add(s.departmentName);
    });
    return Array.from(set).sort();
  }, [staffList]);

  const filteredStaff = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return staffList.filter((s) => {
      if (categoryFilter !== 'ALL' && s.category !== categoryFilter) return false;
      if (deptFilter !== 'ALL' && s.departmentName !== deptFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.employeeCode.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.designationName.toLowerCase().includes(q) ||
        s.departmentName.toLowerCase().includes(q)
      );
    });
  }, [staffList, categoryFilter, deptFilter, searchTerm]);

  const openAddNonTeaching = () => {
    setEditingItem(null);
    setForm({
      employeeCode: '',
      fullName: '',
      phone: '',
      email: '',
      category: 'NON_TEACHING',
      departmentName: departments[4]?.name || departments[0]?.name || 'Administration & Accounts',
      designationName: designations.find((d) => d.category !== 'TEACHING')?.name || 'Office Clerk',
      gender: 'MALE',
      joiningDate: new Date().toISOString().slice(0, 10),
      basicSalary: '15000',
      status: 'ACTIVE',
      address: '',
      notes: '',
    });
    setShowAddModal(true);
  };

  const openEditNonTeaching = (item: UnifiedStaffItem) => {
    setEditingItem(item);
    setForm({
      employeeCode: item.employeeCode,
      fullName: item.fullName,
      phone: item.phone,
      email: item.email,
      category: item.category,
      departmentName: item.departmentName,
      designationName: item.designationName,
      gender: item.gender || 'MALE',
      joiningDate: item.joiningDate || '',
      basicSalary: String(item.basicSalary ?? 0),
      status: item.status || 'ACTIVE',
      address: item.address || '',
      notes: item.notes || '',
    });
    setShowAddModal(true);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      toast.error('Full name is required');
      return;
    }
    try {
      setSaving(true);
      if (editingItem) {
        await api.put(`/api/hr/staff/${editingItem.id}`, {
          ...form,
          basicSalary: Number(form.basicSalary) || 0,
        });
        toast.success('Staff profile updated');
      } else {
        await api.post('/api/hr/staff', {
          ...form,
          basicSalary: Number(form.basicSalary) || 0,
        });
        toast.success('New staff member added');
      }
      setShowAddModal(false);
      await loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save staff member');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNonTeaching = async (item: UnifiedStaffItem) => {
    if (!window.confirm(`Remove ${item.fullName} (${item.employeeCode}) from staff roster?`)) return;
    try {
      await api.delete(`/api/hr/staff/${item.id}`);
      toast.success('Staff member removed');
      setStaffList((prev) => prev.filter((s) => s.id !== item.id));
    } catch {
      toast.error('Failed to delete staff member');
    }
  };

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Staff Directory & Categories"
        icon={<Users className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/hr')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              HR Hub
            </button>
            <button
              type="button"
              onClick={() => navigate('/teachers/new')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              + Add Teacher
            </button>
            <button
              type="button"
              onClick={openAddNonTeaching}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-black shadow-xs cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              + Add Non-Teaching Staff
            </button>
          </div>
        }
      />

      <div className="max-w-[1440px] mx-auto p-4 sm:p-6 space-y-5">
        {/* 4 Pastel KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`text-left px-5 py-4 rounded-2xl bg-[#EAF3FF] border shadow-2xs transition-all cursor-pointer flex items-center gap-4 ${
              categoryFilter === 'ALL' ? 'border-[#0B63CE] ring-2 ring-blue-200/70' : 'border-[#CFE2FF]'
            }`}
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-blue-200/70 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6 text-[#0B63CE]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#1E3A8A]">All Staff</div>
              <div className="text-2xl font-black text-[#0F172A] tabular-nums">{stats.total}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setCategoryFilter('TEACHING')}
            className={`text-left px-5 py-4 rounded-2xl bg-[#EEF2FF] border shadow-2xs transition-all cursor-pointer flex items-center gap-4 ${
              categoryFilter === 'TEACHING' ? 'border-indigo-500 ring-2 ring-indigo-200/70' : 'border-indigo-200'
            }`}
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-indigo-200/80 flex items-center justify-center shrink-0">
              <GraduationCap className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <div className="text-xs font-bold text-indigo-900">Teaching Staff</div>
              <div className="text-2xl font-black text-[#0F172A] tabular-nums">{stats.teaching}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setCategoryFilter('NON_TEACHING')}
            className={`text-left px-5 py-4 rounded-2xl bg-[#FEF6DC] border shadow-2xs transition-all cursor-pointer flex items-center gap-4 ${
              categoryFilter === 'NON_TEACHING' ? 'border-amber-500 ring-2 ring-amber-200/70' : 'border-[#FDE68A]'
            }`}
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-amber-200/80 flex items-center justify-center shrink-0">
              <Briefcase className="w-6 h-6 text-[#D97706]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#78350F]">Non-Teaching &amp; Ops</div>
              <div className="text-2xl font-black text-[#0F172A] tabular-nums">{stats.nonTeaching}</div>
            </div>
          </button>

          <div className="px-5 py-4 rounded-2xl bg-[#E7F9EE] border border-[#BBF7D0] shadow-2xs flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-emerald-200/80 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-[#059669]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#064E3B]">Active Roster</div>
              <div className="text-2xl font-black text-[#0F172A] tabular-nums">{stats.active}</div>
            </div>
          </div>
        </div>

        {/* Search & Filters + Unified Table */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 bg-[#FAF9FF] border-b border-slate-200/70 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by staff name, employee ID, phone, department..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400 shadow-2xs"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'ALL' ? 'All Categories' : c.replace('_', ' ')}
                </option>
              ))}
            </select>

            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer outline-none max-w-[220px]"
            >
              <option value="ALL">All Departments</option>
              {deptNames.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
                  <th className="py-3.5 px-5 w-12">#</th>
                  <th className="py-3.5 px-5">Staff Member</th>
                  <th className="py-3.5 px-5">Category &amp; Dept</th>
                  <th className="py-3.5 px-5">Contact</th>
                  <th className="py-3.5 px-5 text-center">Docs</th>
                  <th className="py-3.5 px-5 text-center">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center">
                      <RefreshCw className="w-6 h-6 text-[#0B63CE] animate-spin mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-500">Loading staff roster...</p>
                    </td>
                  </tr>
                ) : filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center space-y-2">
                      <Users className="w-9 h-9 text-slate-300 mx-auto" />
                      <p className="text-sm font-black text-slate-700">No staff records match filter</p>
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((s, idx) => {
                    const photo = getPhotoUrl(s.photoUrl || undefined);
                    const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
                    return (
                      <tr key={`${s.staffType}-${s.id}`} className="hover:bg-slate-50/90 transition-colors">
                        <td className="py-3.5 px-5 font-bold text-slate-400 text-xs">{idx + 1}</td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            {photo ? (
                              <img
                                src={photo}
                                alt={s.fullName}
                                className="w-10 h-10 rounded-2xl object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div
                                className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${tone} text-white font-black text-xs flex items-center justify-center shrink-0`}
                              >
                                {s.fullName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-extrabold text-slate-900 truncate">{s.fullName}</div>
                              <div className="text-[11px] font-mono font-bold text-[#0B63CE]">
                                {s.employeeCode} · {s.designationName}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-5">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-black border ${
                              s.category === 'TEACHING'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {s.category.replace('_', ' ')}
                          </span>
                          <div className="text-xs font-semibold text-slate-600 mt-1 flex items-center gap-1">
                            <Building2 className="w-3 h-3 text-slate-400" />
                            {s.departmentName}
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-xs">
                          {s.phone && (
                            <div className="font-bold text-slate-800 flex items-center gap-1.5">
                              <Phone className="w-3 h-3 text-emerald-600" />
                              {s.phone}
                            </div>
                          )}
                          {s.email && (
                            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                              <Mail className="w-3 h-3 text-slate-400" />
                              {s.email}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          <button
                            type="button"
                            onClick={() => navigate(`/hr/setup?tab=DOCUMENTS&staffId=${s.id}`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold cursor-pointer"
                          >
                            <FileText className="w-3 h-3" />
                            {s.docsCount}
                          </button>
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                              s.status === 'ACTIVE'
                                ? 'bg-[#DCFCE7] text-[#15803D] border border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {s.staffType === 'TEACHER' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/teachers/${s.id}`)}
                                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-bold cursor-pointer"
                                >
                                  Profile
                                </button>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/teachers/${s.id}/edit`)}
                                  className="p-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 cursor-pointer"
                                  title="Edit Teacher"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditNonTeaching(s)}
                                  className="p-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 cursor-pointer"
                                  title="Edit Staff"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteNonTeaching(s)}
                                  className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                                  title="Delete Staff"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => navigate('/id-cards')}
                              className="p-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                              title="Staff ID Card"
                            >
                              <IdCard className="w-3.5 h-3.5" />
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
        </div>
      </div>

      {/* Light-Theme Modal: Add / Edit Non-Teaching & Support Staff */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-600/35 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-[#FAF9FF] border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">
                {editingItem ? 'Edit Non-Teaching Staff' : 'Add Non-Teaching / Support Staff'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveStaff} className="p-6 space-y-3.5 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Employee Code (Auto if blank)
                  </label>
                  <input
                    type="text"
                    disabled={Boolean(editingItem)}
                    value={form.employeeCode}
                    onChange={(e) => setForm((p) => ({ ...p, employeeCode: e.target.value }))}
                    placeholder="e.g. STF-001"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Staff Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="NON_TEACHING">Non-Teaching / Office</option>
                    <option value="SUPPORT">Support / Lab / Security</option>
                    <option value="TRANSPORT">Transport / Driver</option>
                    <option value="ADMIN">Administration</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Department</label>
                  <select
                    value={form.departmentName}
                    onChange={(e) => setForm((p) => ({ ...p, departmentName: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Designation</label>
                  <select
                    value={form.designationName}
                    onChange={(e) => setForm((p) => ({ ...p, designationName: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    {designations.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Basic Salary (₹)</label>
                  <input
                    type="number"
                    value={form.basicSalary}
                    onChange={(e) => setForm((p) => ({ ...p, basicSalary: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={form.joiningDate}
                    onChange={(e) => setForm((p) => ({ ...p, joiningDate: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#0B63CE] hover:bg-[#0952AD] text-white text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingItem ? 'Update Staff' : 'Save Staff Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default HRStaffDirectoryPage;
