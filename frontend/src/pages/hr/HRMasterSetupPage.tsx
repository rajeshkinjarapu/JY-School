import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  FolderOpen,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface DeptItem {
  id: string;
  name: string;
  code: string;
  headName: string;
  description: string;
}

interface DesigItem {
  id: string;
  name: string;
  category: string;
  levelOrder: number;
}

interface StaffOption {
  id: string;
  staffType: 'TEACHER' | 'STAFF';
  employeeCode: string;
  fullName: string;
  designationName: string;
}

interface DocItem {
  id: string;
  staffType: string;
  staffId: string;
  staffName: string;
  docType: string;
  docTitle: string;
  docNumber: string;
  fileUrl: string;
  isVerified: boolean;
  verifiedBy: string;
  remarks: string;
  uploadedAt: string;
}

type SetupTab = 'DEPARTMENTS' | 'DESIGNATIONS' | 'DOCUMENTS';

const resolveUrl = (url: string) => {
  if (!url) return '';
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  if (typeof window !== 'undefined' && window.location.protocol === 'https:') {
    return `/${url.replace(/^\//, '')}`;
  }
  const base = (api.defaults.baseURL || 'http://66.116.252.191:19998').replace(/\/$/, '');
  return `${base}/${url.replace(/^\//, '')}`;
};

export const HRMasterSetupPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab')?.toUpperCase() as SetupTab) || 'DEPARTMENTS';
  const initialStaffId = searchParams.get('staffId') || '';

  const [activeTab, setActiveTab] = useState<SetupTab>(
    ['DEPARTMENTS', 'DESIGNATIONS', 'DOCUMENTS'].includes(initialTab) ? initialTab : 'DEPARTMENTS'
  );
  const [loading, setLoading] = useState(true);

  const [departments, setDepartments] = useState<DeptItem[]>([]);
  const [designations, setDesignations] = useState<DesigItem[]>([]);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);
  const [documents, setDocuments] = useState<DocItem[]>([]);

  // Dept form
  const [deptForm, setDeptForm] = useState({ name: '', code: '', headName: '', description: '' });
  const [savingDept, setSavingDept] = useState(false);

  // Desig form
  const [desigForm, setDesigForm] = useState({ name: '', category: 'TEACHING', levelOrder: '5' });
  const [savingDesig, setSavingDesig] = useState(false);

  // Document form
  const [docStaffFilter, setDocStaffFilter] = useState<string>(initialStaffId || 'ALL');
  const [docForm, setDocForm] = useState({
    staffKey: initialStaffId ? '' : '',
    docType: 'AADHAAR',
    docTitle: 'Aadhaar Card',
    docNumber: '',
    fileUrl: '',
    remarks: '',
  });
  const [uploadingFile, setUploadingFile] = useState(false);
  const [savingDoc, setSavingDoc] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [deptRes, desigRes, staffRes, docsRes]: any = await Promise.all([
        api.get('/api/hr/departments'),
        api.get('/api/hr/designations'),
        api.get('/api/hr/staff'),
        api.get('/api/hr/documents'),
      ]);
      const stList: StaffOption[] = Array.isArray(staffRes?.data) ? staffRes.data : [];
      setDepartments(Array.isArray(deptRes?.data) ? deptRes.data : []);
      setDesignations(Array.isArray(desigRes?.data) ? desigRes.data : []);
      setStaffList(stList);
      setDocuments(Array.isArray(docsRes?.data) ? docsRes.data : []);

      if (initialStaffId && stList.length > 0) {
        const match = stList.find((s) => s.id === initialStaffId);
        if (match) {
          setDocForm((p) => ({ ...p, staffKey: `${match.staffType}__${match.id}` }));
        }
      }
    } catch {
      toast.error('Failed to load HR setup data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchTab = (t: SetupTab) => {
    setActiveTab(t);
    setSearchParams({ tab: t });
  };

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptForm.name.trim()) return;
    try {
      setSavingDept(true);
      await api.post('/api/hr/departments', deptForm);
      toast.success('Department added');
      setDeptForm({ name: '', code: '', headName: '', description: '' });
      await loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add department');
    } finally {
      setSavingDept(false);
    }
  };

  const handleDeleteDept = async (id: string, name: string) => {
    if (!window.confirm(`Delete department "${name}"?`)) return;
    try {
      await api.delete(`/api/hr/departments/${id}`);
      setDepartments((p) => p.filter((d) => d.id !== id));
      toast.success('Department deleted');
    } catch {
      toast.error('Failed to delete department');
    }
  };

  const handleCreateDesig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desigForm.name.trim()) return;
    try {
      setSavingDesig(true);
      await api.post('/api/hr/designations', desigForm);
      toast.success('Designation added');
      setDesigForm({ name: '', category: 'TEACHING', levelOrder: '5' });
      await loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add designation');
    } finally {
      setSavingDesig(false);
    }
  };

  const handleDeleteDesig = async (id: string, name: string) => {
    if (!window.confirm(`Delete designation "${name}"?`)) return;
    try {
      await api.delete(`/api/hr/designations/${id}`);
      setDesignations((p) => p.filter((d) => d.id !== id));
      toast.success('Designation deleted');
    } catch {
      toast.error('Failed to delete designation');
    }
  };

  const handleDocFileUpload = async (file?: File) => {
    if (!file) return;
    try {
      setUploadingFile(true);
      const fd = new FormData();
      fd.append('file', file);
      const res: any = await api.post('/api/uploads', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res?.data?.url || res?.url || res?.data?.fileUrl || '';
      if (!url) {
        toast.error('Upload did not return file URL');
        return;
      }
      setDocForm((p) => ({ ...p, fileUrl: url }));
      toast.success('File uploaded!');
    } catch {
      toast.error('Failed to upload document file');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docForm.staffKey || !docForm.fileUrl) {
      toast.error('Please select a staff member and upload a document file');
      return;
    }
    const [staffType, staffId] = docForm.staffKey.split('__');
    const matchedStaff = staffList.find((s) => s.id === staffId && s.staffType === staffType);
    try {
      setSavingDoc(true);
      await api.post('/api/hr/documents', {
        staffType,
        staffId,
        staffName: matchedStaff?.fullName || 'Staff Member',
        docType: docForm.docType,
        docTitle: docForm.docTitle || docForm.docType,
        docNumber: docForm.docNumber,
        fileUrl: docForm.fileUrl,
        remarks: docForm.remarks,
      });
      toast.success('Document saved to Staff Vault');
      setDocForm((p) => ({ ...p, docNumber: '', fileUrl: '', remarks: '' }));
      await loadAll();
    } catch {
      toast.error('Failed to save document');
    } finally {
      setSavingDoc(false);
    }
  };

  const handleToggleVerify = async (doc: DocItem) => {
    try {
      await api.patch(`/api/hr/documents/${doc.id}/verify`, { isVerified: !doc.isVerified });
      setDocuments((prev) =>
        prev.map((d) => (d.id === doc.id ? { ...d, isVerified: !d.isVerified } : d))
      );
      toast.success(!doc.isVerified ? 'Document verified' : 'Verification removed');
    } catch {
      toast.error('Failed to update verification status');
    }
  };

  const handleDeleteDoc = async (doc: DocItem) => {
    if (!window.confirm(`Delete "${doc.docTitle}" for ${doc.staffName}?`)) return;
    try {
      await api.delete(`/api/hr/documents/${doc.id}`);
      setDocuments((p) => p.filter((d) => d.id !== doc.id));
      toast.success('Document deleted');
    } catch {
      toast.error('Failed to delete document');
    }
  };

  const filteredDocuments = useMemo(() => {
    if (docStaffFilter === 'ALL') return documents;
    return documents.filter((d) => d.staffId === docStaffFilter);
  }, [documents, docStaffFilter]);

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Departments, Designations & Documents Vault"
        icon={<Building2 className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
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
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="max-w-[1440px] mx-auto p-4 sm:p-6 space-y-5">
        {/* Clean Sub-Nav Pills */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-2 shadow-2xs flex flex-wrap gap-2">
          {[
            { key: 'DEPARTMENTS' as SetupTab, label: `Departments (${departments.length})`, icon: Building2 },
            { key: 'DESIGNATIONS' as SetupTab, label: `Designations & Categories (${designations.length})`, icon: Award },
            { key: 'DOCUMENTS' as SetupTab, label: `Staff Documents Vault (${documents.length})`, icon: FolderOpen },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => switchTab(t.key)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  active
                    ? 'bg-[#0B63CE] text-white shadow-xs'
                    : 'bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: DEPARTMENTS */}
        {activeTab === 'DEPARTMENTS' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleCreateDept}
              className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3.5 h-fit"
            >
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#0B63CE]" />
                Add New Department
              </h3>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Department Name *</label>
                <input
                  type="text"
                  required
                  value={deptForm.name}
                  onChange={(e) => setDeptForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Computer Science"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Short Code</label>
                  <input
                    type="text"
                    value={deptForm.code}
                    onChange={(e) => setDeptForm((p) => ({ ...p, code: e.target.value }))}
                    placeholder="e.g. CSE"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">HOD / Lead</label>
                  <input
                    type="text"
                    value={deptForm.headName}
                    onChange={(e) => setDeptForm((p) => ({ ...p, headName: e.target.value }))}
                    placeholder="Optional"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  value={deptForm.description}
                  onChange={(e) => setDeptForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Subjects or wing coverage"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingDept}
                className="w-full py-2.5 rounded-xl bg-[#0B63CE] hover:bg-[#0952AD] text-white text-xs font-black cursor-pointer disabled:opacity-60"
              >
                {savingDept ? 'Saving...' : 'Create Department'}
              </button>
            </form>

            <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
                Configured School Departments ({departments.length})
              </div>
              <div className="divide-y divide-slate-100">
                {departments.map((d) => (
                  <div key={d.id} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900">{d.name}</span>
                        {d.code && (
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black">
                            {d.code}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {d.headName ? `HOD: ${d.headName} · ` : ''}
                        {d.description || 'School Department'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteDept(d.id, d.name)}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DESIGNATIONS & CATEGORIES */}
        {activeTab === 'DESIGNATIONS' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleCreateDesig}
              className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3.5 h-fit"
            >
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#0B63CE]" />
                Add Designation
              </h3>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Designation Title *</label>
                <input
                  type="text"
                  required
                  value={desigForm.name}
                  onChange={(e) => setDesigForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Academic Coordinator"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Staff Category</label>
                <select
                  value={desigForm.category}
                  onChange={(e) => setDesigForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                >
                  <option value="TEACHING">TEACHING</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="NON_TEACHING">NON_TEACHING</option>
                  <option value="SUPPORT">SUPPORT</option>
                  <option value="TRANSPORT">TRANSPORT</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={savingDesig}
                className="w-full py-2.5 rounded-xl bg-[#0B63CE] hover:bg-[#0952AD] text-white text-xs font-black cursor-pointer disabled:opacity-60"
              >
                {savingDesig ? 'Saving...' : 'Create Designation'}
              </button>
            </form>

            <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
                Designations &amp; Categories ({designations.length})
              </div>
              <div className="divide-y divide-slate-100">
                {designations.map((d) => (
                  <div key={d.id} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50">
                    <div className="flex items-center gap-2.5">
                      <span className="font-extrabold text-sm text-slate-900">{d.name}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black">
                        {d.category}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteDesig(d.id, d.name)}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: STAFF DOCUMENTS VAULT */}
        {activeTab === 'DOCUMENTS' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleCreateDoc}
              className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3.5 h-fit"
            >
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#0B63CE]" />
                Upload Staff Document
              </h3>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Staff Member *</label>
                <select
                  required
                  value={docForm.staffKey}
                  onChange={(e) => setDocForm((p) => ({ ...p, staffKey: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                >
                  <option value="">-- Choose Teacher / Staff --</option>
                  {staffList.map((s) => (
                    <option key={`${s.staffType}__${s.id}`} value={`${s.staffType}__${s.id}`}>
                      {s.fullName} ({s.employeeCode})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Document Type</label>
                  <select
                    value={docForm.docType}
                    onChange={(e) => setDocForm((p) => ({ ...p, docType: e.target.value, docTitle: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="AADHAAR">Aadhaar Card</option>
                    <option value="PAN">PAN Card</option>
                    <option value="DEGREE">Degree / B.Ed</option>
                    <option value="APPOINTMENT">Appointment Letter</option>
                    <option value="EXPERIENCE">Experience Cert.</option>
                    <option value="RESUME">Resume / CV</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Doc Number</label>
                  <input
                    type="text"
                    value={docForm.docNumber}
                    onChange={(e) => setDocForm((p) => ({ ...p, docNumber: e.target.value }))}
                    placeholder="Optional ID No."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Upload File (PDF / Image) *</label>
                <label className="w-full px-3 py-3 rounded-xl bg-indigo-50/70 hover:bg-indigo-100/70 border border-dashed border-indigo-300 text-indigo-700 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {uploadingFile
                    ? 'Uploading file...'
                    : docForm.fileUrl
                      ? 'File Ready (Click to replace)'
                      : 'Choose File to Upload'}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => handleDocFileUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={savingDoc || uploadingFile}
                className="w-full py-2.5 rounded-xl bg-[#0B63CE] hover:bg-[#0952AD] text-white text-xs font-black cursor-pointer disabled:opacity-60"
              >
                {savingDoc ? 'Saving...' : 'Save to Documents Vault'}
              </button>
            </form>

            <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-[#1E293B]">
                  Staff Documents ({filteredDocuments.length})
                </span>
                <select
                  value={docStaffFilter}
                  onChange={(e) => setDocStaffFilter(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none"
                >
                  <option value="ALL">All Staff Members</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
              </div>

              {filteredDocuments.length === 0 ? (
                <div className="py-14 text-center space-y-2">
                  <FileText className="w-9 h-9 text-slate-300 mx-auto" />
                  <p className="text-sm font-black text-slate-700">No documents uploaded yet</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredDocuments.map((doc) => (
                    <div key={doc.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">{doc.staffName}</span>
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black">
                            {doc.docType}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {doc.docNumber ? `No: ${doc.docNumber} · ` : ''}
                          Uploaded {new Date(doc.uploadedAt).toLocaleDateString('en-IN')}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleVerify(doc)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer border ${
                            doc.isVerified
                              ? 'bg-[#DCFCE7] text-[#15803D] border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {doc.isVerified ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          {doc.isVerified ? 'Verified' : 'Verify'}
                        </button>
                        <a
                          href={resolveUrl(doc.fileUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700"
                          title="View Document"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDeleteDoc(doc)}
                          className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HRMasterSetupPage;
