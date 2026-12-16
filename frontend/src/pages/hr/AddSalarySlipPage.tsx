import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  DollarSign,
  Save,
  UserCheck,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

interface TeacherOption {
  id: string;
  employeeId?: string;
  specialization?: string;
  user: { name: string; email?: string };
}

export const AddSalarySlipPage: React.FC = () => {
  const navigate = useNavigate();
  const now = new Date();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);

  const [form, setForm] = useState({
    teacherId: '',
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    basicSalary: '',
    hra: '0',
    da: '0',
    bonus: '0',
    pfDeduction: '0',
    ptDeduction: '0',
    advanceDeduction: '0',
    remarks: '',
  });

  useEffect(() => {
    let mounted = true;
    const loadTeachers = async () => {
      try {
        setLoading(true);
        const res: any = await api.get('/api/teachers?limit=500');
        const list = res?.data?.data ?? res?.data ?? [];
        if (mounted && Array.isArray(list)) {
          setTeachers(list);
        }
      } catch {
        toast.error('Failed to load staff members');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadTeachers();
    return () => {
      mounted = false;
    };
  }, []);

  const selectedTeacher = useMemo(
    () => teachers.find((t) => t.id === form.teacherId) || null,
    [teachers, form.teacherId]
  );

  const calc = useMemo(() => {
    const basic = Number(form.basicSalary || 0);
    const hra = Number(form.hra || 0);
    const da = Number(form.da || 0);
    const bonus = Number(form.bonus || 0);
    const pf = Number(form.pfDeduction || 0);
    const pt = Number(form.ptDeduction || 0);
    const adv = Number(form.advanceDeduction || 0);

    const totalAllowances = hra + da + bonus;
    const grossSalary = basic + totalAllowances;
    const totalDeductions = pf + pt + adv;
    const netSalary = Math.max(0, grossSalary - totalDeductions);
    return { basic, totalAllowances, grossSalary, totalDeductions, netSalary };
  }, [form]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.teacherId) {
      toast.error('Please select a staff member');
      return;
    }
    if (!form.basicSalary || Number(form.basicSalary) <= 0) {
      toast.error('Please enter a valid Basic Pay');
      return;
    }

    try {
      setSaving(true);
      await api.post('/api/salary', {
        teacherId: form.teacherId,
        month: Number(form.month),
        year: Number(form.year),
        basicSalary: calc.basic,
        hra: Number(form.hra || 0),
        da: Number(form.da || 0),
        bonus: Number(form.bonus || 0),
        allowances: calc.totalAllowances,
        pfDeduction: Number(form.pfDeduction || 0),
        ptDeduction: Number(form.ptDeduction || 0),
        advanceDeduction: Number(form.advanceDeduction || 0),
        deductions: calc.totalDeductions,
        remarks: form.remarks.trim(),
      });
      toast.success('Salary slip created successfully!');
      navigate('/hr/salary');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save salary slip');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[#F4F7FC]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#F4F7FC] text-slate-800 overflow-hidden">
      <PageHeader
        title="Add Salary Slip"
        icon={<Wallet className="w-5 h-5" />}
        action={
          <Link
            to="/hr/salary"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Payroll</span>
          </Link>
        }
      />

      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
        <form
          onSubmit={handleSubmit}
          className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
        >
          {/* Left Form Card */}
          <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                Employee / Staff Member *
              </label>
              <select
                required
                value={form.teacherId}
                onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">-- Select Teacher / Staff ({teachers.length}) --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.user?.name} ({t.employeeId || 'ID'}) {t.specialization ? `— ${t.specialization}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                  Month *
                </label>
                <select
                  value={form.month}
                  onChange={(e) => setForm({ ...form, month: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold"
                >
                  {MONTHS.map((m, idx) => (
                    <option key={m} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                  Year *
                </label>
                <input
                  required
                  type="number"
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                  Basic Pay (₹) *
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={form.basicSalary}
                  onChange={(e) => setForm({ ...form, basicSalary: e.target.value })}
                  placeholder="e.g. 32000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold"
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-3">
              <div className="text-xs font-black uppercase tracking-wider text-emerald-800">
                Allowances &amp; Additions
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">HRA (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.hra}
                    onChange={(e) => setForm({ ...form, hra: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">DA + TA + Special (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.da}
                    onChange={(e) => setForm({ ...form, da: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Bonus (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.bonus}
                    onChange={(e) => setForm({ ...form, bonus: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-200/80 space-y-3">
              <div className="text-xs font-black uppercase tracking-wider text-rose-800">
                Deductions &amp; Recovery
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">PF (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.pfDeduction}
                    onChange={(e) => setForm({ ...form, pfDeduction: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">PT / TDS (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.ptDeduction}
                    onChange={(e) => setForm({ ...form, ptDeduction: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Advance Ded. (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.advanceDeduction}
                    onChange={(e) => setForm({ ...form, advanceDeduction: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                Remarks
              </label>
              <input
                type="text"
                value={form.remarks}
                onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                placeholder="e.g. Manual adjustment / Festival bonus"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <Link
                to="/hr/salary"
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-extrabold hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white text-xs font-extrabold shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Salary Slip'}</span>
              </button>
            </div>
          </div>

          {/* Right Live Calculation Preview */}
          <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0B2B5E] text-white flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-[#F5C542]" />
                Net Pay Summary
              </span>
              <span className="text-[11px] font-bold text-[#F5C542]">
                {MONTHS[form.month - 1]} {form.year}
              </span>
            </div>

            <div className="p-5 space-y-4">
              {selectedTeacher ? (
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-black text-slate-900 truncate">{selectedTeacher.user?.name}</div>
                    <div className="text-xs font-bold text-indigo-700">{selectedTeacher.employeeId || 'Staff'}</div>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500 font-semibold text-center">
                  Select an employee to preview salary slip.
                </div>
              )}

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold">Basic Pay</span>
                  <span className="font-bold text-slate-900">₹{calc.basic.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold">Total Allowances</span>
                  <span className="font-bold text-emerald-700">+ ₹{calc.totalAllowances.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold">Gross Salary</span>
                  <span className="font-extrabold text-slate-900">₹{calc.grossSalary.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold">Total Deductions</span>
                  <span className="font-bold text-rose-600">- ₹{calc.totalDeductions.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider">Net Payable</span>
                <span className="text-xl font-black flex items-center">
                  <DollarSign className="w-4 h-4 mr-0.5" />
                  ₹{calc.netSalary.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Slip will be saved under {MONTHS[form.month - 1]} {form.year} payroll.</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddSalarySlipPage;
