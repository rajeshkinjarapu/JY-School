import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Fingerprint,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface BiometricLogItem {
  id: string;
  staffType: string;
  staffId: string;
  employeeCode: string;
  staffName: string;
  logDate: string;
  checkInTime: string;
  checkOutTime: string;
  source: string;
  isLate: boolean;
  lateMinutes: number;
  isEarlyExit: boolean;
  earlyMinutes: number;
  remarks: string;
}

interface StaffOption {
  id: string;
  staffType: 'TEACHER' | 'STAFF';
  employeeCode: string;
  fullName: string;
}

export const HRBiometricPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<BiometricLogItem[]>([]);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);

  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [filterMode, setFilterMode] = useState<'ALL' | 'LATE' | 'EARLY_EXIT' | 'ON_TIME'>('ALL');

  // Shift Config
  const [shiftStartTime, setShiftStartTime] = useState('09:00');
  const [graceMinutes, setGraceMinutes] = useState('15');
  const [shiftEndTime, setShiftEndTime] = useState('16:00');
  const [savingShift, setSavingShift] = useState(false);

  // Manual / Biometric Entry
  const [staffKey, setStaffKey] = useState('');
  const [checkInTime, setCheckInTime] = useState('09:05');
  const [checkOutTime, setCheckOutTime] = useState('16:05');
  const [source, setSource] = useState<'BIOMETRIC' | 'MANUAL'>('BIOMETRIC');
  const [remarks, setRemarks] = useState('');
  const [savingPunch, setSavingPunch] = useState(false);

  // CSV Paste Modal
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);

  const loadData = async (dateVal = selectedDate) => {
    try {
      setLoading(true);
      const [logsRes, staffRes, cfgRes]: any = await Promise.all([
        api.get(`/api/hr/biometric-logs?date=${encodeURIComponent(dateVal)}`),
        api.get('/api/hr/staff'),
        api.get('/api/hr/statutory-config'),
      ]);
      setLogs(Array.isArray(logsRes?.data) ? logsRes.data : []);
      setStaffList(Array.isArray(staffRes?.data) ? staffRes.data : []);
      if (cfgRes?.data) {
        setShiftStartTime(cfgRes.data.shiftStartTime || '09:00');
        setGraceMinutes(String(cfgRes.data.graceMinutes ?? 15));
        setShiftEndTime(cfgRes.data.shiftEndTime || '16:00');
      }
    } catch {
      toast.error('Failed to load biometric & punch logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const stats = useMemo(() => {
    const total = logs.length;
    const late = logs.filter((l) => l.isLate).length;
    const early = logs.filter((l) => l.isEarlyExit).length;
    const onTime = logs.filter((l) => !l.isLate && !l.isEarlyExit).length;
    return { total, late, early, onTime };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    if (filterMode === 'LATE') return logs.filter((l) => l.isLate);
    if (filterMode === 'EARLY_EXIT') return logs.filter((l) => l.isEarlyExit);
    if (filterMode === 'ON_TIME') return logs.filter((l) => !l.isLate && !l.isEarlyExit);
    return logs;
  }, [logs, filterMode]);

  const handleSaveShiftRules = async () => {
    try {
      setSavingShift(true);
      await api.put('/api/hr/statutory-config', {
        shiftStartTime,
        graceMinutes: Number(graceMinutes) || 15,
        shiftEndTime,
      });
      toast.success('Shift & grace time rules saved!');
    } catch {
      toast.error('Failed to update shift timings');
    } finally {
      setSavingShift(false);
    }
  };

  const handleAddPunch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffKey) {
      toast.error('Select a staff member');
      return;
    }
    const [staffType, staffId] = staffKey.split('__');
    const st = staffList.find((s) => s.id === staffId && s.staffType === staffType);
    if (!st) return;

    try {
      setSavingPunch(true);
      await api.post('/api/hr/biometric-logs', {
        staffType: st.staffType,
        staffId: st.id,
        employeeCode: st.employeeCode,
        staffName: st.fullName,
        logDate: selectedDate,
        checkInTime,
        checkOutTime,
        source,
        remarks,
      });
      toast.success('Biometric punch recorded!');
      setRemarks('');
      await loadData(selectedDate);
    } catch {
      toast.error('Failed to save punch log');
    } finally {
      setSavingPunch(false);
    }
  };

  const handleImportCsv = async () => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      toast.error('Paste CSV lines: EmployeeCode,CheckIn(HH:MM),CheckOut(HH:MM)');
      return;
    }

    const byCode = new Map<string, StaffOption>();
    staffList.forEach((s) => byCode.set(s.employeeCode.toUpperCase(), s));

    const entries: any[] = [];
    for (const line of lines) {
      const [rawCode, rawIn, rawOut] = line.split(/[,\t]/).map((x) => (x || '').trim());
      const st = byCode.get((rawCode || '').toUpperCase());
      if (!st) continue;
      entries.push({
        staffType: st.staffType,
        staffId: st.id,
        employeeCode: st.employeeCode,
        staffName: st.fullName,
        logDate: selectedDate,
        checkInTime: rawIn || '',
        checkOutTime: rawOut || '',
        source: 'CSV_IMPORT',
      });
    }

    if (entries.length === 0) {
      toast.error('No matching employee codes found in pasted CSV');
      return;
    }

    try {
      setImportingCsv(true);
      const res: any = await api.post('/api/hr/biometric-logs', { entries });
      toast.success(res?.message || `${entries.length} logs imported!`);
      setShowCsvModal(false);
      setCsvText('');
      await loadData(selectedDate);
    } catch {
      toast.error('Failed to import biometric CSV');
    } finally {
      setImportingCsv(false);
    }
  };

  const handleDeleteLog = async (id: string) => {
    try {
      await api.delete(`/api/hr/biometric-logs/${id}`);
      setLogs((p) => p.filter((l) => l.id !== id));
      toast.success('Log deleted');
    } catch {
      toast.error('Failed to delete log');
    }
  };

  const exportExcel = () => {
    if (filteredLogs.length === 0) {
      toast.error('No logs to export');
      return;
    }
    const headers = ['Emp ID', 'Staff Name', 'Date', 'Check-In', 'Check-Out', 'Late (Mins)', 'Early Exit (Mins)', 'Source'];
    const body = filteredLogs.map((l) => [
      l.employeeCode,
      l.staffName,
      l.logDate,
      l.checkInTime || '-',
      l.checkOutTime || '-',
      l.isLate ? l.lateMinutes : 0,
      l.isEarlyExit ? l.earlyMinutes : 0,
      l.source,
    ]);
    const ws = XLSX.utils.aoa_to_sheet([headers, ...body]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Biometric Logs');
    XLSX.writeFile(wb, `Biometric_Late_Report_${selectedDate}.xlsx`);
    toast.success('Excel exported!');
  };

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Biometric Attendance & Late Entry"
        icon={<Fingerprint className="w-5 h-5" />}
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
              onClick={() => setShowCsvModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-black cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Biometric CSV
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
          <button
            type="button"
            onClick={() => setFilterMode('ALL')}
            className={`text-left px-5 py-4 rounded-2xl bg-[#EAF3FF] border shadow-2xs transition cursor-pointer flex items-center gap-4 ${
              filterMode === 'ALL' ? 'border-[#0B63CE] ring-2 ring-blue-200/70' : 'border-[#CFE2FF]'
            }`}
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-blue-200 flex items-center justify-center shrink-0">
              <Fingerprint className="w-6 h-6 text-[#0B63CE]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#1E3A8A]">Total Punches</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.total}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('ON_TIME')}
            className={`text-left px-5 py-4 rounded-2xl bg-[#E7F9EE] border shadow-2xs transition cursor-pointer flex items-center gap-4 ${
              filterMode === 'ON_TIME' ? 'border-emerald-500 ring-2 ring-emerald-200/70' : 'border-[#BBF7D0]'
            }`}
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-emerald-200 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6 text-[#059669]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#064E3B]">On-Time</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.onTime}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('LATE')}
            className={`text-left px-5 py-4 rounded-2xl bg-[#FEECEF] border shadow-2xs transition cursor-pointer flex items-center gap-4 ${
              filterMode === 'LATE' ? 'border-rose-500 ring-2 ring-rose-200/70' : 'border-[#FECDD3]'
            }`}
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-rose-200 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6 text-[#E11D48]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#881337]">Late Entries</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.late}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('EARLY_EXIT')}
            className={`text-left px-5 py-4 rounded-2xl bg-[#FEF6DC] border shadow-2xs transition cursor-pointer flex items-center gap-4 ${
              filterMode === 'EARLY_EXIT' ? 'border-amber-500 ring-2 ring-amber-200/70' : 'border-[#FDE68A]'
            }`}
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-amber-200 flex items-center justify-center shrink-0">
              <LogOut className="w-6 h-6 text-[#D97706]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#78350F]">Early Exits</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.early}</div>
            </div>
          </button>
        </div>

        {/* Shift Timing Rules + Date Selector */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Log Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Shift Start</label>
              <input
                type="time"
                value={shiftStartTime}
                onChange={(e) => setShiftStartTime(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Grace (Mins)</label>
              <input
                type="number"
                value={graceMinutes}
                onChange={(e) => setGraceMinutes(e.target.value)}
                className="w-20 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Shift End</label>
              <input
                type="time"
                value={shiftEndTime}
                onChange={(e) => setShiftEndTime(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleSaveShiftRules}
              disabled={savingShift}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingShift ? 'Saving...' : 'Save Shift Rules'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => loadData(selectedDate)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Left: Quick Biometric Punch Form + Right: Daily Punch Register */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleAddPunch}
            className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3.5 h-fit"
          >
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#0B63CE]" />
              Record Punch / Late Entry
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Staff Member *</label>
              <select
                required
                value={staffKey}
                onChange={(e) => setStaffKey(e.target.value)}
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
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Check-In Time</label>
                <input
                  type="time"
                  value={checkInTime}
                  onChange={(e) => setCheckInTime(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Check-Out Time</label>
                <input
                  type="time"
                  value={checkOutTime}
                  onChange={(e) => setCheckOutTime(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Source</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as 'BIOMETRIC' | 'MANUAL')}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
              >
                <option value="BIOMETRIC">Biometric Device</option>
                <option value="MANUAL">Manual Desk Entry</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Remarks</label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Optional note"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={savingPunch}
              className="w-full py-2.5 rounded-xl bg-[#0B63CE] hover:bg-[#0952AD] text-white text-xs font-black cursor-pointer disabled:opacity-60"
            >
              {savingPunch ? 'Saving...' : 'Save Punch Entry'}
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B] flex items-center justify-between">
              <span>Punch Logs for {selectedDate} ({filteredLogs.length})</span>
              <span className="text-[11px] font-bold text-slate-500">
                Grace Cutoff: {shiftStartTime} + {graceMinutes}m
              </span>
            </div>

            {filteredLogs.length === 0 ? (
              <div className="py-14 text-center space-y-2">
                <Clock className="w-9 h-9 text-slate-300 mx-auto" />
                <p className="text-sm font-black text-slate-700">No biometric punches recorded for {selectedDate}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black text-slate-600 uppercase">
                      <th className="py-3 px-4">Staff</th>
                      <th className="py-3 px-4">In / Out</th>
                      <th className="py-3 px-4">Punctuality</th>
                      <th className="py-3 px-4">Source</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredLogs.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <div className="font-extrabold text-slate-900">{l.staffName}</div>
                          <div className="text-[11px] font-mono text-[#0B63CE]">{l.employeeCode}</div>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800">
                          {l.checkInTime || '--:--'} → {l.checkOutTime || '--:--'}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1">
                            {l.isLate ? (
                              <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10.5px] font-black">
                                Late +{l.lateMinutes}m
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-black">
                                On Time
                              </span>
                            )}
                            {l.isEarlyExit && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10.5px] font-black">
                                Early -{l.earlyMinutes}m
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[11px] font-bold text-slate-500">{l.source}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteLog(l.id)}
                            className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bulk CSV Import Modal */}
      {showCsvModal && (
        <div className="fixed inset-0 z-50 bg-slate-600/35 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-base font-black text-slate-900">Import Biometric CSV ({selectedDate})</h3>
            <p className="text-xs text-slate-500">
              Paste one record per line in format: <code>EmployeeCode,CheckIn,CheckOut</code> (e.g.{' '}
              <code>EMP001,09:22,16:05</code>)
            </p>
            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={'EMP001,08:55,16:10\nEMP002,09:28,15:45'}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-mono outline-none focus:border-indigo-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCsvModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importingCsv}
                onClick={handleImportCsv}
                className="px-5 py-2 rounded-xl bg-[#0B63CE] text-white text-xs font-black cursor-pointer disabled:opacity-60"
              >
                {importingCsv ? 'Importing...' : 'Process Biometric Logs'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HRBiometricPage;
