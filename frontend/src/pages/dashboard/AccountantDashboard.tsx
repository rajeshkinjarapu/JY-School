import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { CampusHeroBanner, PastelKpiCard } from '../../components/Dashboard/RoleDashboardViews';
import {
  Users,
  IndianRupee,
  CalendarCheck,
  AlertCircle,
  BarChart3,
  Printer,
  FileBarChart2,
  Wallet,
  Receipt,
  FileDown,
  CreditCard,
  User,
  Plus,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const BAR_SHADES = ['#93C5FD', '#7DD3FC', '#38BDF8', '#0EA5E9', '#0284C7', '#0B4FC5'];

const formatCompactRupee = (val: number): string => {
  const num = Number(val) || 0;
  if (num >= 100000) return `${(num / 100000).toFixed(num % 100000 === 0 ? 0 : 1)}L`;
  if (num >= 1000) return `${Math.round(num / 1000)}K`;
  return String(num);
};

export const AccountantDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Quick Payment Modal states
  const [showModal, setShowModal] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [structures, setStructures] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedStructure, setSelectedStructure] = useState('');
  const [amountPaid, setAmountPaid] = useState('');
  const [method, setMethod] = useState('CASH');
  const [remarks, setRemarks] = useState('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);

  const fetchDashboardData = async () => {
    try {
      const res: any = await api.get('/api/dashboard/accountant');
      setData(res.data?.data ?? res.data);
    } catch (e) {
      console.error(e);
      toast.error('Failed to load financial overview metrics');
    } finally {
      setLoading(false);
    }
  };

  const fetchFormDetails = async () => {
    try {
      const [studRes, structRes]: any = await Promise.all([
        api.get('/api/students?limit=500'),
        api.get('/api/fees/structures?limit=500'),
      ]);
      setStudents(studRes.data?.data || studRes.data || []);
      setStructures(structRes.data?.data || structRes.data || structRes || []);
    } catch (e) {
      console.error(e);
      toast.error('Failed to load student or structure details');
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (showModal) {
      fetchFormDetails();
    }
  }, [showModal]);

  const handleDownloadInvoice = async (paymentId: string) => {
    const importToast = toast.loading('Generating PDF invoice...');
    try {
      const response: any = await api.get(`/api/fees/payments/${paymentId}/invoice`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(
        new Blob([response.data || response], { type: 'application/pdf' })
      );
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice_${paymentId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      toast.success('Invoice downloaded successfully!', { id: importToast });
    } catch {
      toast.error('Failed to export invoice PDF.', { id: importToast });
    }
  };

  const handleExportReport = async () => {
    const importToast = toast.loading('Exporting fee collection ledger...');
    try {
      const response: any = await api.get('/api/reports/fees', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data || response]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Fee_Ledger_Export.xlsx');
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      toast.success('Ledger exported successfully!', { id: importToast });
    } catch {
      toast.error('Failed to export fee ledger.', { id: importToast });
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !selectedStructure || !amountPaid) {
      toast.error('All payment fields are required.');
      return;
    }

    setIsSubmittingPayment(true);
    try {
      await api.post('/api/fees/payments', {
        studentId: selectedStudent,
        feeStructureId: selectedStructure,
        amountPaid: Number(amountPaid),
        method,
        remarks,
        paymentDate,
      });
      toast.success('Fee payment recorded successfully!');
      setShowModal(false);
      setSelectedStudent('');
      setSelectedStructure('');
      setAmountPaid('');
      setRemarks('');
      setPaymentDate(new Date().toISOString().split('T')[0]);
      fetchDashboardData();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error?.message || 'Failed to record payment.');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const monthlyBarData = useMemo(() => {
    const raw: any[] = data?.monthlyCollection || [];
    const sliced = raw.slice(-6);
    return sliced.map((item) => ({
      shortMonth: String(item.month || '').split(' ')[0] || item.month,
      fullMonth: item.month,
      amount: Number(item.amount) || 0,
    }));
  }, [data]);

  if (loading) {
    return (
      <div className="bg-[#F4F7FC] min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" className="h-[50vh]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-[#F4F7FC] min-h-screen p-6 text-center text-slate-500 font-semibold">
        No financial data available. Please refresh.
      </div>
    );
  }

  const totalStudents = Number(data.totalStudents) || 0;
  const todayCollection = Number(data.todayCollection) || 0;
  const thisMonthCollection = Number(data.thisMonthCollection) || 0;
  const totalCollected = Number(data.totalCollected) || 0;
  const pendingDues = Number(data.pendingDues) || 0;
  const totalExpected = Number(data.totalExpected) || totalCollected + pendingDues;
  const collectedPct = totalExpected > 0
    ? Math.min(100, Math.round((totalCollected / totalExpected) * 100))
    : totalCollected > 0 ? 100 : 0;

  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - collectedPct / 100);

  return (
    <div className="p-3 sm:p-5 lg:p-6 bg-[#F4F7FC] min-h-screen space-y-4 sm:space-y-5 pb-10">
      {/* 1. Royal Navy + Curved Gold Ribbon + School Campus Banner */}
      <CampusHeroBanner
        headingPrefix=""
        hideAvatar
        titleNoUppercase
        name="Accountant Dashboard"
        subtitle="Manage fee collection, receipts, pending dues & financial records"
        titleRightBadge={
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-amber-400 text-[#0B245B] shadow-md font-black text-lg shrink-0">
            ₹
          </span>
        }
      />

      {/* 2. Row 1: 4 Pastel KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <PastelKpiCard
          label="Total Students"
          value={totalStudents.toLocaleString('en-IN')}
          icon={Users}
          cardCls="bg-[#EBF4FF] border-[#D4E6FF]"
          iconWrapCls="bg-[#D7E8FF] text-[#2563EB]"
          valueCls="text-slate-900"
          onClick={() => navigate('/fee-payment')}
        />
        <PastelKpiCard
          label="Today's Collection"
          value={`₹ ${todayCollection.toLocaleString('en-IN')}`}
          icon={IndianRupee}
          cardCls="bg-[#EAFAEE] border-[#CBEFD6]"
          iconWrapCls="bg-[#D1F4DC] text-[#16A34A]"
          valueCls="text-slate-900"
          onClick={() => navigate('/collect-payment')}
        />
        <PastelKpiCard
          label="This Month"
          value={`₹ ${thisMonthCollection.toLocaleString('en-IN')}`}
          icon={CalendarCheck}
          cardCls="bg-[#FFF4E5] border-[#FDE2BA]"
          iconWrapCls="bg-[#FFE7C4] text-[#D97706]"
          valueCls="text-slate-900"
          onClick={() => navigate('/finance')}
        />
        <PastelKpiCard
          label="Pending Dues"
          value={`₹ ${pendingDues.toLocaleString('en-IN')}`}
          icon={AlertCircle}
          cardCls="bg-[#FEECEF] border-[#FBD0D8]"
          iconWrapCls="bg-[#FAD8DF] text-[#DC2626]"
          valueCls="text-[#DC2626]"
          onClick={() => navigate('/fee-reminder')}
        />
      </div>

      {/* 3. Row 2: Monthly Fee Collection Bar Chart + Collection Overview Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Fee Collection Monthly Bar Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#EAF2FF] text-[#0B4FC5] flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </div>
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                Fee Collection <span className="font-semibold text-slate-500 text-xs">(Last 6 Months)</span>
              </h3>
            </div>
            <button
              type="button"
              onClick={handleExportReport}
              className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-[#0B4FC5]" />
              <span>Export Ledger</span>
            </button>
          </div>

          <div className="h-56 w-full">
            {monthlyBarData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyBarData} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="shortMonth"
                    tickLine={false}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tick={{ fill: '#475569', fontSize: 12, fontWeight: 700 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={formatCompactRupee}
                    tick={{ fill: '#64748B', fontSize: 11, fontWeight: 700 }}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '12px',
                      color: '#0F172A',
                      fontSize: '12px',
                      fontWeight: 700,
                      boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
                    }}
                    formatter={(val: any) => [`₹ ${Number(val || 0).toLocaleString('en-IN')}`, 'Collected']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullMonth || ''}
                  />
                  <Bar dataKey="amount" radius={[8, 8, 0, 0]} maxBarSize={54}>
                    {monthlyBarData.map((_, idx) => (
                      <Cell key={idx} fill={BAR_SHADES[idx % BAR_SHADES.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs font-semibold text-slate-400">
                No monthly fee collections recorded yet.
              </div>
            )}
          </div>
        </div>

        {/* Right: Collection Overview Donut Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#0B4FC5] text-white flex items-center justify-center font-black text-sm shrink-0">
                ₹
              </div>
              <h3 className="text-sm sm:text-base font-black text-slate-900">Collection Overview</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="px-3 py-1.5 rounded-xl bg-[#0B245B] hover:bg-blue-900 text-white text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Quick Collect
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-5 my-auto py-2">
            {/* Crisp Emerald SVG Progress Ring */}
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 132 132">
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="16"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="16"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black text-slate-900 leading-none">{collectedPct}%</span>
                <span className="text-[11px] font-bold text-slate-500 mt-1">Collected</span>
              </div>
            </div>

            {/* Aligned Breakdown Legend */}
            <div className="flex-1 w-full space-y-3.5">
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                <div className="flex items-center gap-2 font-bold text-slate-700">
                  <span className="w-3.5 h-3.5 rounded-sm bg-[#16A34A] shrink-0" />
                  <span>Collected</span>
                </div>
                <span className="font-black text-slate-900 tabular-nums">
                  ₹ {totalCollected.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                <div className="flex items-center gap-2 font-bold text-slate-700">
                  <span className="w-3.5 h-3.5 rounded-sm bg-[#CBD5E1] shrink-0" />
                  <span>Pending</span>
                </div>
                <span className="font-black text-slate-900 tabular-nums">
                  ₹ {pendingDues.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs sm:text-sm">
                <div className="flex items-center gap-2 font-bold text-slate-700">
                  <span className="w-3.5 h-3.5 rounded-sm bg-[#94A3B8] shrink-0" />
                  <span>Total</span>
                </div>
                <span className="font-black text-[#0B245B] tabular-nums">
                  ₹ {totalExpected.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Row 3: 4 Pastel Quick Action Shortcut Tiles (Matching Mockup Bottom Bar) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => navigate('/collect-payment')}
          className="rounded-2xl border border-[#C6EED7] bg-[#EAFBF0] hover:bg-[#DCF7E6] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col items-center justify-center text-center gap-2.5 cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#16A34A] text-white flex items-center justify-center shadow-xs">
            <Wallet className="w-6 h-6" />
          </div>
          <span className="text-sm font-black text-slate-900">Collect Fees</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/fee-payment')}
          className="rounded-2xl border border-[#CFE3FF] bg-[#EBF4FF] hover:bg-[#DCEAFE] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col items-center justify-center text-center gap-2.5 cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#D7E8FF] text-[#0284C7] flex items-center justify-center">
            <Printer className="w-6 h-6" />
          </div>
          <span className="text-sm font-black text-slate-900">Generate Receipt</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/fee-reminder')}
          className="rounded-2xl border border-[#E0D4FE] bg-[#F3EEFF] hover:bg-[#EAE1FF] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col items-center justify-center text-center gap-2.5 cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#E5DCFE] text-[#7C3AED] flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <span className="text-sm font-black text-slate-900">Student Dues</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/reports')}
          className="rounded-2xl border border-[#FDE2BA] bg-[#FFF4E5] hover:bg-[#FFE9CB] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col items-center justify-center text-center gap-2.5 cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#FFE7C4] text-[#D97706] flex items-center justify-center">
            <FileBarChart2 className="w-6 h-6" />
          </div>
          <span className="text-sm font-black text-slate-900">Collection Report</span>
        </button>
      </div>

      {/* 5. Recent Fee Transactions Ledger (Clean Light Table below fold) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#0B4FC5]" />
            <h3 className="text-sm font-black text-slate-900">Recent Fee Receipts</h3>
          </div>
          <button
            type="button"
            onClick={() => navigate('/fee-payment')}
            className="text-xs font-extrabold text-[#0B4FC5] hover:underline cursor-pointer"
          >
            View All Records →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200/80">
                <th className="px-5 py-3 font-extrabold text-[11px] uppercase tracking-wider">Receipt No</th>
                <th className="px-5 py-3 font-extrabold text-[11px] uppercase tracking-wider">Student</th>
                <th className="px-5 py-3 font-extrabold text-[11px] uppercase tracking-wider">Fee Component</th>
                <th className="px-5 py-3 font-extrabold text-[11px] uppercase tracking-wider">Mode</th>
                <th className="px-5 py-3 font-extrabold text-[11px] uppercase tracking-wider">Amount</th>
                <th className="px-5 py-3 text-right font-extrabold text-[11px] uppercase tracking-wider">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recentPayments?.length > 0 ? (
                data.recentPayments.slice(0, 8).map((p: any) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3 font-mono text-xs text-slate-600">{p.receiptNo || p.id.slice(0, 10)}</td>
                    <td className="px-5 py-3 font-bold text-slate-900">{p.student?.user?.name || 'Student'}</td>
                    <td className="px-5 py-3 text-slate-600 font-medium">{p.feeStructure?.name || 'Tuition Fee'}</td>
                    <td className="px-5 py-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0B4FC5] border border-blue-200/70 text-[10px] font-black uppercase">
                        {p.method}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-black text-slate-900 tabular-nums">
                      ₹{(Number(p.amountPaid) || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadInvoice(p.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#0B4FC5] hover:bg-blue-50 border border-slate-200 transition cursor-pointer"
                        title="Download PDF Invoice"
                      >
                        <FileDown className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-xs font-semibold text-slate-400">
                    No fee receipts recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Collect Payment Modal */}
      {showModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-200/75 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 shadow-2xl z-10">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-[#16A34A]" />
                  Quick Fee Collection
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Record a student payment directly into the fee ledger.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitPayment} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Student *</label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <select
                    required
                    value={selectedStudent}
                    onChange={(e) => setSelectedStudent(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-[#0B4FC5]"
                  >
                    <option value="">-- Choose Student --</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.user?.name || 'Student'} ({s.rollNo})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Fee Component *</label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <select
                    required
                    value={selectedStructure}
                    onChange={(e) => setSelectedStructure(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-[#0B4FC5]"
                  >
                    <option value="">-- Select Fee Head --</option>
                    {structures.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} - ₹{Number(st.amount || 0).toLocaleString('en-IN')} ({st.class?.name || 'All'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Amount Paid (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 5000"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 outline-none focus:border-[#0B4FC5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Payment Date *</label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 outline-none focus:border-[#0B4FC5]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Mode</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-[#0B4FC5]"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI / QR Code</option>
                  <option value="ONLINE">Online Transfer</option>
                  <option value="BANK_TRANSFER">Bank Deposit</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Remarks (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="Receipt note, UTR, or cheque number..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-[#0B4FC5]"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPayment}
                  className="flex-1 py-2.5 rounded-xl bg-[#16A34A] hover:bg-emerald-700 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isSubmittingPayment ? 'Saving...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default AccountantDashboard;
