import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Building2,
  CalendarCheck,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

type ReportType =
  | 'STAFF_DETAILS'
  | 'ATTENDANCE'
  | 'SALARY'
  | 'LEAVE'
  | 'DEPARTMENT_WISE'
  | 'JOINING_RESIGNATION';

const REPORT_DEFS: Array<{ key: ReportType; title: string; subtitle: string; icon: React.ElementType }> = [
  { key: 'STAFF_DETAILS', title: 'Staff Details Report', subtitle: 'Complete teaching & non-teaching roster', icon: Users },
  { key: 'ATTENDANCE', title: 'Attendance Report', subtitle: 'Monthly present, absent, leave & half-day', icon: CalendarCheck },
  { key: 'SALARY', title: 'Salary Report', subtitle: 'Payroll basic, allowances, deductions & net pay', icon: Wallet },
  { key: 'LEAVE', title: 'Leave Report', subtitle: 'All staff leave applications & approval status', icon: ClipboardCheck },
  { key: 'DEPARTMENT_WISE', title: 'Department-wise Report', subtitle: 'Headcount split by department & category', icon: Building2 },
  { key: 'JOINING_RESIGNATION', title: 'Joining / Resignation', subtitle: 'Joining dates & active/inactive status', icon: UserPlus },
];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const HRReportsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initType = (searchParams.get('type')?.toUpperCase() as ReportType) || 'STAFF_DETAILS';

  const [reportType, setReportType] = useState<ReportType>(
    REPORT_DEFS.some((r) => r.key === initType) ? initType : 'STAFF_DETAILS'
  );
  const [month, setMonth] = useState<number>(new Date().getMonth() + 1);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<any[]>([]);

  const loadReport = async (t: ReportType, m: number, y: number) => {
    try {
      setLoading(true);
      const res: any = await api.get(`/api/hr/reports?type=${t}&month=${m}&year=${y}`);
      setRows(Array.isArray(res?.data?.rows) ? res.data.rows : []);
    } catch {
      toast.error('Failed to generate HR report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(reportType, month, year);
  }, [reportType, month, year]);

  const selectReport = (t: ReportType) => {
    setReportType(t);
    setSearchParams({ type: t });
  };

  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  const formatHeader = (key: string) =>
    key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (s) => s.toUpperCase())
      .trim();

  const exportExcel = () => {
    if (rows.length === 0) {
      toast.error('No records to export');
      return;
    }
    const headers = columns.map(formatHeader);
    const body = rows.map((r) => columns.map((c) => r[c] ?? '-'));
    const ws = XLSX.utils.aoa_to_sheet([headers, ...body]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, reportType);
    XLSX.writeFile(wb, `HR_${reportType}_${MONTHS[month - 1]}_${year}.xlsx`);
    toast.success('Excel downloaded!');
  };

  const exportPDF = () => {
    if (rows.length === 0) {
      toast.error('No records to export');
      return;
    }
    const doc = new jsPDF('l', 'mm', 'a4');
    const def = REPORT_DEFS.find((d) => d.key === reportType);
    doc.setFontSize(14);
    doc.setTextColor(11, 99, 206);
    doc.text(`HR Report — ${def?.title || reportType}`, 14, 14);
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Period: ${MONTHS[month - 1]} ${year}  |  Total Records: ${rows.length}`, 14, 20);

    autoTable(doc, {
      head: [columns.map(formatHeader)],
      body: rows.map((r) => columns.map((c) => String(r[c] ?? '-'))),
      startY: 25,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [11, 99, 206], textColor: [255, 255, 255], fontStyle: 'bold' },
    });
    doc.save(`HR_${reportType}_${MONTHS[month - 1]}_${year}.pdf`);
    toast.success('PDF downloaded!');
  };

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <div className="print:hidden">
        <PageHeader
          title="HR Reports Center"
          icon={<BarChart3 className="w-5 h-5" />}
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
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-black cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print A4
              </button>
              <button
                type="button"
                onClick={exportPDF}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={exportExcel}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Excel
              </button>
            </div>
          }
        />
      </div>

      <div className="max-w-[1440px] mx-auto p-4 sm:p-6 space-y-5">
        {/* 6 Report Selector Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 print:hidden">
          {REPORT_DEFS.map((r) => {
            const Icon = r.icon;
            const active = reportType === r.key;
            return (
              <button
                key={r.key}
                type="button"
                onClick={() => selectReport(r.key)}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-center gap-3.5 ${
                  active
                    ? 'bg-[#EAF3FF] border-[#0B63CE] ring-2 ring-blue-200/70 shadow-xs'
                    : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    active ? 'bg-[#0B63CE] text-white' : 'bg-indigo-50 text-indigo-600'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-black text-slate-900 truncate">{r.title}</div>
                  <div className="text-[11px] font-medium text-slate-500 truncate mt-0.5">{r.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Period Filter + Report Preview Table */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-[#FAF9FF] border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="text-sm font-black text-slate-900">
              {REPORT_DEFS.find((d) => d.key === reportType)?.title} ({rows.length} rows)
            </div>
            <div className="flex items-center gap-2">
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none"
              >
                {MONTHS.map((m, idx) => (
                  <option key={m} value={idx + 1}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none"
              >
                {[year - 1, year, year + 1].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => loadReport(reportType, month, year)}
                className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="py-16 text-center">
                <RefreshCw className="w-6 h-6 text-[#0B63CE] animate-spin mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-500">Generating report...</p>
              </div>
            ) : rows.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <BarChart3 className="w-9 h-9 text-slate-300 mx-auto" />
                <p className="text-sm font-black text-slate-700">No records found for selected period</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
                    <th className="py-3 px-4 w-12">#</th>
                    {columns.map((c) => (
                      <th key={c} className="py-3 px-4 whitespace-nowrap">
                        {formatHeader(c)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-400">{idx + 1}</td>
                      {columns.map((c) => (
                        <td key={c} className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                          {String(row[c] ?? '-')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HRReportsPage;
