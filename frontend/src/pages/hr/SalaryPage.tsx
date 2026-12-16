import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import api from '../../api/axios';
import { SCHOOL_NAME, SCHOOL_SHORT_NAME, getSchoolBranding } from '../../config/branding';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { getPhotoUrl } from '../../utils/photo';
import {
  DollarSign, Users, TrendingUp, TrendingDown,
  Search, Download, FileSpreadsheet, FileText,
  CheckCircle2, Clock, Plus, Trash2, Eye,
  X, Zap, Calculator, Edit3, Landmark, SlidersHorizontal, Wallet
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip,
  PieChart, Pie, Cell, CartesianGrid
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import {
  type StaffProfileRecord,
  type SalaryRecord,
  StaffProfileModal,
  PayrollDryRunModal,
  EditSalarySlipModal,
  PaymentConfirmModal,
} from './PayrollModals';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const PIE_COLORS = ['#5B3DF5', '#EC4899', '#10B981', '#F59E0B', '#8B5CF6', '#06B6D4', '#3B82F6', '#64748B'];

interface TeacherOption {
  id: string;
  employeeId: string;
  specialization?: string;
  user: { name: string; email: string };
}

export const SalaryPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState<'PAYROLL' | 'PROFILES'>('PAYROLL');
  const [salaries, setSalaries] = useState<SalaryRecord[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [staffProfiles, setStaffProfiles] = useState<StaffProfileRecord[]>([]);
  const [schoolInfo, setSchoolInfo] = useState<{
    schoolName: string;
    address: string;
    phone: string;
    email: string;
  }>({
    schoolName: getSchoolBranding().schoolName,
    address: getSchoolBranding().address || '',
    phone: getSchoolBranding().phone || '',
    email: getSchoolBranding().email || '',
  });
  const [loading, setLoading] = useState(true);
  const [profilesLoading, setProfilesLoading] = useState(false);
  const [analytics, setAnalytics] = useState<any>(null);

  // Filters
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [profileSearch, setProfileSearch] = useState<string>('');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDryRunModal, setShowDryRunModal] = useState(false);
  const [viewPayslipRecord, setViewPayslipRecord] = useState<SalaryRecord | null>(null);
  const [editRecord, setEditRecord] = useState<SalaryRecord | null>(null);
  const [editingProfile, setEditingProfile] = useState<StaffProfileRecord | null>(null);
  const [paymentModal, setPaymentModal] = useState<{
    mode: 'SINGLE' | 'BULK';
    record?: SalaryRecord | null;
  } | null>(null);

  // Manual Single Record Form
  const [form, setForm] = useState({
    teacherId: '',
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    basicSalary: '',
    hra: '0',
    da: '0',
    ta: '0',
    specialAllowance: '0',
    bonus: '0',
    pfDeduction: '0',
    ptDeduction: '0',
    advanceDeduction: '0',
    remarks: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchSchoolSettings = async () => {
    try {
      const res: any = await api.get('/api/settings');
      const d = res.data?.data || res.data;
      if (d) {
        setSchoolInfo({
          schoolName: d.schoolName || getSchoolBranding().schoolName,
          address: d.address || '',
          phone: d.phone || '',
          email: d.email || '',
        });
      }
    } catch {}
  };

  const fetchProfiles = async () => {
    if (!isAdmin) return;
    setProfilesLoading(true);
    try {
      const res: any = await api.get('/api/salary/profiles');
      const data = res.data?.data || res.data || [];
      setStaffProfiles(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Failed to load staff pay structures');
    } finally {
      setProfilesLoading(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        const [salRes, anaRes]: any = await Promise.all([
          api.get('/api/salary', { params: { year: selectedYear, month: selectedMonth } }),
          api.get('/api/salary/analytics', { params: { year: selectedYear, month: selectedMonth } }).catch(() => null),
        ]);
        const data = salRes.data?.data || salRes.data || [];
        setSalaries(Array.isArray(data) ? data : []);
        if (anaRes) {
          setAnalytics(anaRes.data?.data || anaRes.data || null);
        }
      } else {
        const salRes: any = await api.get('/api/salary', { params: { year: selectedYear, month: 'ALL' } });
        const data = salRes.data?.data || salRes.data || [];
        setSalaries(Array.isArray(data) ? data : []);
      }
    } catch {
      toast.error('Failed to load salary data');
    } finally {
      setLoading(false);
    }
  };

  const fetchTeachers = async () => {
    try {
      const res: any = await api.get('/api/teachers', { params: { limit: 300 } });
      const data = res.data?.data || res.data || [];
      setTeachers(Array.isArray(data) ? data : []);
    } catch {}
  };

  useEffect(() => {
    fetchSchoolSettings();
  }, []);

  useEffect(() => {
    fetchData();
    if (isAdmin && teachers.length === 0) fetchTeachers();
    if (isAdmin) fetchProfiles();
  }, [selectedYear, selectedMonth]);

  // Autofill Manual Salary Form from saved StaffProfile when teacher changes
  const handleSelectTeacherForManual = (teacherId: string) => {
    const prof = staffProfiles.find((p) => p.teacherId === teacherId);
    setForm((f) => ({
      ...f,
      teacherId,
      basicSalary: prof && prof.basicSalary > 0 ? String(prof.basicSalary) : f.basicSalary,
      hra: prof ? String(prof.hra || 0) : '0',
      da: prof ? String(prof.da || 0) : '0',
      ta: prof ? String(prof.ta || 0) : '0',
      specialAllowance: prof ? String(prof.specialAllowance || 0) : '0',
      pfDeduction: prof ? String(prof.pfDeduction || 0) : '0',
      ptDeduction: prof ? String(prof.ptDeduction || 0) : '0',
    }));
  };

  const departments = useMemo(() => {
    const depts = new Set<string>();
    salaries.forEach((s) => {
      const d = s.profile?.department || s.teacher.specialization;
      if (d) depts.add(d);
    });
    staffProfiles.forEach((p) => {
      if (p.department) depts.add(p.department);
    });
    return Array.from(depts);
  }, [salaries, staffProfiles]);

  const filteredSalaries = useMemo(() => {
    return salaries.filter((s) => {
      const query = searchQuery.toLowerCase().trim();
      const name = s.teacher.user.name.toLowerCase();
      const empId = s.teacher.employeeId.toLowerCase();
      const matchesSearch = !query || name.includes(query) || empId.includes(query);

      const dept = s.profile?.department || s.teacher.specialization || 'Teaching Staff';
      const matchesDept = selectedDept === 'ALL' || dept === selectedDept;

      const matchesStatus = selectedStatus === 'ALL' || s.status === selectedStatus;

      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [salaries, searchQuery, selectedDept, selectedStatus]);

  const filteredProfiles = useMemo(() => {
    const q = profileSearch.trim().toLowerCase();
    if (!q) return staffProfiles;
    return staffProfiles.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.employeeId.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q) ||
        p.designation.toLowerCase().includes(q)
    );
  }, [staffProfiles, profileSearch]);

  const configuredProfilesCount = useMemo(
    () => staffProfiles.filter((p) => p.isConfigured && p.basicSalary > 0).length,
    [staffProfiles]
  );

  // Genuine KPI Metrics (Zero fake values)
  const kpiData = useMemo(() => {
    if (analytics?.kpi) return analytics.kpi;
    const totalCost = salaries.reduce((sum, s) => sum + s.netSalary, 0);
    const totalEmployees = teachers.length || salaries.length;
    const avgSalary = salaries.length > 0 ? Math.round(totalCost / salaries.length) : 0;
    const pendingList = salaries.filter((s) => s.status === 'PENDING');
    const paidList = salaries.filter((s) => s.status === 'PAID');
    return {
      totalPayrollCost: totalCost,
      previousMonthCost: 0,
      trendPercent: null,
      totalEmployees,
      generatedCount: salaries.length,
      configuredProfilesCount,
      configuredMonthlyGross: 0,
      configuredMonthlyNet: 0,
      averageSalary: avgSalary,
      pendingApprovals: pendingList.length,
      paidCount: paidList.length,
      paidAmount: paidList.reduce((acc, s) => acc + s.netSalary, 0),
      pendingAmount: pendingList.reduce((acc, s) => acc + s.netSalary, 0),
    };
  }, [analytics, salaries, teachers, configuredProfilesCount]);

  const breakdownData = useMemo(() => {
    if (analytics?.breakdown) return analytics.breakdown;
    const totalBasic = salaries.reduce((sum, s) => sum + s.basicSalary, 0);
    const totalAllowances = salaries.reduce((sum, s) => sum + s.allowances, 0);
    const totalDeductions = salaries.reduce((sum, s) => sum + s.deductions, 0);
    const totalNet = salaries.reduce((sum, s) => sum + s.netSalary, 0);
    return {
      totalBasic,
      totalAllowances,
      totalDeductions,
      totalGross: totalBasic + totalAllowances,
      totalNet,
    };
  }, [analytics, salaries]);

  // 100% Real Monthly Trend (Never simulated)
  const monthlyTrendData = useMemo(() => {
    if (Array.isArray(analytics?.monthlyTrend)) return analytics.monthlyTrend;
    return [];
  }, [analytics]);

  // 100% Real Department Distribution (Empty when 0 records)
  const deptDistributionData = useMemo(() => {
    if (Array.isArray(analytics?.departmentDistribution)) return analytics.departmentDistribution;
    return [];
  }, [analytics]);

  // Actions
  const handleSaveSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.teacherId) {
      toast.error('Please select an employee');
      return;
    }
    if (!form.basicSalary || Number(form.basicSalary) <= 0) {
      toast.error('Please enter a valid Basic Salary');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/salary', {
        ...form,
        basicSalary: Number(form.basicSalary) || 0,
        hra: Number(form.hra) || 0,
        da: Number(form.da) || 0,
        ta: Number(form.ta) || 0,
        specialAllowance: Number(form.specialAllowance) || 0,
        bonus: Number(form.bonus) || 0,
        pfDeduction: Number(form.pfDeduction) || 0,
        ptDeduction: Number(form.ptDeduction) || 0,
        advanceDeduction: Number(form.advanceDeduction) || 0,
      });
      toast.success('Salary record saved successfully!');
      setShowAddModal(false);
      fetchData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save salary record');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this salary record?')) return;
    try {
      await api.delete(`/api/salary/${id}`);
      toast.success('Record deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete');
    }
  };

  // Export Detailed Ledger Excel
  const handleExportExcel = () => {
    if (filteredSalaries.length === 0) {
      toast.error('No salary records to export');
      return;
    }
    const data = filteredSalaries.map((s, idx) => ({
      'S.No': idx + 1,
      'Employee ID': s.teacher.employeeId,
      'Employee Name': s.teacher.user.name,
      'Designation': s.profile?.designation || 'Teacher',
      'Department': s.profile?.department || s.teacher.specialization || 'Teaching Staff',
      'Month / Year': `${MONTHS[s.month - 1]} ${s.year}`,
      'Basic Salary (INR)': s.basicSalary,
      'HRA + DA + TA + Special (INR)': (s.hra || 0) + (s.da || 0) + (s.ta || 0) + (s.specialAllowance || 0),
      'Bonus (INR)': s.bonus || 0,
      'Total Allowances (INR)': s.allowances,
      'PF (INR)': s.pfDeduction || 0,
      'PT / TDS (INR)': s.ptDeduction || 0,
      'Advance Recovery (INR)': s.advanceDeduction || 0,
      'LOP Days': s.lopDays || 0,
      'LOP Deduction (INR)': s.lopAmount || 0,
      'Total Deductions (INR)': s.deductions,
      'Net Pay (INR)': s.netSalary,
      'Status': s.status,
      'Payment Mode': s.paymentMode || '-',
      'Transaction Ref / UTR': s.transactionRef || '-',
      'Paid On': s.paidOn ? new Date(s.paidOn).toLocaleDateString() : '-',
      'Remarks': s.remarks || '',
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Payroll_${selectedMonth}_${selectedYear}`);
    XLSX.writeFile(wb, `Payroll_Ledger_${MONTHS[selectedMonth - 1]}_${selectedYear}.xlsx`);
    toast.success('Payroll ledger exported!');
  };

  // Export Bank Transfer NEFT Sheet
  const handleExportBankPayoutSheet = () => {
    if (filteredSalaries.length === 0) {
      toast.error('No salary records to export');
      return;
    }
    const rows = filteredSalaries.map((s, idx) => ({
      'S.No': idx + 1,
      'Employee ID': s.teacher.employeeId,
      'Beneficiary Name': s.teacher.user.name,
      'Bank Name': s.profile?.bankName || 'Not Configured',
      'Account Number': s.profile?.accountNumber || 'Not Configured',
      'IFSC Code': s.profile?.ifscCode || '-',
      'UPI ID': s.profile?.upiId || '-',
      'Net Payable (INR)': s.netSalary,
      'Status': s.status,
      'Remarks': `Salary ${MONTHS[s.month - 1]} ${s.year}`,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Bank_NEFT_Payout');
    XLSX.writeFile(wb, `Bank_NEFT_Payout_${MONTHS[selectedMonth - 1]}_${selectedYear}.xlsx`);
    toast.success('Bank NEFT payout sheet downloaded!');
  };

  // Generate Single Employee PDF Payslip using REAL School Settings & Components
  const handleDownloadPayslipPDF = (record: SalaryRecord) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const hraAmt = record.hra || 0;
    const daAmt = record.da || 0;
    const taAmt = record.ta || 0;
    const specAmt = record.specialAllowance || 0;
    const bonusAmt = record.bonus || 0;
    const otherAllow = Math.max(0, record.allowances - (hraAmt + daAmt + taAmt + specAmt + bonusAmt));

    const pfAmt = record.pfDeduction || 0;
    const ptAmt = record.ptDeduction || 0;
    const advAmt = record.advanceDeduction || 0;
    const lopAmt = record.lopAmount || Math.max(0, record.deductions - (pfAmt + ptAmt + advAmt));

    // School Header (Real Settings)
    doc.setFillColor(79, 70, 229);
    doc.rect(0, 0, 210, 34, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.text((schoolInfo.schoolName || 'SCHOOL ERP PAYROLL').toUpperCase(), 105, 13, { align: 'center' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    if (schoolInfo.address) {
      doc.text(schoolInfo.address, 105, 20, { align: 'center' });
    }
    const contactLine = [
      schoolInfo.phone ? `Phone: ${schoolInfo.phone}` : '',
      schoolInfo.email ? `Email: ${schoolInfo.email}` : '',
    ]
      .filter(Boolean)
      .join('  |  ');
    if (contactLine) {
      doc.text(contactLine, 105, 26, { align: 'center' });
    }

    // Banner
    doc.setFillColor(241, 245, 249);
    doc.rect(14, 40, 182, 11, 'F');
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(`SALARY PAYSLIP — ${MONTHS[record.month - 1].toUpperCase()} ${record.year}`, 105, 47.5, { align: 'center' });

    const maskedBank = record.profile?.accountLast4
      ? `${record.profile?.bankName || 'Bank'} (XXXX${record.profile.accountLast4})`
      : record.profile?.upiId || 'Not Linked';

    // Employee Info Box
    autoTable(doc, {
      startY: 55,
      margin: { left: 14, right: 14 },
      theme: 'grid',
      body: [
        ['Employee Name:', record.teacher.user.name, 'Employee ID:', record.teacher.employeeId],
        ['Designation:', record.profile?.designation || 'Teacher', 'Department:', record.profile?.department || record.teacher.specialization || 'Teaching Staff'],
        ['Bank / Mode:', maskedBank, 'Status:', `${record.status}${record.paymentMode ? ` (${record.paymentMode})` : ''}`],
        ['Paid Date:', record.paidOn ? new Date(record.paidOn).toLocaleDateString() : 'Pending', 'Txn / UTR Ref:', record.transactionRef || '-'],
        [
          'Attendance:',
          `Days: ${record.workingDays || 30} | P: ${record.presentDays || 0} | HD: ${record.halfDays || 0} | LOP: ${record.lopDays || 0}`,
          'Remarks:',
          record.remarks || 'Regular Monthly Payroll',
        ],
      ],
      styles: { fontSize: 8.5, cellPadding: 2.8, textColor: [30, 41, 59] },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 30, fillColor: [248, 250, 252] },
        2: { fontStyle: 'bold', cellWidth: 30, fillColor: [248, 250, 252] },
      },
    });

    // Real Earnings & Deductions Table
    const earningsRows: [string, string][] = [
      ['Basic Salary', `Rs. ${record.basicSalary.toLocaleString('en-IN')}`],
    ];
    if (hraAmt > 0) earningsRows.push(['House Rent Allowance (HRA)', `Rs. ${hraAmt.toLocaleString('en-IN')}`]);
    if (daAmt > 0) earningsRows.push(['Dearness Allowance (DA)', `Rs. ${daAmt.toLocaleString('en-IN')}`]);
    if (taAmt > 0) earningsRows.push(['Travel Allowance (TA)', `Rs. ${taAmt.toLocaleString('en-IN')}`]);
    if (specAmt > 0) earningsRows.push(['Special Allowance', `Rs. ${specAmt.toLocaleString('en-IN')}`]);
    if (otherAllow > 0) earningsRows.push(['Other Allowances', `Rs. ${otherAllow.toLocaleString('en-IN')}`]);
    if (bonusAmt > 0) earningsRows.push(['Bonus / Incentive', `Rs. ${bonusAmt.toLocaleString('en-IN')}`]);

    const deductionRows: [string, string][] = [];
    if (pfAmt > 0) deductionRows.push(['Provident Fund (PF)', `Rs. ${pfAmt.toLocaleString('en-IN')}`]);
    if (ptAmt > 0) deductionRows.push(['Professional Tax / TDS', `Rs. ${ptAmt.toLocaleString('en-IN')}`]);
    if (advAmt > 0) deductionRows.push(['Advance / Loan Recovery', `Rs. ${advAmt.toLocaleString('en-IN')}`]);
    if (lopAmt > 0) deductionRows.push([`Loss of Pay (${record.lopDays || 0} day(s))`, `Rs. ${lopAmt.toLocaleString('en-IN')}`]);
    if (deductionRows.length === 0) deductionRows.push(['Standard Deductions', 'Rs. 0']);

    const maxRows = Math.max(earningsRows.length, deductionRows.length);
    const mergedBody: any[] = [];
    for (let i = 0; i < maxRows; i++) {
      mergedBody.push([
        earningsRows[i]?.[0] || '',
        earningsRows[i]?.[1] || '',
        deductionRows[i]?.[0] || '',
        deductionRows[i]?.[1] || '',
      ]);
    }
    mergedBody.push([
      { content: 'Total Gross Earnings', styles: { fontStyle: 'bold' } },
      { content: `Rs. ${(record.basicSalary + record.allowances).toLocaleString('en-IN')}`, styles: { fontStyle: 'bold' } },
      { content: 'Total Deductions', styles: { fontStyle: 'bold', textColor: [220, 38, 38] } },
      { content: `Rs. ${record.deductions.toLocaleString('en-IN')}`, styles: { fontStyle: 'bold', textColor: [220, 38, 38] } },
    ]);

    const finalY = (doc as any).lastAutoTable.finalY + 7;
    autoTable(doc, {
      startY: finalY,
      margin: { left: 14, right: 14 },
      head: [['Earnings Component', 'Amount (INR)', 'Deductions Component', 'Amount (INR)']],
      body: mergedBody,
      headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255] },
      styles: { fontSize: 8.8, cellPadding: 3 },
    });

    // Net Pay Box
    const netY = (doc as any).lastAutoTable.finalY + 8;
    doc.setFillColor(238, 242, 255);
    doc.setDrawColor(79, 70, 229);
    doc.roundedRect(14, netY, 182, 22, 3, 3, 'FD');

    doc.setTextColor(79, 70, 229);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('NET SALARY PAYABLE:', 20, netY + 9.5);

    doc.setFontSize(16);
    doc.text(`INR ${record.netSalary.toLocaleString('en-IN')}/-`, 20, netY + 17.5);

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Verified School ERP Payroll Statement', 120, netY + 14);

    // Signatures
    const sigY = netY + 34;
    doc.setDrawColor(200, 200, 200);
    doc.line(20, sigY, 70, sigY);
    doc.line(140, sigY, 190, sigY);
    doc.setTextColor(70, 70, 70);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text('Employee Signature', 45, sigY + 5, { align: 'center' });
    doc.text('Authorized Signatory / Principal', 165, sigY + 5, { align: 'center' });

    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(`System generated payslip — ${schoolInfo.schoolName}`, 105, 285, { align: 'center' });

    doc.save(`Payslip_${record.teacher.employeeId}_${MONTHS[record.month - 1]}_${record.year}.pdf`);
    toast.success(`Payslip for ${record.teacher.user.name} downloaded!`);
  };

  /* ═══════════════════════════════════════════════════════════
   * TEACHER SELF-SERVICE PAYSLIPS VIEW
   * ═══════════════════════════════════════════════════════════ */
  if (!isAdmin) {
    const ytdEarned = salaries.reduce((sum, s) => sum + s.netSalary, 0);
    const paidSlips = salaries.filter((s) => s.status === 'PAID');
    const latestSlip = salaries[0] || null;

    return (
      <div className="flex flex-col min-h-screen bg-[#F4F7FC] pb-16">
        <PageHeader
          title="My Payslips & Earnings"
          icon={<Wallet className="w-5 h-5" />}
          action={
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
              className="px-3.5 py-2 rounded-xl bg-white/95 text-slate-900 font-bold text-xs shadow-xs outline-none cursor-pointer"
            >
              {[2024, 2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          }
        />

        <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">FY {selectedYear} Total Earnings</span>
              <div className="text-2xl font-black text-indigo-700 mt-1">₹{ytdEarned.toLocaleString('en-IN')}</div>
              <p className="text-xs text-slate-500 font-semibold mt-1">{salaries.length} monthly payslip(s)</p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Latest Net Salary</span>
              <div className="text-2xl font-black text-slate-900 mt-1">
                ₹{(latestSlip?.netSalary || 0).toLocaleString('en-IN')}
              </div>
              <p className="text-xs text-slate-500 font-semibold mt-1">
                {latestSlip ? `${MONTHS[latestSlip.month - 1]} ${latestSlip.year}` : 'No records yet'}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Disbursements Received</span>
              <div className="text-2xl font-black text-emerald-600 mt-1">{paidSlips.length} Paid</div>
              <p className="text-xs text-slate-500 font-semibold mt-1">
                {salaries.length - paidSlips.length} Pending approval
              </p>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            {loading ? (
              <div className="py-16 flex justify-center"><LoadingSpinner size="lg" /></div>
            ) : salaries.length === 0 ? (
              <div className="p-12 text-center text-xs font-bold text-slate-500">
                No salary payslips published yet for {selectedYear}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-black uppercase text-[10.5px] tracking-wider">
                      <th className="py-3.5 px-5">Month / Year</th>
                      <th className="py-3.5 px-4">Basic Pay</th>
                      <th className="py-3.5 px-4">Allowances</th>
                      <th className="py-3.5 px-4">Deductions &amp; LOP</th>
                      <th className="py-3.5 px-4">Net Payable</th>
                      <th className="py-3.5 px-4">Status &amp; Mode</th>
                      <th className="py-3.5 px-5 text-right">Payslip</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                    {salaries.map((sal) => (
                      <tr key={sal.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-5 font-black text-slate-900">
                          {MONTHS[sal.month - 1]} {sal.year}
                        </td>
                        <td className="py-3.5 px-4">₹{sal.basicSalary.toLocaleString('en-IN')}</td>
                        <td className="py-3.5 px-4 text-emerald-600">+₹{sal.allowances.toLocaleString('en-IN')}</td>
                        <td className="py-3.5 px-4 text-rose-600">
                          -₹{sal.deductions.toLocaleString('en-IN')}
                          {(sal.lopDays || 0) > 0 && (
                            <span className="block text-[10px] text-amber-600">{sal.lopDays}d LOP</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-black text-indigo-700 text-sm">
                          ₹{sal.netSalary.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-1 rounded-full text-[10.5px] font-black ${sal.status === 'PAID' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                            {sal.status}
                          </span>
                          {sal.paymentMode && (
                            <span className="block text-[10px] text-slate-400 mt-0.5">{sal.paymentMode}</span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => setViewPayslipRecord(sal)}
                              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-bold cursor-pointer"
                            >
                              View
                            </button>
                            <button
                              onClick={() => handleDownloadPayslipPDF(sal)}
                              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                            >
                              PDF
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

        {/* Digital Payslip Viewer reused below */}
        {viewPayslipRecord && (
          <DigitalPayslipPreviewModal
            record={viewPayslipRecord}
            schoolInfo={schoolInfo}
            onClose={() => setViewPayslipRecord(null)}
            onDownload={() => handleDownloadPayslipPDF(viewPayslipRecord)}
          />
        )}
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════
   * ADMIN / PRINCIPAL / HR WORKSPACE VIEW (LIGHT THEME)
   * ═══════════════════════════════════════════════════════════ */
  return (
    <div className="flex flex-col min-h-screen bg-[#F4F7FC] pb-16 font-sans">
      <PageHeader
        title="HR & Staff Payroll"
        icon={<DollarSign className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowDryRunModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-sm transition cursor-pointer"
            >
              <Zap className="w-4 h-4" /> Process Payroll
            </button>
            <button
              onClick={() => navigate('/hr/salary/new')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Record
            </button>
            <button
              onClick={handleExportBankPayoutSheet}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-indigo-700 font-bold text-xs shadow-2xs hover:bg-indigo-50 transition cursor-pointer"
              title="Download Bank NEFT Transfer Sheet"
            >
              <Landmark className="w-4 h-4" /> Bank Sheet
            </button>
            <button
              onClick={handleExportExcel}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs shadow-2xs hover:bg-slate-50 transition cursor-pointer"
              title="Export Full Payroll Excel"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Export
            </button>
          </div>
        }
      />

      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
        {/* Clean Light-Theme Workspace Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-2xl bg-white border border-slate-200 shadow-2xs gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('PAYROLL')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'PAYROLL'
                  ? 'bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" /> Monthly Payroll &amp; Analytics
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('PROFILES')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'PROFILES'
                  ? 'bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Staff Pay Structures &amp; Bank ({configuredProfilesCount}/{staffProfiles.length || teachers.length})
            </button>
          </div>
        </div>

        {activeTab === 'PROFILES' ? (
          /* ── TAB 2: STAFF PAY STRUCTURES & BANK DIRECTORY ── */
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-slate-900">Employee Pay Scales &amp; Bank Accounts</h2>
                <p className="text-xs text-slate-500 font-medium">
                  Configure individual Basic Pay, HRA/DA/TA, PF/PT deductions, Leave quota &amp; Bank/IFSC once — auto-used in monthly payroll.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={profileSearch}
                  onChange={(e) => setProfileSearch(e.target.value)}
                  placeholder="Search staff name, ID, dept..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
              {profilesLoading ? (
                <div className="py-16 flex justify-center"><LoadingSpinner size="lg" /></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-black uppercase text-[10.5px] tracking-wider">
                        <th className="py-3.5 px-5">Staff Member</th>
                        <th className="py-3.5 px-4">Designation / Dept</th>
                        <th className="py-3.5 px-4">Basic Pay</th>
                        <th className="py-3.5 px-4">Allowances</th>
                        <th className="py-3.5 px-4">PF + PT</th>
                        <th className="py-3.5 px-4">Est. Net Pay</th>
                        <th className="py-3.5 px-4">Bank / UPI</th>
                        <th className="py-3.5 px-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                      {filteredProfiles.map((p) => {
                        const totalAllow = p.hra + p.da + p.ta + p.specialAllowance;
                        const totalDed = p.pfDeduction + p.ptDeduction;
                        return (
                          <tr key={p.teacherId} className="hover:bg-slate-50/70">
                            <td className="py-3.5 px-5">
                              <div className="font-bold text-slate-900">{p.name}</div>
                              <div className="text-[11px] text-slate-400">{p.employeeId}</div>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-bold text-slate-800">{p.designation}</span>
                              <span className="block text-[10.5px] text-slate-400">{p.department}</span>
                            </td>
                            <td className="py-3.5 px-4 font-bold text-slate-900">
                              {p.isConfigured ? `₹${p.basicSalary.toLocaleString('en-IN')}` : <span className="text-amber-600 font-extrabold">Not Set</span>}
                            </td>
                            <td className="py-3.5 px-4 text-emerald-600 font-bold">
                              +₹{totalAllow.toLocaleString('en-IN')}
                            </td>
                            <td className="py-3.5 px-4 text-rose-600 font-bold">
                              -₹{totalDed.toLocaleString('en-IN')}
                            </td>
                            <td className="py-3.5 px-4 font-black text-indigo-700">
                              ₹{p.estimatedNetPay.toLocaleString('en-IN')}
                            </td>
                            <td className="py-3.5 px-4">
                              {p.accountNumber ? (
                                <div>
                                  <span className="text-slate-800 font-bold">{p.bankName || 'Bank'} ••{p.accountNumber.slice(-4)}</span>
                                  <span className="block text-[10px] text-slate-400">{p.ifscCode}</span>
                                </div>
                              ) : p.upiId ? (
                                <span className="text-indigo-600 font-bold">{p.upiId}</span>
                              ) : (
                                <span className="text-slate-400 italic">No bank linked</span>
                              )}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <button
                                onClick={() => setEditingProfile(p)}
                                className="px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-extrabold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Edit3 className="w-3.5 h-3.5" /> {p.isConfigured ? 'Edit Scale' : 'Configure'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ── TAB 1: MONTHLY PAYROLL & ANALYTICS ── */
          <>
            {/* 1. 4 Real KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Total Payroll Cost</span>
                  <div className="w-10 h-10 rounded-2xl bg-[#EFEAFE] text-[#5B3DF5] flex items-center justify-center">
                    <DollarSign className="w-5 h-5" />
                  </div>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  ₹{kpiData.totalPayrollCost.toLocaleString('en-IN')}
                </h2>
                <div className="mt-2 text-xs font-semibold">
                  {kpiData.generatedCount === 0 ? (
                    <span className="text-amber-600">Not processed for {MONTHS[selectedMonth - 1]}</span>
                  ) : kpiData.trendPercent === null ? (
                    <span className="text-slate-500">No previous month baseline</span>
                  ) : kpiData.trendPercent >= 0 ? (
                    <span className="text-emerald-600 inline-flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" /> +{kpiData.trendPercent}% vs last month
                    </span>
                  ) : (
                    <span className="text-rose-600 inline-flex items-center gap-1">
                      <TrendingDown className="w-3.5 h-3.5" /> {kpiData.trendPercent}% vs last month
                    </span>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Total Staff Enrolled</span>
                  <div className="w-10 h-10 rounded-2xl bg-[#EAF3FF] text-[#2563EB] flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {kpiData.totalEmployees}
                  </h2>
                  <span className="text-xs font-bold text-slate-400">Employees</span>
                </div>
                <p className="text-xs font-semibold text-slate-500 mt-2">
                  {kpiData.configuredProfilesCount} pay scales • {salaries.length} slips this month
                </p>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Average Net Salary</span>
                  <div className="w-10 h-10 rounded-2xl bg-[#EAFAEE] text-[#16A34A] flex items-center justify-center">
                    <Calculator className="w-5 h-5" />
                  </div>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  ₹{kpiData.averageSalary.toLocaleString('en-IN')}
                </h2>
                <p className="text-xs font-semibold text-slate-500 mt-2">
                  {kpiData.configuredMonthlyNet > 0
                    ? `Configured budget: ₹${kpiData.configuredMonthlyNet.toLocaleString('en-IN')}`
                    : 'Set employee pay scales to compute budget'}
                </p>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Pending Approvals</span>
                  <div className="w-10 h-10 rounded-2xl bg-[#FFF4E5] text-[#D97706] flex items-center justify-center">
                    <Clock className="w-5 h-5" />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <h2 className="text-2xl sm:text-3xl font-black text-amber-600 tracking-tight">
                    {kpiData.pendingApprovals}
                  </h2>
                  <span className="text-xs font-bold text-slate-400">Slips</span>
                </div>
                <div className="flex items-center justify-between mt-2 text-xs font-semibold">
                  <span className="text-slate-500">
                    {kpiData.paidCount} Paid (₹{(kpiData.paidAmount || 0).toLocaleString('en-IN')})
                  </span>
                  {kpiData.pendingApprovals > 0 && (
                    <button
                      onClick={() => setPaymentModal({ mode: 'BULK' })}
                      className="text-indigo-600 hover:text-indigo-800 font-extrabold underline cursor-pointer"
                    >
                      Approve All
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 2. 100% Real Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-black text-slate-900 text-base">Monthly Payroll Trend</h3>
                    <p className="text-xs text-slate-400 font-semibold">Actual 6-month Gross vs Net disbursement from ledger</p>
                  </div>
                  <span className="text-xs font-extrabold px-2.5 py-1 rounded-xl bg-[#EFEAFE] text-[#5B3DF5]">
                    FY {selectedYear}
                  </span>
                </div>
                <div className="h-64 w-full">
                  {monthlyTrendData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyTrendData} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#5B3DF5" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#5B3DF5" stopOpacity={0.0} />
                          </linearGradient>
                          <linearGradient id="colorGross" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                        <RechartsTooltip
                          contentStyle={{ borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 8px 20px rgba(15,23,42,0.08)' }}
                          formatter={(value: any, name: any) => [`₹${Number(value).toLocaleString('en-IN')}`, name || 'Amount']}
                        />
                        <Area type="monotone" dataKey="grossPayroll" name="Gross Pay" stroke="#10B981" strokeWidth={2} strokeDasharray="4 4" fillOpacity={1} fill="url(#colorGross)" />
                        <Area type="monotone" dataKey="netPayroll" name="Net Pay" stroke="#5B3DF5" strokeWidth={2.5} fillOpacity={1} fill="url(#colorNet)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs font-bold text-slate-400">
                      No historical payroll records available yet.
                    </div>
                  )}
                </div>
              </div>

              {/* Department Distribution (Real only!) */}
              <div className="lg:col-span-5 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
                <div>
                  <h3 className="font-black text-slate-900 text-base">Department Distribution</h3>
                  <p className="text-xs text-slate-400 font-semibold">
                    {MONTHS[selectedMonth - 1]} {selectedYear} actual salary allocation
                  </p>
                </div>

                <div className="h-44 w-full flex items-center justify-center my-2">
                  {deptDistributionData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={deptDistributionData}
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={68}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {deptDistributionData.map((_: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip
                          contentStyle={{ borderRadius: '14px', border: '1px solid #E2E8F0' }}
                          formatter={(val: any, _name: any, item: any) => [
                            `₹${Number(val).toLocaleString('en-IN')} (${item?.payload?.count || 0} staff)`,
                            item?.payload?.name || 'Dept',
                          ]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center space-y-2.5 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 w-full">
                      <p className="text-xs font-bold text-slate-600">
                        No payroll slips generated for {MONTHS[selectedMonth - 1]} {selectedYear}
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowDryRunModal(true)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Zap className="w-3.5 h-3.5" /> Run Monthly Preview
                      </button>
                    </div>
                  )}
                </div>

                {/* Real Gross vs Deductions Summary Bar */}
                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex justify-between font-bold">
                    <span className="text-slate-600">Gross: ₹{breakdownData.totalGross.toLocaleString('en-IN')}</span>
                    <span className="text-rose-600">Deductions: -₹{breakdownData.totalDeductions.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                    {breakdownData.totalGross > 0 && (
                      <>
                        <div
                          className="h-full bg-[#5B3DF5]"
                          style={{
                            width: `${Math.min(100, Math.round((breakdownData.totalNet / breakdownData.totalGross) * 100))}%`,
                          }}
                        />
                        <div
                          className="h-full bg-rose-500"
                          style={{
                            width: `${Math.min(100, Math.round((breakdownData.totalDeductions / breakdownData.totalGross) * 100))}%`,
                          }}
                        />
                      </>
                    )}
                  </div>
                  <div className="flex justify-between text-[11px] font-bold text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#5B3DF5]" /> Net Take-Home (₹{breakdownData.totalNet.toLocaleString('en-IN')})
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-rose-500" /> PF, PT &amp; LOP
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Filter & Search Control Bar */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-800 outline-none cursor-pointer"
                >
                  {[2024, 2025, 2026, 2027].map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-800 outline-none cursor-pointer"
                >
                  {MONTHS.map((m, i) => (
                    <option key={i + 1} value={i + 1}>{m}</option>
                  ))}
                </select>
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="ALL">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="ALL">All Status</option>
                  <option value="PAID">Paid</option>
                  <option value="PENDING">Pending</option>
                </select>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Employee Name or ID..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* 4. Payroll Table */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
              {loading ? (
                <div className="py-16 flex justify-center"><LoadingSpinner size="lg" /></div>
              ) : filteredSalaries.length === 0 ? (
                <div className="p-12 text-center max-w-md mx-auto">
                  <div className="w-16 h-16 rounded-2xl bg-[#EFEAFE] text-[#5B3DF5] flex items-center justify-center mx-auto mb-3">
                    <FileText className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900">No Salary Records Found</h3>
                  <p className="text-xs text-slate-500 font-medium mt-1 mb-5 leading-relaxed">
                    No payroll slips generated for <strong className="text-indigo-600">{MONTHS[selectedMonth - 1]} {selectedYear}</strong>. Run the Dry-Run Preview to inspect attendance, leaves &amp; LOP before generating slips.
                  </p>
                  <button
                    onClick={() => setShowDryRunModal(true)}
                    className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] hover:opacity-95 text-white font-extrabold text-xs shadow-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Zap className="w-4 h-4" /> Open Payroll Preview
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full student-grid-table text-left border-collapse">
                    <thead>
                      <tr className="bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white text-[11px] font-black uppercase tracking-wider">
                        <th className="py-4 px-5">Employee</th>
                        <th className="py-4 px-4">Role / Dept</th>
                        <th className="py-4 px-4">Basic Pay</th>
                        <th className="py-4 px-4">Allowances</th>
                        <th className="py-4 px-4">Deductions &amp; LOP</th>
                        <th className="py-4 px-4">Net Salary</th>
                        <th className="py-4 px-4">Status / Ref</th>
                        <th className="py-4 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                      {filteredSalaries.map((sal) => {
                        const isPaid = sal.status === 'PAID';
                        return (
                          <tr key={sal.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3.5 px-5">
                              <div className="flex items-center gap-3">
                                {sal.teacher.user.photoUrl ? (
                                  <img src={getPhotoUrl(sal.teacher.user.photoUrl)} alt="" className="w-9 h-9 rounded-2xl object-cover border border-slate-200" />
                                ) : (
                                  <div className="w-9 h-9 rounded-2xl bg-[#EFEAFE] text-[#5B3DF5] font-black text-xs flex items-center justify-center">
                                    {sal.teacher.user.name.charAt(0)}
                                  </div>
                                )}
                                <div>
                                  <p className="font-bold text-slate-900">{sal.teacher.user.name}</p>
                                  <p className="text-[11px] font-semibold text-slate-400">
                                    {sal.teacher.employeeId}
                                    {sal.profile?.accountLast4 ? ` • A/C ••${sal.profile.accountLast4}` : ''}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700 text-[11px] font-bold">
                                {sal.profile?.designation || sal.teacher.specialization || 'Teacher'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-bold text-slate-800">₹{sal.basicSalary.toLocaleString('en-IN')}</td>
                            <td className="py-3.5 px-4 font-bold text-emerald-600">+₹{sal.allowances.toLocaleString('en-IN')}</td>
                            <td className="py-3.5 px-4">
                              <span className="font-bold text-rose-600">-₹{sal.deductions.toLocaleString('en-IN')}</span>
                              {(sal.lopDays || 0) > 0 && (
                                <span className="block text-[10px] text-amber-600 font-bold">LOP: {sal.lopDays}d</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 font-black text-indigo-700 text-sm">₹{sal.netSalary.toLocaleString('en-IN')}</td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black ${
                                  isPaid ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {isPaid ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                {sal.status}
                              </span>
                              {sal.paymentMode && (
                                <span className="block text-[10px] text-slate-400 mt-0.5">
                                  {sal.paymentMode}{sal.transactionRef ? ` • ${sal.transactionRef}` : ''}
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {!isPaid && (
                                  <button
                                    onClick={() => setPaymentModal({ mode: 'SINGLE', record: sal })}
                                    className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-extrabold text-[11px] cursor-pointer"
                                    title="Mark as Paid"
                                  >
                                    Pay
                                  </button>
                                )}
                                <button
                                  onClick={() => setEditRecord(sal)}
                                  className="p-1.5 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 cursor-pointer"
                                  title="Edit Slip"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => setViewPayslipRecord(sal)}
                                  className="p-1.5 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 cursor-pointer"
                                  title="View Payslip"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDownloadPayslipPDF(sal)}
                                  className="p-1.5 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 cursor-pointer"
                                  title="Download PDF"
                                >
                                  <Download className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDelete(sal.id)}
                                  className="p-1.5 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* ── Modal: Add Manual Salary Record ── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-xs">
          <form onSubmit={handleSaveSalary} className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">Add Salary Slip</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-3">
                <label className="font-bold text-slate-600 block mb-1">Employee *</label>
                <select
                  value={form.teacherId}
                  onChange={(e) => handleSelectTeacherForManual(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-bold outline-none cursor-pointer"
                >
                  <option value="">-- Select Teacher / Staff --</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>{t.user.name} ({t.employeeId})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Month *</label>
                <select value={form.month} onChange={(e) => setForm((f) => ({ ...f, month: parseInt(e.target.value, 10) }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {MONTHS.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Year *</label>
                <input type="number" value={form.year} onChange={(e) => setForm((f) => ({ ...f, year: parseInt(e.target.value, 10) }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Basic Pay (₹) *</label>
                <input type="number" required min="0" value={form.basicSalary} onChange={(e) => setForm((f) => ({ ...f, basicSalary: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black" placeholder="e.g. 32000" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">HRA (₹)</label>
                <input type="number" min="0" value={form.hra} onChange={(e) => setForm((f) => ({ ...f, hra: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">DA + TA + Spec (₹)</label>
                <input type="number" min="0" value={form.specialAllowance} onChange={(e) => setForm((f) => ({ ...f, specialAllowance: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Bonus (₹)</label>
                <input type="number" min="0" value={form.bonus} onChange={(e) => setForm((f) => ({ ...f, bonus: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-emerald-200 text-emerald-700 font-bold" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">PF (₹)</label>
                <input type="number" min="0" value={form.pfDeduction} onChange={(e) => setForm((f) => ({ ...f, pfDeduction: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-rose-700" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">PT / TDS (₹)</label>
                <input type="number" min="0" value={form.ptDeduction} onChange={(e) => setForm((f) => ({ ...f, ptDeduction: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-rose-700" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Advance Ded. (₹)</label>
                <input type="number" min="0" value={form.advanceDeduction} onChange={(e) => setForm((f) => ({ ...f, advanceDeduction: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-rose-700" />
              </div>
              <div className="sm:col-span-3">
                <label className="font-bold text-slate-600 block mb-1">Remarks</label>
                <input type="text" value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} placeholder="e.g. Manual adjustment / Festival bonus" className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-semibold" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50">
                {saving ? 'Saving...' : 'Save Record'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dry-Run Monthly Payroll Modal */}
      {showDryRunModal && (
        <PayrollDryRunModal
          month={selectedMonth}
          year={selectedYear}
          onClose={() => setShowDryRunModal(false)}
          onProcessed={() => {
            setShowDryRunModal(false);
            fetchData();
          }}
          onGoToProfiles={() => setActiveTab('PROFILES')}
        />
      )}

      {/* Staff Profile Config Modal */}
      {editingProfile && (
        <StaffProfileModal
          profile={editingProfile}
          onClose={() => setEditingProfile(null)}
          onSaved={() => {
            setEditingProfile(null);
            fetchProfiles();
            fetchData();
          }}
        />
      )}

      {/* Edit Individual Salary Slip Modal */}
      {editRecord && (
        <EditSalarySlipModal
          record={editRecord}
          onClose={() => setEditRecord(null)}
          onSaved={() => {
            setEditRecord(null);
            fetchData();
          }}
        />
      )}

      {/* Payment Mode & UTR Modal */}
      {paymentModal && (
        <PaymentConfirmModal
          mode={paymentModal.mode}
          record={paymentModal.record}
          pendingCount={kpiData.pendingApprovals}
          pendingTotal={kpiData.pendingAmount || 0}
          month={selectedMonth}
          year={selectedYear}
          onClose={() => setPaymentModal(null)}
          onPaid={() => {
            setPaymentModal(null);
            fetchData();
          }}
        />
      )}

      {/* Digital Payslip Preview Modal */}
      {viewPayslipRecord && (
        <DigitalPayslipPreviewModal
          record={viewPayslipRecord}
          schoolInfo={schoolInfo}
          onClose={() => setViewPayslipRecord(null)}
          onDownload={() => handleDownloadPayslipPDF(viewPayslipRecord)}
        />
      )}
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
 * Digital Payslip Preview Modal (Real Component Breakdown)
 * ───────────────────────────────────────────────────────────── */
const DigitalPayslipPreviewModal: React.FC<{
  record: SalaryRecord;
  schoolInfo: { schoolName: string; address: string; phone: string; email: string };
  onClose: () => void;
  onDownload: () => void;
}> = ({ record, schoolInfo, onClose, onDownload }) => {
  const hraAmt = record.hra || 0;
  const daAmt = record.da || 0;
  const taAmt = record.ta || 0;
  const specAmt = record.specialAllowance || 0;
  const bonusAmt = record.bonus || 0;
  const otherAllow = Math.max(0, record.allowances - (hraAmt + daAmt + taAmt + specAmt + bonusAmt));

  const pfAmt = record.pfDeduction || 0;
  const ptAmt = record.ptDeduction || 0;
  const advAmt = record.advanceDeduction || 0;
  const lopAmt = record.lopAmount || Math.max(0, record.deductions - (pfAmt + ptAmt + advAmt));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-black tracking-tight">{schoolInfo.schoolName}</h3>
            <p className="text-xs text-indigo-100 font-semibold">
              Salary Payslip — {MONTHS[record.month - 1]} {record.year}
            </p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h4 className="font-black text-slate-900 text-base">{record.teacher.user.name}</h4>
              <p className="text-xs font-semibold text-slate-500">
                ID: {record.teacher.employeeId} • {record.profile?.designation || 'Teacher'} ({record.profile?.department || record.teacher.specialization || 'Teaching Staff'})
              </p>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-black ${record.status === 'PAID' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
              {record.status}
            </span>
          </div>

          {(record.presentDays || record.halfDays || record.lopDays || record.approvedLeaveDays) ? (
            <div className="grid grid-cols-4 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center text-[11px]">
              <div>
                <span className="text-slate-400 font-bold block">Present</span>
                <span className="font-black text-emerald-700">{record.presentDays || 0}d</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold block">Half Day</span>
                <span className="font-black text-amber-700">{record.halfDays || 0}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold block">Leaves</span>
                <span className="font-black text-sky-700">{record.approvedLeaveDays || 0}d</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold block">LOP</span>
                <span className="font-black text-rose-600">{record.lopDays || 0}d</span>
              </div>
            </div>
          ) : null}

          <div className="space-y-1.5 text-xs font-semibold text-slate-700">
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span>Basic Salary</span>
              <span className="font-bold text-slate-900">₹{record.basicSalary.toLocaleString('en-IN')}</span>
            </div>
            {hraAmt > 0 && <div className="flex justify-between py-1 text-emerald-700"><span>HRA</span><span>+₹{hraAmt.toLocaleString('en-IN')}</span></div>}
            {daAmt > 0 && <div className="flex justify-between py-1 text-emerald-700"><span>Dearness Allowance (DA)</span><span>+₹{daAmt.toLocaleString('en-IN')}</span></div>}
            {taAmt > 0 && <div className="flex justify-between py-1 text-emerald-700"><span>Travel Allowance (TA)</span><span>+₹{taAmt.toLocaleString('en-IN')}</span></div>}
            {specAmt > 0 && <div className="flex justify-between py-1 text-emerald-700"><span>Special Allowance</span><span>+₹{specAmt.toLocaleString('en-IN')}</span></div>}
            {otherAllow > 0 && <div className="flex justify-between py-1 text-emerald-700"><span>Other Allowances</span><span>+₹{otherAllow.toLocaleString('en-IN')}</span></div>}
            {bonusAmt > 0 && <div className="flex justify-between py-1 text-emerald-700"><span>Bonus / Incentive</span><span>+₹{bonusAmt.toLocaleString('en-IN')}</span></div>}

            {pfAmt > 0 && <div className="flex justify-between py-1 text-rose-600"><span>Provident Fund (PF)</span><span>-₹{pfAmt.toLocaleString('en-IN')}</span></div>}
            {ptAmt > 0 && <div className="flex justify-between py-1 text-rose-600"><span>Professional Tax / TDS</span><span>-₹{ptAmt.toLocaleString('en-IN')}</span></div>}
            {advAmt > 0 && <div className="flex justify-between py-1 text-rose-600"><span>Advance Recovery</span><span>-₹{advAmt.toLocaleString('en-IN')}</span></div>}
            {lopAmt > 0 && <div className="flex justify-between py-1 text-rose-600"><span>Loss of Pay ({record.lopDays || 0}d)</span><span>-₹{lopAmt.toLocaleString('en-IN')}</span></div>}

            <div className="flex justify-between py-2.5 px-3.5 rounded-2xl bg-[#EFEAFE] border border-[#DDD4FE] text-sm font-black text-slate-900 mt-2">
              <span>Net Salary Payable</span>
              <span className="text-[#5B3DF5] text-base">₹{record.netSalary.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 text-[11px] text-slate-600 space-y-1">
            <p><strong>Payment Mode:</strong> {record.paymentMode || 'Pending Disbursement'}</p>
            {record.transactionRef && <p><strong>Transaction Ref / UTR:</strong> {record.transactionRef}</p>}
            {record.profile?.accountLast4 && (
              <p><strong>Bank A/C:</strong> {record.profile.bankName || 'Bank'} (XXXX{record.profile.accountLast4})</p>
            )}
            <p><strong>Remarks:</strong> {record.remarks || 'Regular monthly payroll'}</p>
            {record.paidOn && <p><strong>Paid On:</strong> {new Date(record.paidOn).toLocaleString()}</p>}
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer">
            Close
          </button>
          <button onClick={onDownload} className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer">
            <Download className="w-4 h-4" /> Download PDF
          </button>
        </div>
      </div>
    </div>
  );
};

export default SalaryPage;
