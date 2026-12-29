import React, { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Upload,
  FileJson,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { Badge, Button, Card } from '../../components/shadcn';

const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

const EXPORT_ITEMS = [
  { key: 'students', label: 'Students', countKey: 'students' },
  { key: 'teachers', label: 'Teachers', countKey: 'teachers' },
  { key: 'classes', label: 'Classes', countKey: 'classes' },
  { key: 'subjects', label: 'Subjects', countKey: 'subjects' },
  { key: 'fee-payments', label: 'Fee Payments', countKey: 'feePayments' },
  { key: 'exams', label: 'Exams', countKey: 'exams' },
  { key: 'admissions', label: 'Admissions', countKey: 'admissions' },
];

const IMPORT_ITEMS = [
  { key: 'students', label: 'Students', uploadUrl: '/api/students/bulk-import', templateUrl: '/api/students/template', ext: '.xlsx,.csv' },
  { key: 'teachers', label: 'Teachers', uploadUrl: '/api/teachers/bulk-import', templateUrl: '/api/system-admin/data/template/teachers', ext: '.xlsx,.csv' },
  { key: 'classes', label: 'Classes', uploadUrl: '/api/classes/bulk-import', templateUrl: '/api/system-admin/data/template/classes', ext: '.xlsx,.csv' },
  { key: 'subjects', label: 'Subjects', uploadUrl: '/api/subjects/bulk-import', templateUrl: '/api/system-admin/data/template/subjects', ext: '.xlsx,.csv' },
  { key: 'fee-structures', label: 'Fee Structures', uploadUrl: '/api/fees/structures/bulk-import', templateUrl: '/api/system-admin/data/template/fee-structures', ext: '.xlsx' },
  { key: 'fee-payments', label: 'Fee Payments', uploadUrl: '/api/fees/payments/bulk-import', templateUrl: '/api/system-admin/data/template/fee-payments', ext: '.xlsx' },
];

export const DataExportImportTab: React.FC = () => {
  const [subTab, setSubTab] = useState<'export' | 'import'>('export');
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [logs, setLogs] = useState<any[]>([]);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadSummary = async () => {
    setLoading(true);
    try {
      const res: any = await api.get('/api/system-admin/data/summary');
      const d = res.data?.data || res.data || {};
      setCounts(d.counts || {});
      setLogs(Array.isArray(d.logs) ? d.logs : []);
    } catch {
      toast.error('Failed to load data summary');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const handleExportCsv = async (entity: string) => {
    setBusyKey(`csv-${entity}`);
    try {
      const res: any = await api.get(`/api/system-admin/data/export-csv/${entity}`, { responseType: 'blob' });
      downloadBlob(res.data, `${entity}_export.csv`);
      toast.success(`Exported ${entity} CSV`);
      loadSummary();
    } catch {
      toast.error(`Failed to export ${entity}`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleExportJson = async () => {
    setBusyKey('json');
    try {
      const res: any = await api.get('/api/system-admin/data/export-json', { responseType: 'blob' });
      downloadBlob(res.data, `school_full_export.json`);
      toast.success('Full JSON data bundle downloaded');
      loadSummary();
    } catch {
      toast.error('JSON export failed');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDownloadTemplate = async (url: string, key: string) => {
    setBusyKey(`tpl-${key}`);
    try {
      const res: any = await api.get(url, { responseType: 'blob' });
      downloadBlob(res.data, `${key}_template.xlsx`);
      toast.success(`${key} template downloaded`);
    } catch {
      toast.error('Template download failed');
    } finally {
      setBusyKey(null);
    }
  };

  const handleUploadImport = async (item: typeof IMPORT_ITEMS[number], file: File) => {
    setBusyKey(`imp-${item.key}`);
    try {
      const form = new FormData();
      form.append('file', file);
      const res: any = await api.post(item.uploadUrl, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data?.message || `${item.label} imported successfully`);
      loadSummary();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Import failed for ${item.label}`);
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-white/80 rounded-2xl border border-slate-200">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-3.5 overflow-hidden">
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div className="bg-white/90 rounded-2xl border border-slate-200 p-1.5 inline-flex gap-1">
          <button
            type="button"
            onClick={() => setSubTab('export')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
              subTab === 'export'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-indigo-700'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Center</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('import')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
              subTab === 'import'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-emerald-700'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Bulk Import</span>
          </button>
        </div>
        <Button variant="outline" size="sm" onClick={loadSummary}>
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Counts</span>
        </Button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pb-3">
        {subTab === 'export' ? (
          <>
            <Card className="p-4 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-indigo-50/70 to-violet-50/70 border-indigo-200/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm">
                  <FileJson className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Full School JSON Bundle</h3>
                  <p className="text-[11px] text-slate-500">Settings, Classes, Subjects, Students, Teachers, Exams &amp; Fee Structures</p>
                </div>
              </div>
              <Button variant="gradient" size="sm" onClick={handleExportJson} disabled={busyKey === 'json'}>
                <Download className="w-4 h-4" />
                <span>{busyKey === 'json' ? 'Exporting...' : 'Download JSON'}</span>
              </Button>
            </Card>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {EXPORT_ITEMS.map((item) => (
                <Card key={item.key} className="p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black text-slate-900">{item.label}</span>
                    <Badge variant="default" className="tabular-nums">
                      {Number(counts[item.countKey] || 0).toLocaleString()}
                    </Badge>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    disabled={busyKey === `csv-${item.key}`}
                    onClick={() => handleExportCsv(item.key)}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{busyKey === `csv-${item.key}` ? 'Preparing...' : 'Export CSV'}</span>
                  </Button>
                </Card>
              ))}
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {IMPORT_ITEMS.map((item) => (
              <Card key={item.key} className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900">{item.label}</h3>
                  <Badge variant="secondary">{item.ext}</Badge>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 h-9"
                    disabled={busyKey === `tpl-${item.key}`}
                    onClick={() => handleDownloadTemplate(item.templateUrl, item.key)}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Template</span>
                  </Button>
                  <label className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer transition">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{busyKey === `imp-${item.key}` ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept={item.ext}
                      className="hidden"
                      disabled={busyKey !== null}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadImport(item, f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Recent Export/Import Activity */}
        <Card className="overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/70">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-600">Recent Export / Import Logs</h4>
          </div>
          {logs.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400 font-medium">No transfer logs yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
              {logs.map((l) => (
                <div key={l.id} className="px-4 py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="font-bold text-slate-800 truncate">{l.fileName || l.action}</span>
                    <span className="text-[11px] text-slate-400 truncate hidden sm:inline">{l.message}</span>
                  </div>
                  <Badge variant={l.status === 'SUCCESS' ? 'success' : 'danger'}>{l.category}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
