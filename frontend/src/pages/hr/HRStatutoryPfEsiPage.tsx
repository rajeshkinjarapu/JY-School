import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Download,
  FileSpreadsheet,
  Landmark,
  RefreshCw,
  Save,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface PfEsiRow {
  teacherId: string;
  employeeCode: string;
  name: string;
  basicSalary: number;
  grossSalary: number;
  pfEmployee: number;
  pfEmployer: number;
  totalPf: number;
  esiEligible: boolean;
  esiEmployee: number;
  esiEmployer: number;
  totalEsi: number;
  totalStatutory: number;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const HRStatutoryPfEsiPage: React.FC = () => {
  const navigate = useNavigate();
  const [month, setMonth] = useState<number>(new Date().getMonth() + 1);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const [savingCfg, setSavingCfg] = useState(false);

  const [rows, setRows] = useState<PfEsiRow[]>([]);
  const [cfg, setCfg] = useState({
    pfEnabled: true,
    pfEmployeePercent: 12,
    pfEmployerPercent: 12,
    esiEnabled: true,
    esiEmployeePercent: 0.75,
    esiEmployerPercent: 3.25,
    esiWageCeiling: 21000,
  });

  const loadData = async (m = month, y = year) => {
    try {
      setLoading(true);
      const res: any = await api.get(`/api/hr/pf-esi-report?month=${m}&year=${y}`);
      if (res?.data?.config) setCfg((prev) => ({ ...prev, ...res.data.config }));
      setRows(Array.isArray(res?.data?.rows) ? res.data.rows : []);
    } catch {
      toast.error('Failed to load PF / ESI report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(month, year);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => {
        acc.totalPf += r.totalPf;
        acc.totalEsi += r.totalEsi;
        acc.esiStaff += r.esiEligible ? 1 : 0;
        acc.grand += r.totalStatutory;
        return acc;
      },
      { totalPf: 0, totalEsi: 0, esiStaff: 0, grand: 0 }
    );
  }, [rows]);

  const handleSaveConfig = async () => {
    try {
      setSavingCfg(true);
      await api.put('/api/hr/statutory-config', cfg);
      toast.success('PF / ESI statutory rules saved!');
      await loadData(month, year);
    } catch {
      toast.error('Failed to save statutory settings');
    } finally {
      setSavingCfg(false);
    }
  };

  const exportPDF = () => {
    if (rows.length === 0) return;
    const doc = new jsPDF('l', 'mm', 'a4');
    doc.setFontSize(14);
    doc.setTextColor(11, 99, 206);
    doc.text(`PF & ESI Statutory Challan Summary — ${MONTHS[month - 1]} ${year}`, 14, 14);
    autoTable(doc, {
      head: [['Emp ID', 'Name', 'Basic', 'Gross', 'Emp PF', 'Empr PF', 'Total PF', 'Emp ESI', 'Empr ESI', 'Total Statutory']],
      body: rows.map((r) => [
        r.employeeCode,
        r.name,
        `₹${r.basicSalary}`,
        `₹${r.grossSalary}`,
        `₹${r.pfEmployee}`,
        `₹${r.pfEmployer}`,
        `₹${r.totalPf}`,
        `₹${r.esiEmployee}`,
        `₹${r.esiEmployer}`,
        `₹${r.totalStatutory}`,
      ]),
      startY: 20,
      theme: 'grid',
      styles: { fontSize: 8 },
      headStyles: { fillColor: [11, 99, 206], textColor: [255, 255, 255] },
    });
    doc.save(`PF_ESI_Challan_${MONTHS[month - 1]}_${year}.pdf`);
    toast.success('PF/ESI PDF downloaded!');
  };

  const exportExcel = () => {
    if (rows.length === 0) return;
    const headers = ['Emp ID', 'Staff Name', 'Basic', 'Gross', 'Emp PF', 'Empr PF', 'Total PF', 'ESI Eligible', 'Emp ESI', 'Empr ESI', 'Total Statutory'];
    const body = rows.map((r) => [
      r.employeeCode,
      r.name,
      r.basicSalary,
      r.grossSalary,
      r.pfEmployee,
      r.pfEmployer,
      r.totalPf,
      r.esiEligible ? 'Yes' : 'No',
      r.esiEmployee,
      r.esiEmployer,
      r.totalStatutory,
    ]);
    const ws = XLSX.utils.aoa_to_sheet([headers, ...body]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'PF_ESI');
    XLSX.writeFile(wb, `PF_ESI_Challan_${MONTHS[month - 1]}_${year}.xlsx`);
    toast.success('Excel exported!');
  };

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="PF / ESI Statutory & Challan"
        icon={<Landmark className="w-5 h-5" />}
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
              onClick={exportPDF}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-black cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Challan PDF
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

      <div className="max-w-[1440px] mx-auto p-4 sm:p-6 space-y-5">
        {/* 4 Pastel KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="px-5 py-4 rounded-2xl bg-[#EAF3FF] border border-[#CFE2FF] flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-blue-200 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6 text-[#0B63CE]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#1E3A8A]">Total Covered Staff</div>
              <div className="text-2xl font-black text-[#0F172A]">{rows.length}</div>
            </div>
          </div>

          <div className="px-5 py-4 rounded-2xl bg-[#EEF2FF] border border-indigo-200 flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-indigo-200 flex items-center justify-center shrink-0">
              <Landmark className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <div className="text-xs font-bold text-indigo-900">Total PF (Emp + Empr)</div>
              <div className="text-2xl font-black text-[#0F172A]">₹{totals.totalPf.toLocaleString('en-IN')}</div>
            </div>
          </div>

          <div className="px-5 py-4 rounded-2xl bg-[#FEF6DC] border border-[#FDE68A] flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-amber-200 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-[#D97706]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#78350F]">ESI Eligible ({totals.esiStaff})</div>
              <div className="text-2xl font-black text-[#0F172A]">₹{totals.totalEsi.toLocaleString('en-IN')}</div>
            </div>
          </div>

          <div className="px-5 py-4 rounded-2xl bg-[#E7F9EE] border border-[#BBF7D0] flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-emerald-200 flex items-center justify-center shrink-0">
              <Wallet className="w-6 h-6 text-[#059669]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#064E3B]">Total Statutory Payable</div>
              <div className="text-2xl font-black text-[#0F172A]">₹{totals.grand.toLocaleString('en-IN')}</div>
            </div>
          </div>
        </div>

        {/* Statutory Config Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.pfEnabled}
                onChange={(e) => setCfg((p) => ({ ...p, pfEnabled: e.target.checked }))}
              />
              Enable PF
            </label>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">PF Emp %</label>
              <input
                type="number"
                step="0.1"
                value={cfg.pfEmployeePercent}
                onChange={(e) => setCfg((p) => ({ ...p, pfEmployeePercent: Number(e.target.value) }))}
                className="w-20 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">PF Empr %</label>
              <input
                type="number"
                step="0.1"
                value={cfg.pfEmployerPercent}
                onChange={(e) => setCfg((p) => ({ ...p, pfEmployerPercent: Number(e.target.value) }))}
                className="w-20 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.esiEnabled}
                onChange={(e) => setCfg((p) => ({ ...p, esiEnabled: e.target.checked }))}
              />
              Enable ESI
            </label>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">ESI Emp %</label>
              <input
                type="number"
                step="0.05"
                value={cfg.esiEmployeePercent}
                onChange={(e) => setCfg((p) => ({ ...p, esiEmployeePercent: Number(e.target.value) }))}
                className="w-20 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">ESI Empr %</label>
              <input
                type="number"
                step="0.05"
                value={cfg.esiEmployerPercent}
                onChange={(e) => setCfg((p) => ({ ...p, esiEmployerPercent: Number(e.target.value) }))}
                className="w-20 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">ESI Ceiling (₹)</label>
              <input
                type="number"
                value={cfg.esiWageCeiling}
                onChange={(e) => setCfg((p) => ({ ...p, esiWageCeiling: Number(e.target.value) }))}
                className="w-24 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
            <button
              type="button"
              onClick={handleSaveConfig}
              disabled={savingCfg}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B63CE] hover:bg-[#0952AD] text-white text-xs font-black cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingCfg ? 'Saving...' : 'Save Rules'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
            >
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
            >
              {[year - 1, year, year + 1].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* PF & ESI Challan Table */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B] flex items-center justify-between">
            <span>PF &amp; ESI Breakdown — {MONTHS[month - 1]} {year}</span>
            <button
              type="button"
              onClick={() => loadData(month, year)}
              className="inline-flex items-center gap-1 text-[#0B63CE] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black text-slate-600 uppercase">
                  <th className="py-3 px-4">Staff</th>
                  <th className="py-3 px-4 text-right">Basic</th>
                  <th className="py-3 px-4 text-right">Gross</th>
                  <th className="py-3 px-4 text-right">PF (Emp)</th>
                  <th className="py-3 px-4 text-right">PF (Empr)</th>
                  <th className="py-3 px-4 text-right">ESI (Emp)</th>
                  <th className="py-3 px-4 text-right">ESI (Empr)</th>
                  <th className="py-3 px-4 text-right">Total Challan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {rows.map((r) => (
                  <tr key={r.teacherId} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-extrabold text-slate-900">{r.name}</div>
                      <div className="text-[11px] font-mono text-[#0B63CE]">{r.employeeCode}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-bold">₹{r.basicSalary.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4 text-right font-bold">₹{r.grossSalary.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4 text-right text-indigo-700 font-bold">₹{r.pfEmployee}</td>
                    <td className="py-3 px-4 text-right text-indigo-700 font-bold">₹{r.pfEmployer}</td>
                    <td className="py-3 px-4 text-right text-amber-700 font-bold">
                      {r.esiEligible ? `₹${r.esiEmployee}` : 'Exempt'}
                    </td>
                    <td className="py-3 px-4 text-right text-amber-700 font-bold">
                      {r.esiEligible ? `₹${r.esiEmployer}` : 'Exempt'}
                    </td>
                    <td className="py-3 px-4 text-right font-black text-emerald-700">
                      ₹{r.totalStatutory.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HRStatutoryPfEsiPage;
