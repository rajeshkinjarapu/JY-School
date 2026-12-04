import React, { useEffect, useState } from 'react';
import {
  X, Zap, Building2, CreditCard,
  AlertTriangle, CheckCircle2, Edit3
} from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';

export interface StaffProfileRecord {
  teacherId: string;
  employeeId: string;
  name: string;
  email: string;
  phone?: string;
  photoUrl?: string;
  specialization?: string;
  isConfigured: boolean;
  designation: string;
  department: string;
  basicSalary: number;
  hra: number;
  da: number;
  ta: number;
  specialAllowance: number;
  pfDeduction: number;
  ptDeduction: number;
  paidLeavesPerMonth: number;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  panNumber: string;
  grossPay: number;
  estimatedNetPay: number;
}

export interface SalaryRecord {
  id: string;
  teacherId: string;
  month: number;
  year: number;
  basicSalary: number;
  hra?: number;
  da?: number;
  ta?: number;
  specialAllowance?: number;
  bonus?: number;
  allowances: number;
  pfDeduction?: number;
  ptDeduction?: number;
  advanceDeduction?: number;
  deductions: number;
  workingDays?: number;
  presentDays?: number;
  halfDays?: number;
  approvedLeaveDays?: number;
  absentDays?: number;
  lopDays?: number;
  lopAmount?: number;
  netSalary: number;
  status: string;
  paidOn: string | null;
  paymentMode?: string | null;
  transactionRef?: string | null;
  remarks: string | null;
  profile?: {
    designation?: string;
    department?: string;
    bankName?: string;
    accountNumber?: string;
    accountLast4?: string;
    ifscCode?: string;
    upiId?: string;
    panNumber?: string;
  } | null;
  teacher: {
    id: string;
    employeeId: string;
    specialization?: string;
    user: {
      name: string;
      email: string;
      photoUrl?: string;
      phone?: string;
    };
  };
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const numVal = (v: any) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/* ─────────────────────────────────────────────────────────────
 * 1. Configure Employee Salary Structure & Bank Profile Modal
 * ───────────────────────────────────────────────────────────── */
export const StaffProfileModal: React.FC<{
  profile: StaffProfileRecord;
  onClose: () => void;
  onSaved: () => void;
}> = ({ profile, onClose, onSaved }) => {
  const [form, setForm] = useState({
    designation: profile.designation || 'Teacher',
    department: profile.department || profile.specialization || 'Teaching Staff',
    basicSalary: String(profile.basicSalary || ''),
    hra: String(profile.hra || '0'),
    da: String(profile.da || '0'),
    ta: String(profile.ta || '0'),
    specialAllowance: String(profile.specialAllowance || '0'),
    pfDeduction: String(profile.pfDeduction || '0'),
    ptDeduction: String(profile.ptDeduction || '0'),
    paidLeavesPerMonth: String(profile.paidLeavesPerMonth ?? 1),
    bankName: profile.bankName || '',
    accountNumber: profile.accountNumber || '',
    ifscCode: profile.ifscCode || '',
    upiId: profile.upiId || '',
    panNumber: profile.panNumber || '',
  });
  const [saving, setSaving] = useState(false);

  const gross =
    numVal(form.basicSalary) +
    numVal(form.hra) +
    numVal(form.da) +
    numVal(form.ta) +
    numVal(form.specialAllowance);
  const totalDed = numVal(form.pfDeduction) + numVal(form.ptDeduction);
  const net = Math.max(0, gross - totalDed);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numVal(form.basicSalary) <= 0) {
      toast.error('Please enter a valid Basic Salary');
      return;
    }
    setSaving(true);
    try {
      await api.put(`/api/salary/profiles/${profile.teacherId}`, {
        ...form,
        basicSalary: numVal(form.basicSalary),
        hra: numVal(form.hra),
        da: numVal(form.da),
        ta: numVal(form.ta),
        specialAllowance: numVal(form.specialAllowance),
        pfDeduction: numVal(form.pfDeduction),
        ptDeduction: numVal(form.ptDeduction),
        paidLeavesPerMonth: numVal(form.paidLeavesPerMonth),
      });
      toast.success(`Pay structure saved for ${profile.name}`);
      onSaved();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden"
      >
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-base font-black text-slate-900">Employee Pay Structure &amp; Bank Details</h3>
            <p className="text-xs font-semibold text-slate-500">
              {profile.name} ({profile.employeeId})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-bold text-slate-600 block mb-1">Designation</label>
              <input
                type="text"
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold text-slate-800 bg-slate-50 focus:bg-white outline-none focus:border-indigo-500"
                placeholder="e.g. Senior Faculty / PRT"
              />
            </div>
            <div>
              <label className="font-bold text-slate-600 block mb-1">Department</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold text-slate-800 bg-slate-50 focus:bg-white outline-none focus:border-indigo-500"
                placeholder="e.g. Mathematics / Admin"
              />
            </div>
            <div>
              <label className="font-bold text-slate-600 block mb-1">Paid Leave Quota / Mo</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={form.paidLeavesPerMonth}
                onChange={(e) => setForm({ ...form, paidLeavesPerMonth: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-800 bg-slate-50 focus:bg-white outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Earnings Components */}
          <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-3">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-emerald-700">Monthly Earnings Breakdown (INR)</h4>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="font-bold text-slate-600 block mb-1">Basic Pay *</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={form.basicSalary}
                  onChange={(e) => setForm({ ...form, basicSalary: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-white font-black text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">HRA</label>
                <input
                  type="number"
                  min="0"
                  value={form.hra}
                  onChange={(e) => setForm({ ...form, hra: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">DA</label>
                <input
                  type="number"
                  min="0"
                  value={form.da}
                  onChange={(e) => setForm({ ...form, da: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Travel (TA)</label>
                <input
                  type="number"
                  min="0"
                  value={form.ta}
                  onChange={(e) => setForm({ ...form, ta: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Special Allow.</label>
                <input
                  type="number"
                  min="0"
                  value={form.specialAllowance}
                  onChange={(e) => setForm({ ...form, specialAllowance: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Statutory Deductions */}
          <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-200/80 space-y-3">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-rose-700">Monthly Standard Deductions (INR)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-600 block mb-1">Provident Fund (PF)</label>
                <input
                  type="number"
                  min="0"
                  value={form.pfDeduction}
                  onChange={(e) => setForm({ ...form, pfDeduction: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Professional Tax / TDS</label>
                <input
                  type="number"
                  min="0"
                  value={form.ptDeduction}
                  onChange={(e) => setForm({ ...form, ptDeduction: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Bank & Statutory KYC */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-indigo-600" /> Bank Disbursement Details (For NEFT Sheet)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-600 block mb-1">Bank Name</label>
                <input
                  type="text"
                  value={form.bankName}
                  onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                  placeholder="e.g. State Bank of India"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Account Number</label>
                <input
                  type="text"
                  value={form.accountNumber}
                  onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                  placeholder="Bank A/C Number"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">IFSC Code</label>
                <input
                  type="text"
                  value={form.ifscCode}
                  onChange={(e) => setForm({ ...form, ifscCode: e.target.value.toUpperCase() })}
                  placeholder="e.g. SBIN0001234"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 uppercase outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">UPI ID</label>
                  <input
                    type="text"
                    value={form.upiId}
                    onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                    placeholder="name@upi"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-slate-800 outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">PAN No.</label>
                  <input
                    type="text"
                    value={form.panNumber}
                    onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
                    placeholder="ABCDE1234F"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 uppercase outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold text-indigo-700 uppercase block">Configured Monthly Summary</span>
              <span className="text-xs font-semibold text-slate-600">
                Gross: ₹{gross.toLocaleString('en-IN')} &minus; Deductions: ₹{totalDed.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Estimated Net Pay</span>
              <span className="text-lg font-black text-indigo-700">₹{net.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Pay Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
 * 2. Interactive Dry-Run Monthly Payroll Preview Sheet Modal
 * ───────────────────────────────────────────────────────────── */
export const PayrollDryRunModal: React.FC<{
  month: number;
  year: number;
  onClose: () => void;
  onProcessed: () => void;
  onGoToProfiles: () => void;
}> = ({ month, year, onClose, onProcessed, onGoToProfiles }) => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [daysInMonth, setDaysInMonth] = useState(30);
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    setLoading(true);
    api
      .get('/api/salary/preview', { params: { month, year } })
      .then((res) => {
        const d = res.data?.data || res.data || {};
        setDaysInMonth(d.daysInMonth || 30);
        const rawRows: any[] = Array.isArray(d.rows) ? d.rows : [];
        setRows(
          rawRows.map((r) => ({
            ...r,
            include: r.hasProfile && r.existingStatus !== 'PAID',
          }))
        );
      })
      .catch(() => toast.error('Failed to calculate payroll preview'))
      .finally(() => setLoading(false));
  }, [month, year]);

  const recalcRow = (r: any, patch: Record<string, any>) => {
    const next = { ...r, ...patch };
    const fixedGross =
      numVal(next.basicSalary) +
      numVal(next.hra) +
      numVal(next.da) +
      numVal(next.ta) +
      numVal(next.specialAllowance);
    const lopDays = Math.max(0, numVal(next.lopDays));
    const lopAmount = Math.round(lopDays * (daysInMonth > 0 ? fixedGross / daysInMonth : 0));
    const totalAllowances =
      numVal(next.hra) +
      numVal(next.da) +
      numVal(next.ta) +
      numVal(next.specialAllowance) +
      numVal(next.bonus);
    const totalDeductions =
      numVal(next.pfDeduction) +
      numVal(next.ptDeduction) +
      numVal(next.advanceDeduction) +
      lopAmount;
    const netSalary = Math.max(0, Math.round(numVal(next.basicSalary) + totalAllowances - totalDeductions));
    return {
      ...next,
      lopDays,
      lopAmount,
      totalAllowances,
      totalDeductions,
      netSalary,
    };
  };

  const updateRowField = (teacherId: string, patch: Record<string, any>) => {
    setRows((prev) =>
      prev.map((r) => (r.teacherId === teacherId ? recalcRow(r, patch) : r))
    );
  };

  const selectedRows = rows.filter((r) => r.include && r.existingStatus !== 'PAID' && numVal(r.basicSalary) > 0);
  const unconfiguredCount = rows.filter((r) => !r.hasProfile).length;
  const totalBatchNet = selectedRows.reduce((acc, r) => acc + numVal(r.netSalary), 0);

  const handleConfirmRun = async () => {
    if (selectedRows.length === 0) {
      toast.error('No eligible staff selected with Basic Pay > ₹0');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/api/salary/process-payroll', {
        month,
        year,
        items: rows.map((r) => ({
          teacherId: r.teacherId,
          include: r.include,
          basicSalary: numVal(r.basicSalary),
          hra: numVal(r.hra),
          da: numVal(r.da),
          ta: numVal(r.ta),
          specialAllowance: numVal(r.specialAllowance),
          bonus: numVal(r.bonus),
          pfDeduction: numVal(r.pfDeduction),
          ptDeduction: numVal(r.ptDeduction),
          advanceDeduction: numVal(r.advanceDeduction),
          lopDays: numVal(r.lopDays),
          lopAmount: numVal(r.lopAmount),
        })),
      });
      toast.success(res.data?.message || 'Monthly payroll generated!');
      onProcessed();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to generate payroll');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-6xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Payroll Dry-Run Preview — {MONTHS[month - 1]} {year}
              </h3>
              <p className="text-xs font-semibold text-slate-500">
                Auto-calculated from saved Staff Pay Profiles, Staff Attendance ({daysInMonth} days), Half-Days &amp; Approved Leaves
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {unconfiguredCount > 0 && !loading && (
          <div className="px-6 py-3 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-amber-800 font-bold">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {unconfiguredCount} employee(s) do not have a saved Pay Structure yet (₹0 Basic). Configure them once or enter Basic Pay inline below.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToProfiles();
              }}
              className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-800 font-extrabold cursor-pointer hover:bg-amber-100"
            >
              Open Pay Structures
            </button>
          </div>
        )}

        <div className="flex-1 overflow-auto p-5 bg-[#F8FAFC]">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <LoadingSpinner size="lg" />
              <span className="text-xs font-bold text-slate-500">Calculating attendance, approved leaves &amp; LOP...</span>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-black uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-3 text-center">Inc</th>
                    <th className="py-3 px-3">Employee</th>
                    <th className="py-3 px-3 text-center">Attendance (P / HD / Ab / Lv)</th>
                    <th className="py-3 px-3">Basic Pay (₹)</th>
                    <th className="py-3 px-3 text-center">LOP Days</th>
                    <th className="py-3 px-3">Bonus (₹)</th>
                    <th className="py-3 px-3">Advance Ded. (₹)</th>
                    <th className="py-3 px-3 text-right">Net Payable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => {
                    const isPaidLocked = r.existingStatus === 'PAID';
                    return (
                      <tr key={r.teacherId} className={isPaidLocked ? 'bg-emerald-50/30 opacity-75' : 'hover:bg-slate-50'}>
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            disabled={isPaidLocked}
                            checked={Boolean(r.include)}
                            onChange={(e) => updateRowField(r.teacherId, { include: e.target.checked })}
                            className="w-4 h-4 rounded text-indigo-600 cursor-pointer"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-900">{r.name}</div>
                          <div className="text-[10px] font-semibold text-slate-400">
                            {r.employeeId} • {r.department}
                            {isPaidLocked && (
                              <span className="ml-1.5 text-emerald-700 font-extrabold">(Already Paid)</span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="inline-flex items-center gap-1 text-[10px] font-bold">
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700" title="Present">{r.presentDays}P</span>
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700" title="Half Day">{r.halfDays}HD</span>
                            <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700" title="Absent">{r.absentDays}A</span>
                            <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700" title="Approved Leave">{r.approvedLeaveDays}L</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            disabled={isPaidLocked}
                            value={r.basicSalary}
                            onChange={(e) =>
                              updateRowField(r.teacherId, {
                                basicSalary: e.target.value,
                                include: numVal(e.target.value) > 0,
                              })
                            }
                            className="w-24 px-2 py-1 rounded-lg border border-slate-200 font-bold text-slate-800 bg-white outline-none focus:border-indigo-500"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            disabled={isPaidLocked}
                            value={r.lopDays}
                            onChange={(e) => updateRowField(r.teacherId, { lopDays: e.target.value })}
                            className="w-16 px-2 py-1 rounded-lg border border-slate-200 font-bold text-rose-700 text-center bg-white outline-none"
                          />
                          {r.lopAmount > 0 && (
                            <span className="block text-[10px] font-semibold text-rose-600">-₹{r.lopAmount.toLocaleString('en-IN')}</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min="0"
                            disabled={isPaidLocked}
                            value={r.bonus}
                            onChange={(e) => updateRowField(r.teacherId, { bonus: e.target.value })}
                            className="w-20 px-2 py-1 rounded-lg border border-slate-200 font-bold text-emerald-700 bg-white outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min="0"
                            disabled={isPaidLocked}
                            value={r.advanceDeduction}
                            onChange={(e) => updateRowField(r.teacherId, { advanceDeduction: e.target.value })}
                            className="w-20 px-2 py-1 rounded-lg border border-slate-200 font-bold text-rose-700 bg-white outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-indigo-700 tabular-nums">
                          ₹{numVal(r.netSalary).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs font-bold text-slate-600">
            Selected: <span className="text-slate-900 font-black">{selectedRows.length} staff</span> • Batch Total:{' '}
            <span className="text-indigo-700 font-black text-sm">₹{totalBatchNet.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting || loading || selectedRows.length === 0}
              onClick={handleConfirmRun}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Generating...' : `Confirm & Generate (${selectedRows.length})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
 * 3. Edit Salary Slip Modal (Supports Earnings, Deductions, LOP)
 * ───────────────────────────────────────────────────────────── */
export const EditSalarySlipModal: React.FC<{
  record: SalaryRecord;
  onClose: () => void;
  onSaved: () => void;
}> = ({ record, onClose, onSaved }) => {
  const [form, setForm] = useState({
    basicSalary: String(record.basicSalary || 0),
    hra: String(record.hra ?? record.allowances ?? 0),
    da: String(record.da ?? 0),
    ta: String(record.ta ?? 0),
    specialAllowance: String(record.specialAllowance ?? 0),
    bonus: String(record.bonus ?? 0),
    pfDeduction: String(record.pfDeduction ?? 0),
    ptDeduction: String(record.ptDeduction ?? 0),
    advanceDeduction: String(record.advanceDeduction ?? 0),
    lopDays: String(record.lopDays ?? 0),
    lopAmount: String(record.lopAmount ?? Math.max(0, (record.deductions || 0) - (record.pfDeduction || 0) - (record.ptDeduction || 0) - (record.advanceDeduction || 0))),
    remarks: record.remarks || '',
  });
  const [saving, setSaving] = useState(false);

  const allow = numVal(form.hra) + numVal(form.da) + numVal(form.ta) + numVal(form.specialAllowance) + numVal(form.bonus);
  const ded = numVal(form.pfDeduction) + numVal(form.ptDeduction) + numVal(form.advanceDeduction) + numVal(form.lopAmount);
  const net = Math.max(0, Math.round(numVal(form.basicSalary) + allow - ded));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/api/salary/${record.id}`, {
        basicSalary: numVal(form.basicSalary),
        hra: numVal(form.hra),
        da: numVal(form.da),
        ta: numVal(form.ta),
        specialAllowance: numVal(form.specialAllowance),
        bonus: numVal(form.bonus),
        pfDeduction: numVal(form.pfDeduction),
        ptDeduction: numVal(form.ptDeduction),
        advanceDeduction: numVal(form.advanceDeduction),
        lopDays: numVal(form.lopDays),
        lopAmount: numVal(form.lopAmount),
        remarks: form.remarks,
      });
      toast.success('Salary slip updated');
      onSaved();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update slip');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-xs">
      <form onSubmit={handleSave} className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Edit3 className="w-4 h-4 text-indigo-600" />
            <div>
              <h3 className="text-base font-black text-slate-900">Edit Salary Slip</h3>
              <p className="text-xs font-semibold text-slate-500">
                {record.teacher.user.name} • {MONTHS[record.month - 1]} {record.year}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-bold text-slate-600 block mb-1">Basic Pay (₹)</label>
              <input type="number" min="0" value={form.basicSalary} onChange={(e) => setForm({ ...form, basicSalary: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <div>
              <label className="font-bold text-slate-600 block mb-1">HRA (₹)</label>
              <input type="number" min="0" value={form.hra} onChange={(e) => setForm({ ...form, hra: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <div>
              <label className="font-bold text-slate-600 block mb-1">Bonus / Incentive (₹)</label>
              <input type="number" min="0" value={form.bonus} onChange={(e) => setForm({ ...form, bonus: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-emerald-200 text-emerald-700 font-bold" />
            </div>
            <div>
              <label className="font-bold text-slate-600 block mb-1">DA (₹)</label>
              <input type="number" min="0" value={form.da} onChange={(e) => setForm({ ...form, da: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <div>
              <label className="font-bold text-slate-600 block mb-1">Travel TA (₹)</label>
              <input type="number" min="0" value={form.ta} onChange={(e) => setForm({ ...form, ta: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <div>
              <label className="font-bold text-slate-600 block mb-1">Special Allow. (₹)</label>
              <input type="number" min="0" value={form.specialAllowance} onChange={(e) => setForm({ ...form, specialAllowance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="font-bold text-slate-600 block mb-1">PF (₹)</label>
              <input type="number" min="0" value={form.pfDeduction} onChange={(e) => setForm({ ...form, pfDeduction: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-rose-700" />
            </div>
            <div>
              <label className="font-bold text-slate-600 block mb-1">PT / TDS (₹)</label>
              <input type="number" min="0" value={form.ptDeduction} onChange={(e) => setForm({ ...form, ptDeduction: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-rose-700" />
            </div>
            <div>
              <label className="font-bold text-slate-600 block mb-1">Advance Ded. (₹)</label>
              <input type="number" min="0" value={form.advanceDeduction} onChange={(e) => setForm({ ...form, advanceDeduction: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-rose-700" />
            </div>
            <div>
              <label className="font-bold text-slate-600 block mb-1">LOP Amt (₹)</label>
              <input type="number" min="0" value={form.lopAmount} onChange={(e) => setForm({ ...form, lopAmount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-rose-700" />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-600 block mb-1">Remarks</label>
            <input type="text" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold" />
          </div>

          <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-between">
            <span className="font-bold text-indigo-800">Updated Net Salary Payable:</span>
            <span className="text-lg font-black text-indigo-700">₹{net.toLocaleString('en-IN')}</span>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50">
            {saving ? 'Updating...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
 * 4. Payment Confirmation Modal (Single Pay OR Bulk Approve All)
 * ───────────────────────────────────────────────────────────── */
export const PaymentConfirmModal: React.FC<{
  mode: 'SINGLE' | 'BULK';
  record?: SalaryRecord | null;
  pendingCount?: number;
  pendingTotal?: number;
  month: number;
  year: number;
  onClose: () => void;
  onPaid: () => void;
}> = ({ mode, record, pendingCount = 0, pendingTotal = 0, month, year, onClose, onPaid }) => {
  const [paymentMode, setPaymentMode] = useState('BANK_TRANSFER');
  const [transactionRef, setTransactionRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'SINGLE' && record) {
        await api.patch(`/api/salary/${record.id}/mark-paid`, {
          paymentMode,
          transactionRef: transactionRef.trim(),
        });
        toast.success(`Paid ₹${record.netSalary.toLocaleString('en-IN')} to ${record.teacher.user.name}`);
      } else {
        const res = await api.post('/api/salary/bulk-pay', {
          month,
          year,
          paymentMode,
          transactionRef: transactionRef.trim(),
        });
        toast.success(res.data?.message || 'All pending salaries marked as PAID!');
      }
      onPaid();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Payment update failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-xs">
      <form onSubmit={handleConfirm} className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="text-base font-black text-slate-900">
                {mode === 'SINGLE' ? 'Disburse Employee Salary' : 'Bulk Approve & Pay Pending Slips'}
              </h3>
              <p className="text-xs font-semibold text-slate-500">
                {mode === 'SINGLE' && record
                  ? `${record.teacher.user.name} • ₹${record.netSalary.toLocaleString('en-IN')}`
                  : `${pendingCount} Slips • ₹${pendingTotal.toLocaleString('en-IN')} Total`}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-600 block mb-1.5">Payment Method *</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: 'BANK_TRANSFER', label: 'Bank NEFT / IMPS' },
                { key: 'UPI', label: 'UPI Transfer' },
                { key: 'CASH', label: 'Cash Voucher' },
                { key: 'CHEQUE', label: 'Cheque' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setPaymentMode(m.key)}
                  className={`py-2.5 px-3 rounded-xl border font-bold text-left transition cursor-pointer ${
                    paymentMode === m.key
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-600 block mb-1">
              UTR / Transaction Ref / Cheque No. (Optional)
            </label>
            <input
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="e.g. UTR3345198201 or Batch Ref"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-800 outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'Processing...' : 'Confirm & Mark Paid'}
          </button>
        </div>
      </form>
    </div>
  );
};
