import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Plus,
  RefreshCw,
  Trash2,
  UserMinus,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { SCHOOL_NAME } from '../../config/branding';

interface ResignationItem {
  id: string;
  staffType: string;
  staffId: string;
  employeeCode: string;
  staffName: string;
  designation: string;
  department: string;
  joiningDate: string;
  resignationDate: string;
  lastWorkingDay: string;
  reason: string;
  noticePeriodDays: number;
  status: string;
  exitClearanceNote: string;
  certificateNo: string;
  issuedAt: string;
  approvedBy: string;
}

interface StaffOption {
  id: string;
  staffType: 'TEACHER' | 'STAFF';
  employeeCode: string;
  fullName: string;
  designationName: string;
  departmentName: string;
  joiningDate?: string;
}

export const HRExitAndCertPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [resignations, setResignations] = useState<ResignationItem[]>([]);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);
  const [schoolInfo, setSchoolInfo] = useState({ schoolName: SCHOOL_NAME, address: '', phone: '' });

  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    staffKey: '',
    resignationDate: new Date().toISOString().slice(0, 10),
    lastWorkingDay: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    noticePeriodDays: '30',
    reason: '',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [resigRes, staffRes, setRes]: any = await Promise.all([
        api.get('/api/hr/resignations'),
        api.get('/api/hr/staff'),
        api.get('/api/settings').catch(() => ({ data: {} })),
      ]);
      setResignations(Array.isArray(resigRes?.data) ? resigRes.data : []);
      setStaffList(Array.isArray(staffRes?.data) ? staffRes.data : []);
      if (setRes?.data?.schoolName) {
        setSchoolInfo({
          schoolName: setRes.data.schoolName,
          address: setRes.data.address || '',
          phone: setRes.data.phone || '',
        });
      }
    } catch {
      toast.error('Failed to load resignation records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const stats = useMemo(() => {
    const total = resignations.length;
    const pending = resignations.filter((r) => r.status === 'PENDING').length;
    const approved = resignations.filter((r) => r.status === 'APPROVED').length;
    const completed = resignations.filter((r) => r.status === 'COMPLETED').length;
    return { total, pending, approved, completed };
  }, [resignations]);

  const handleSubmitResignation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.staffKey) {
      toast.error('Select a staff member');
      return;
    }
    const [staffType, staffId] = form.staffKey.split('__');
    const st = staffList.find((s) => s.id === staffId && s.staffType === staffType);
    if (!st) return;

    try {
      setSaving(true);
      await api.post('/api/hr/resignations', {
        staffType: st.staffType,
        staffId: st.id,
        employeeCode: st.employeeCode,
        staffName: st.fullName,
        designation: st.designationName,
        department: st.departmentName,
        joiningDate: st.joiningDate || '',
        resignationDate: form.resignationDate,
        lastWorkingDay: form.lastWorkingDay,
        noticePeriodDays: Number(form.noticePeriodDays) || 30,
        reason: form.reason,
      });
      toast.success('Resignation request logged');
      setShowModal(false);
      await loadData();
    } catch {
      toast.error('Failed to submit resignation');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (item: ResignationItem, status: string) => {
    try {
      const note =
        status === 'COMPLETED'
          ? window.prompt('Exit Clearance Note (Optional):', item.exitClearanceNote || 'No Dues Cleared') ?? ''
          : item.exitClearanceNote;
      await api.patch(`/api/hr/resignations/${item.id}`, { status, exitClearanceNote: note });
      toast.success(`Resignation marked as ${status}`);
      await loadData();
    } catch {
      toast.error('Failed to update resignation status');
    }
  };

  const handleDelete = async (item: ResignationItem) => {
    if (!window.confirm(`Delete resignation record for ${item.staffName}?`)) return;
    try {
      await api.delete(`/api/hr/resignations/${item.id}`);
      setResignations((p) => p.filter((r) => r.id !== item.id));
      toast.success('Record deleted');
    } catch {
      toast.error('Failed to delete record');
    }
  };

  const downloadExperienceCertificatePDF = (item: ResignationItem) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    // Formal Border Frame
    doc.setDrawColor(11, 99, 206);
    doc.setLineWidth(1.2);
    doc.rect(10, 10, 190, 277);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.4);
    doc.rect(13, 13, 184, 271);

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text(schoolInfo.schoolName.toUpperCase(), 105, 30, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    if (schoolInfo.address) {
      doc.text(schoolInfo.address, 105, 37, { align: 'center' });
    }
    doc.line(25, 44, 185, 44);

    // Meta
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text(`Ref No: ${item.certificateNo || 'EXP-CERT-DRAFT'}`, 22, 54);
    doc.text(`Date: ${item.issuedAt || new Date().toISOString().slice(0, 10)}`, 188, 54, { align: 'right' });

    // Title
    doc.setFontSize(15);
    doc.setTextColor(11, 99, 206);
    doc.text('EXPERIENCE & RELIEVING CERTIFICATE', 105, 72, { align: 'center' });
    doc.setLineWidth(0.6);
    doc.line(62, 74.5, 148, 74.5);

    // Body Paragraph
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11.5);
    doc.setTextColor(30, 41, 59);

    const body1 = `This is to certify that Mr./Ms. ${item.staffName.toUpperCase()} (Employee ID: ${
      item.employeeCode || 'N/A'
    }) served in our institution as ${item.designation || 'Staff Member'} in the ${
      item.department || 'Academic / Administration'
    } department from ${item.joiningDate || 'Joining Date'} to ${item.lastWorkingDay}.`;

    const body2 = `During their tenure with ${schoolInfo.schoolName}, their conduct, character, and professional dedication were found to be commendable. They have completed all handover formalities (${
      item.exitClearanceNote || 'No Dues Cleared'
    }) and are relieved from their duties on ${item.lastWorkingDay}.`;

    const body3 = `We wish them every success in all future endeavours.`;

    const lines1 = doc.splitTextToSize(body1, 162);
    const lines2 = doc.splitTextToSize(body2, 162);
    doc.text(lines1, 24, 94, { lineHeightFactor: 1.5 });
    doc.text(lines2, 24, 94 + lines1.length * 7 + 8, { lineHeightFactor: 1.5 });
    doc.text(body3, 24, 94 + (lines1.length + lines2.length) * 7 + 18);

    // Signature Block
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Authorized Signatory', 182, 238, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Principal / Director', 182, 245, { align: 'right' });
    doc.text(schoolInfo.schoolName, 182, 251, { align: 'right' });

    doc.save(`Experience_Certificate_${item.staffName.replace(/\s+/g, '_')}.pdf`);
    toast.success('Experience Certificate PDF downloaded!');
  };

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Resignations & Experience Certificates"
        icon={<Award className="w-5 h-5" />}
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
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-black cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Resignation Request
            </button>
          </div>
        }
      />

      <div className="max-w-[1440px] mx-auto p-4 sm:p-6 space-y-5">
        {/* 4 Pastel KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="px-5 py-4 rounded-2xl bg-[#EAF3FF] border border-[#CFE2FF] flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-blue-200 flex items-center justify-center shrink-0">
              <UserMinus className="w-6 h-6 text-[#0B63CE]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#1E3A8A]">Total Exit Requests</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.total}</div>
            </div>
          </div>

          <div className="px-5 py-4 rounded-2xl bg-[#FEF6DC] border border-[#FDE68A] flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-amber-200 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6 text-[#D97706]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#78350F]">Pending Review</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.pending}</div>
            </div>
          </div>

          <div className="px-5 py-4 rounded-2xl bg-[#EEF2FF] border border-indigo-200 flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-indigo-200 flex items-center justify-center shrink-0">
              <FileText className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <div className="text-xs font-bold text-indigo-900">Approved (Notice)</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.approved}</div>
            </div>
          </div>

          <div className="px-5 py-4 rounded-2xl bg-[#E7F9EE] border border-[#BBF7D0] flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-emerald-200 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6 text-[#059669]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#064E3B]">Relieved &amp; Certified</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.completed}</div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 flex items-center justify-between text-xs font-black text-[#1E293B]">
            <span>Resignation &amp; Exit Clearance Register ({resignations.length})</span>
            <button type="button" onClick={loadData} className="inline-flex items-center gap-1 text-[#0B63CE] cursor-pointer">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {resignations.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <Award className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-black text-slate-700">No resignation requests logged</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black text-slate-600 uppercase">
                    <th className="py-3 px-4">Staff Member</th>
                    <th className="py-3 px-4">Tenure &amp; Last Day</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions &amp; Certificate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {resignations.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-slate-900">{r.staffName}</div>
                        <div className="text-[11px] text-slate-500">
                          {r.employeeCode} · {r.designation} ({r.department})
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800">LWD: {r.lastWorkingDay}</div>
                        <div className="text-[11px] text-slate-500">
                          Joined: {r.joiningDate || '-'} · Applied: {r.resignationDate}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 max-w-[220px] truncate text-slate-700">{r.reason || '-'}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold border ${
                            r.status === 'COMPLETED'
                              ? 'bg-[#DCFCE7] text-[#15803D] border-emerald-200'
                              : r.status === 'APPROVED'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : r.status === 'REJECTED'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {r.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(r, 'APPROVED')}
                                className="px-2.5 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-extrabold cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(r, 'REJECTED')}
                                className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                                title="Reject"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {r.status === 'APPROVED' && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(r, 'COMPLETED')}
                              className="px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-extrabold cursor-pointer"
                            >
                              Complete Exit
                            </button>
                          )}
                          {(r.status === 'APPROVED' || r.status === 'COMPLETED') && (
                            <button
                              type="button"
                              onClick={() => downloadExperienceCertificatePDF(r)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#0B63CE] hover:bg-[#0952AD] text-white font-black cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              Exp. Cert PDF
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(r)}
                            className="p-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add Resignation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-600/35 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 bg-[#FAF9FF] border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">Log Resignation Request</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitResignation} className="p-6 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Staff Member *</label>
                <select
                  required
                  value={form.staffKey}
                  onChange={(e) => setForm((p) => ({ ...p, staffKey: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                >
                  <option value="">-- Select Staff --</option>
                  {staffList.map((s) => (
                    <option key={`${s.staffType}__${s.id}`} value={`${s.staffType}__${s.id}`}>
                      {s.fullName} ({s.employeeCode})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Resignation Date</label>
                  <input
                    type="date"
                    value={form.resignationDate}
                    onChange={(e) => setForm((p) => ({ ...p, resignationDate: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Last Working Day</label>
                  <input
                    type="date"
                    value={form.lastWorkingDay}
                    onChange={(e) => setForm((p) => ({ ...p, lastWorkingDay: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reason for Leaving</label>
                <textarea
                  rows={3}
                  value={form.reason}
                  onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                  placeholder="Personal reasons / relocation / higher studies..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#0B63CE] text-white text-xs font-black cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default HRExitAndCertPage;
