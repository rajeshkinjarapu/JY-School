import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BedDouble,
  CalendarCheck2,
  UtensilsCrossed,
  QrCode,
  DoorOpen,
  MessageSquareWarning,
  Download,
  Printer,
  RefreshCw,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { HostelNav } from './HostelNav';
import api from '../../api/axios';
import { SCHOOL_NAME } from '../../config/branding';

type ReportKey = 'allocations' | 'attendance' | 'mess-entries' | 'mess-plans' | 'gate-pass' | 'complaints';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

const REPORT_TABS: Array<{
  key: ReportKey;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  activeCls: string;
}> = [
  { key: 'allocations', label: 'Allocations & Rooms', Icon: BedDouble, activeCls: 'bg-violet-600 text-white shadow-sm' },
  { key: 'attendance', label: 'Roll Call (Attendance)', Icon: CalendarCheck2, activeCls: 'bg-emerald-600 text-white shadow-sm' },
  { key: 'mess-entries', label: 'Mess Meal Entries', Icon: UtensilsCrossed, activeCls: 'bg-amber-500 text-white shadow-sm' },
  { key: 'mess-plans', label: 'Mess Plans & QR', Icon: QrCode, activeCls: 'bg-indigo-600 text-white shadow-sm' },
  { key: 'gate-pass', label: 'Gate Pass Movement', Icon: DoorOpen, activeCls: 'bg-sky-600 text-white shadow-sm' },
  { key: 'complaints', label: 'Complaints Log', Icon: MessageSquareWarning, activeCls: 'bg-rose-600 text-white shadow-sm' },
];

const csvCell = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;

export const HostelReportsPage: React.FC = () => {
  const [report, setReport] = useState<ReportKey>('allocations');
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [hostelId, setHostelId] = useState('');
  const [search, setSearch] = useState('');

  const [hostels, setHostels] = useState<any[]>([]);
  const [allocations, setAllocations] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [messEntries, setMessEntries] = useState<any[]>([]);
  const [messPlans, setMessPlans] = useState<any[]>([]);
  const [gatePasses, setGatePasses] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [hRes, alRes, atRes, meRes, mpRes, gpRes, cRes] = await Promise.all([
        api.get('/api/hostel/hostels').catch(() => null),
        api.get('/api/hostel/allocations').catch(() => null),
        api.get(`/api/hostel/attendance/${date}`, { params: hostelId ? { hostelId } : undefined }).catch(() => null),
        api.get('/api/hostel/mess/entries', { params: { date } }).catch(() => null),
        api.get('/api/hostel/mess/plans').catch(() => null),
        api.get('/api/hostel/gate-passes').catch(() => null),
        api.get('/api/hostel/complaints').catch(() => null),
      ]);
      const safeArr = (r: any) => {
        const v = unwrap(r);
        return Array.isArray(v) ? v : [];
      };
      setHostels(safeArr(hRes));
      setAllocations(safeArr(alRes));
      setAttendance(safeArr(atRes));
      setMessEntries(safeArr(meRes));
      setMessPlans(safeArr(mpRes));
      setGatePasses(safeArr(gpRes));
      setComplaints(safeArr(cRes));
    } catch {
      toast.error('Failed to load hostel reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, hostelId]);

  const hostelMap = useMemo(() => {
    const m = new Map<string, string>();
    hostels.forEach((h) => m.set(h.id, h.name));
    return m;
  }, [hostels]);

  const q = search.trim().toLowerCase();

  const filteredAllocations = useMemo(
    () =>
      allocations.filter((a) => {
        if (hostelId && a.hostelId !== hostelId) return false;
        if (!q) return true;
        return `${a.student?.user?.name || ''} ${a.student?.rollNo || ''} ${a.room?.roomNumber || ''} ${a.hostel?.name || ''}`
          .toLowerCase()
          .includes(q);
      }),
    [allocations, hostelId, q],
  );

  const filteredAttendance = useMemo(
    () =>
      attendance.filter((a) => {
        if (hostelId && a.hostelId !== hostelId) return false;
        if (!q) return true;
        return `${a.student?.user?.name || ''} ${a.student?.rollNo || ''}`.toLowerCase().includes(q);
      }),
    [attendance, hostelId, q],
  );

  const filteredMessEntries = useMemo(
    () =>
      messEntries.filter((e) => {
        if (!q) return true;
        return `${e.studentName || ''} ${e.rollNo || ''} ${e.mealType || ''} ${e.className || ''}`
          .toLowerCase()
          .includes(q);
      }),
    [messEntries, q],
  );

  const filteredMessPlans = useMemo(
    () =>
      messPlans.filter((p) => {
        if (hostelId && p.hostelName !== hostelMap.get(hostelId)) return false;
        if (!q) return true;
        return `${p.name || ''} ${p.rollNo || ''} ${p.qrToken || ''} ${p.className || ''}`.toLowerCase().includes(q);
      }),
    [messPlans, hostelId, hostelMap, q],
  );

  const filteredGatePasses = useMemo(
    () =>
      gatePasses.filter((g) => {
        if (hostelId && g.hostelId !== hostelId) return false;
        if (!q) return true;
        return `${g.student?.user?.name || ''} ${g.student?.rollNo || ''} ${g.destination || ''} ${g.passType || ''}`
          .toLowerCase()
          .includes(q);
      }),
    [gatePasses, hostelId, q],
  );

  const filteredComplaints = useMemo(
    () =>
      complaints.filter((c) => {
        if (hostelId && c.hostelId !== hostelId) return false;
        if (!q) return true;
        return `${c.studentName || ''} ${c.rollNo || ''} ${c.subject || ''} ${c.category || ''}`
          .toLowerCase()
          .includes(q);
      }),
    [complaints, hostelId, q],
  );

  // Dynamic KPIs & CSV export per report
  const { title, kpis, headers, csvRows } = useMemo(() => {
    switch (report) {
      case 'allocations': {
        const active = filteredAllocations.filter((a) => a.status === 'ACTIVE');
        const rent = active.reduce((s, a) => s + (Number(a.monthlyRent) || 0), 0);
        return {
          title: 'Hostel Allocations & Occupancy Report',
          kpis: [
            { label: 'Total Records', value: filteredAllocations.length },
            { label: 'Active Stays', value: active.length },
            { label: 'Checked Out', value: filteredAllocations.filter((a) => a.status === 'CHECKED_OUT').length },
            { label: 'Monthly Rent', value: `₹${rent.toLocaleString('en-IN')}` },
          ],
          headers: ['Student', 'Roll No', 'Class', 'Hostel', 'Room', 'Bed', 'Monthly Rent', 'Check-in Date', 'Status'],
          csvRows: filteredAllocations.map((a) => [
            a.student?.user?.name || '',
            a.student?.rollNo || '',
            a.student?.class ? `${a.student.class.name}-${a.student.class.section}` : '',
            a.hostel?.name || '',
            a.room?.roomNumber || '',
            a.bed?.bedNumber || '',
            a.monthlyRent ?? 0,
            a.checkInDate ? new Date(a.checkInDate).toLocaleDateString('en-IN') : '',
            a.status || '',
          ]),
        };
      }
      case 'attendance': {
        const amP = filteredAttendance.filter((a) => a.morningStatus === 'PRESENT').length;
        const amA = filteredAttendance.filter((a) => a.morningStatus === 'ABSENT').length;
        const pmP = filteredAttendance.filter((a) => a.eveningStatus === 'PRESENT').length;
        return {
          title: `Hostel Roll Call Report (${date})`,
          kpis: [
            { label: 'Marked Records', value: filteredAttendance.length },
            { label: 'AM Present', value: amP },
            { label: 'AM Absent', value: amA },
            { label: 'PM Present', value: pmP },
          ],
          headers: ['Date', 'Student', 'Roll No', 'Class', 'Morning (AM)', 'Evening (PM)', 'Remarks'],
          csvRows: filteredAttendance.map((a) => [
            date,
            a.student?.user?.name || '',
            a.student?.rollNo || '',
            a.student?.class ? `${a.student.class.name}-${a.student.class.section}` : '',
            a.morningStatus || '',
            a.eveningStatus || '',
            a.remarks || '',
          ]),
        };
      }
      case 'mess-entries': {
        return {
          title: `Mess Meal Entries (QR Scan) Report (${date})`,
          kpis: [
            { label: 'Total Meals', value: filteredMessEntries.length },
            { label: 'Breakfast', value: filteredMessEntries.filter((e) => e.mealType === 'BREAKFAST').length },
            { label: 'Lunch', value: filteredMessEntries.filter((e) => e.mealType === 'LUNCH').length },
            { label: 'Dinner', value: filteredMessEntries.filter((e) => e.mealType === 'DINNER').length },
          ],
          headers: ['Date', 'Meal', 'Student', 'Roll No', 'Class', 'Plan', 'Source', 'Time'],
          csvRows: filteredMessEntries.map((e) => [
            e.date || date,
            e.mealType || '',
            e.studentName || '',
            e.rollNo || '',
            e.className || '',
            e.planType || '',
            e.source || 'QR',
            e.scannedAt ? new Date(e.scannedAt).toLocaleTimeString('en-IN') : '',
          ]),
        };
      }
      case 'mess-plans': {
        const activePlans = filteredMessPlans.filter((p) => p.planType !== 'NONE' && p.isActive);
        return {
          title: 'Mess Plans & QR Roster Report',
          kpis: [
            { label: 'Total Students', value: filteredMessPlans.length },
            { label: 'Active Cards', value: activePlans.length },
            { label: 'Full Board', value: filteredMessPlans.filter((p) => p.planType === 'FULL_BOARD').length },
            { label: 'Lunch Only', value: filteredMessPlans.filter((p) => p.planType === 'LUNCH_ONLY').length },
          ],
          headers: ['Student', 'Roll No', 'Class', 'Hostel', 'Room', 'Mess Plan', 'QR Token', 'Card Status'],
          csvRows: filteredMessPlans.map((p) => [
            p.name || '',
            p.rollNo || '',
            p.className || '',
            p.hostelName || 'Day Scholar',
            p.roomNumber || '',
            p.planType || 'NONE',
            p.qrToken || '',
            p.planType === 'NONE' ? 'NO PLAN' : p.isActive ? 'ACTIVE' : 'BLOCKED',
          ]),
        };
      }
      case 'gate-pass': {
        return {
          title: 'Hostel Gate Pass Movement Report',
          kpis: [
            { label: 'Total Passes', value: filteredGatePasses.length },
            { label: 'Pending', value: filteredGatePasses.filter((g) => g.status === 'PENDING').length },
            { label: 'Out Now', value: filteredGatePasses.filter((g) => g.status === 'ACTIVE').length },
            { label: 'Returned', value: filteredGatePasses.filter((g) => g.status === 'COMPLETED').length },
          ],
          headers: ['Student', 'Roll No', 'Hostel', 'Type', 'Destination', 'From', 'To', 'Parent', 'Warden', 'Status', 'Actual Out', 'Actual In'],
          csvRows: filteredGatePasses.map((g) => [
            g.student?.user?.name || '',
            g.student?.rollNo || '',
            g.hostel?.name || '',
            g.passType || '',
            g.destination || '',
            g.fromDate ? new Date(g.fromDate).toLocaleDateString('en-IN') : '',
            g.toDate ? new Date(g.toDate).toLocaleDateString('en-IN') : '',
            g.parentApproval || '',
            g.wardenApproval || '',
            g.status || '',
            g.actualOutTime ? new Date(g.actualOutTime).toLocaleString('en-IN') : '',
            g.actualInTime ? new Date(g.actualInTime).toLocaleString('en-IN') : '',
          ]),
        };
      }
      case 'complaints': {
        return {
          title: 'Hostel Complaints & Resolution Report',
          kpis: [
            { label: 'Total Tickets', value: filteredComplaints.length },
            { label: 'Open', value: filteredComplaints.filter((c) => c.status === 'OPEN').length },
            { label: 'In Progress', value: filteredComplaints.filter((c) => c.status === 'IN_PROGRESS').length },
            { label: 'Resolved', value: filteredComplaints.filter((c) => c.status === 'RESOLVED').length },
          ],
          headers: ['Date', 'Student', 'Roll No', 'Hostel', 'Room', 'Category', 'Priority', 'Subject', 'Status', 'Resolution / Reason'],
          csvRows: filteredComplaints.map((c) => [
            c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '',
            c.studentName || '',
            c.rollNo || '',
            c.hostelName || '',
            c.roomNumber || '',
            c.category || '',
            c.priority || '',
            c.subject || '',
            c.status || '',
            c.resolution || c.rejectionReason || '',
          ]),
        };
      }
    }
  }, [
    report,
    date,
    filteredAllocations,
    filteredAttendance,
    filteredMessEntries,
    filteredMessPlans,
    filteredGatePasses,
    filteredComplaints,
  ]);

  const handlePrintReport = () => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) {
      iframe.remove();
      toast.error('Unable to open print preview');
      return;
    }
    const esc = (v: any) =>
      String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const thead = `<tr><th>#</th>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>`;
    const tbody = csvRows
      .slice(0, 500)
      .map(
        (r, i) =>
          `<tr><td>${i + 1}</td>${r.map((c) => `<td>${esc(c === '' || c === null || c === undefined ? '—' : c)}</td>`).join('')}</tr>`,
      )
      .join('');
    doc.open();
    doc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(title)}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #0f172a; background: #fff; }
    .hdr { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 12px; }
    .hdr h1 { margin: 0; font-size: 16px; text-transform: uppercase; }
    .hdr p { margin: 3px 0 0; font-size: 11px; color: #334155; font-weight: 600; }
    .kpis { display: flex; gap: 10px; margin-bottom: 12px; }
    .kpi { flex: 1; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 10px; background: #f8fafc; }
    .kpi .val { font-size: 15px; font-weight: 900; }
    .kpi .lbl { font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; }
    th { background: #f1f5f9; font-weight: 800; text-transform: uppercase; font-size: 9px; }
  </style>
</head>
<body>
  <div class="hdr">
    <h1>${esc(SCHOOL_NAME)}</h1>
    <p>${esc(title)} &bull; Generated: ${esc(new Date().toLocaleString('en-IN'))}${hostelId ? ` &bull; Block: ${esc(hostelMap.get(hostelId) || '')}` : ' &bull; All Blocks'}</p>
  </div>
  <div class="kpis">${kpis.map((k) => `<div class="kpi"><div class="val">${esc(k.value)}</div><div class="lbl">${esc(k.label)}</div></div>`).join('')}</div>
  <table><thead>${thead}</thead><tbody>${tbody || `<tr><td colspan="${headers.length + 1}" style="text-align:center;padding:18px;">No records found</td></tr>`}</tbody></table>
</body>
</html>`);
    doc.close();
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => iframe.remove(), 1000);
      }
    }, 250);
  };

  const handleExportCsv = () => {
    if (csvRows.length === 0) {
      toast.error('No records to export');
      return;
    }
    const csv = [headers.map(csvCell).join(','), ...csvRows.map((r) => r.map(csvCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hostel-${report}-${date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${csvRows.length} rows to CSV`);
  };

  const inputCls =
    'px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:bg-white';

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EEF2FA] via-[#F5F7FC] to-[#F8FAFC] text-slate-800 pb-14 print:bg-white print:pb-0">
      <div className="print:hidden">
        <PageHeader
          title="Hostel & Mess Reports"
          icon={<BarChart3 className="w-5 h-5" />}
          action={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
              <button
                type="button"
                onClick={handlePrintReport}
                className="px-3.5 py-2 rounded-xl bg-white text-[#0E2666] hover:bg-indigo-50 text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print A4
              </button>
              <button
                type="button"
                onClick={loadAll}
                disabled={loading}
                className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          }
        />
        <HostelNav />
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 pt-5 space-y-5 print:px-0 print:pt-0">
        {/* Print-only header */}
        <div className="hidden print:block text-center border-b-2 border-slate-900 pb-3 mb-4">
          <h1 className="text-xl font-black uppercase text-slate-900">{SCHOOL_NAME}</h1>
          <p className="text-sm font-bold text-slate-700 mt-0.5">{title}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Generated on {new Date().toLocaleString('en-IN')}
            {hostelId ? ` · Block: ${hostelMap.get(hostelId) || ''}` : ' · All Hostel Blocks'}
          </p>
        </div>

        {/* Report Selector Pills */}
        <div className="print:hidden bg-white border border-slate-200/80 rounded-2xl p-2 shadow-xs flex items-center gap-1.5 overflow-x-auto">
          {REPORT_TABS.map(({ key, label, Icon, activeCls }) => {
            const active = report === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setReport(key)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${
                  active ? activeCls : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* KPI Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-[#0E2666] via-[#1E3A8A] to-indigo-700 text-white p-5 shadow-[0_14px_35px_-18px_rgba(14,38,102,0.5)] print:bg-none print:text-slate-900 print:shadow-none print:border print:border-slate-300 print:rounded-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-indigo-200 print:text-slate-500">
                Hostel &amp; Mess Analytics
              </p>
              <h2 className="text-lg sm:text-xl font-black mt-0.5">{title}</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {kpis.map((k) => (
                <div
                  key={k.label}
                  className="rounded-2xl bg-white/10 border border-white/15 px-4 py-2.5 min-w-[100px] print:bg-slate-50 print:border-slate-200"
                >
                  <div className="text-xl font-black leading-none">{k.value}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-100/85 mt-1 print:text-slate-500">
                    {k.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="print:hidden bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs flex flex-wrap items-center gap-3">
          <select value={hostelId} onChange={(e) => setHostelId(e.target.value)} className={inputCls}>
            <option value="">All Hostel Blocks</option>
            {hostels.map((h) => (
              <option key={h.id} value={h.id}>{h.name}</option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputCls}
            title="Report date (used for Roll Call & Mess Meal Entries)"
          />
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, roll no, room or subject..."
              className={`${inputCls} w-full pl-9`}
            />
          </div>
          <span className="text-xs font-bold text-slate-400">
            Rows: <span className="text-slate-900 font-black">{csvRows.length}</span>
          </span>
        </div>

        {/* Data Table */}
        <div className="bg-white border border-slate-200/80 rounded-3xl shadow-xs overflow-hidden print:rounded-xl print:border-slate-300">
          {loading ? (
            <div className="py-16"><LoadingSpinner size="lg" /></div>
          ) : csvRows.length === 0 ? (
            <div className="py-16 text-center">
              <BarChart3 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-black text-slate-600">No records found for this report</p>
              <p className="text-xs font-semibold text-slate-400 mt-1">
                Try changing the date, hostel block, or search filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-black uppercase tracking-wider text-slate-500">
                    <th className="px-3 py-3">#</th>
                    {headers.map((h) => (
                      <th key={h} className="px-3 py-3 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {csvRows.slice(0, 500).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-bold text-slate-400">{idx + 1}</td>
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-3 py-2.5 font-semibold text-slate-700 whitespace-nowrap max-w-[260px] truncate">
                          {cell === '' || cell === null || cell === undefined ? '—' : String(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HostelReportsPage;
