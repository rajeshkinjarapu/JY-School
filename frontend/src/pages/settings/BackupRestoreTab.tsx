import React, { useEffect, useState } from 'react';
import {
  HardDriveDownload,
  Download,
  Trash2,
  RotateCcw,
  RefreshCw,
  Clock,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { Badge, Button, Card, ConfirmDialog, Switch } from '../../components/shadcn';

const fmtBytes = (bytes?: number | null) => {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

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

export const BackupRestoreTab: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [dbName, setDbName] = useState('');
  const [backups, setBackups] = useState<any[]>([]);
  const [schedule, setSchedule] = useState({ enabled: false, frequency: 'DAILY', hourUtc: 2, retentionCount: 14 });
  const [deleteFile, setDeleteFile] = useState<string | null>(null);
  const [restoreFile, setRestoreFile] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [restoring, setRestoring] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res: any = await api.get('/api/system-admin/backups');
      const d = res.data?.data || res.data || {};
      setDbName(d.databaseName || '');
      setBackups(Array.isArray(d.backups) ? d.backups : []);
      if (d.schedule) setSchedule({ ...schedule, ...d.schedule });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Super Admin access required for backups');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleBackupNow = async () => {
    setCreating(true);
    try {
      const res: any = await api.post('/api/system-admin/backups');
      toast.success(res.data?.message || 'Backup created!');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Backup failed');
    } finally {
      setCreating(false);
    }
  };

  const handleDownload = async (fileName: string) => {
    try {
      const res: any = await api.get(`/api/system-admin/backups/download/${encodeURIComponent(fileName)}`, {
        responseType: 'blob',
      });
      downloadBlob(res.data, fileName);
      toast.success(`Downloading ${fileName}`);
    } catch {
      toast.error('Failed to download backup file');
    }
  };

  const handleDelete = async (fileName: string) => {
    try {
      await api.delete(`/api/system-admin/backups/${encodeURIComponent(fileName)}`);
      toast.success('Backup deleted');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Delete failed');
    } finally {
      setDeleteFile(null);
    }
  };

  const handleRestore = async () => {
    if (!restoreFile) return;
    if (confirmText.trim().toUpperCase() !== 'RESTORE') {
      toast.error('Type RESTORE to confirm');
      return;
    }
    setRestoring(true);
    try {
      const res: any = await api.post(`/api/system-admin/backups/restore/${encodeURIComponent(restoreFile)}`, {
        confirmText: 'RESTORE',
      });
      toast.success(res.data?.message || 'Database restored cleanly!');
      setRestoreFile(null);
      setConfirmText('');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Restore failed');
    } finally {
      setRestoring(false);
    }
  };

  const handleSaveSchedule = async () => {
    setSavingSchedule(true);
    try {
      await api.put('/api/system-admin/backups/schedule', schedule);
      toast.success('Backup schedule saved');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save schedule');
    } finally {
      setSavingSchedule(false);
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
    <div className="h-full overflow-y-auto space-y-4 pb-3">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7 p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 to-sky-600 text-white flex items-center justify-center shadow-sm">
                <HardDriveDownload className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900">Manual Snapshot Backup</h2>
                <p className="text-xs text-slate-500">
                  Target DB: <span className="font-mono font-bold text-indigo-700">{dbName || '—'}</span>
                </p>
              </div>
            </div>
            <Badge variant="default" className="tabular-nums">{backups.length} Backups</Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="gradient" onClick={handleBackupNow} disabled={creating}>
              <HardDriveDownload className="w-4 h-4" />
              <span>{creating ? 'Creating Backup...' : 'Create Backup Now'}</span>
            </Button>
            <Button variant="outline" onClick={loadData}>
              <RefreshCw className="w-4 h-4" />
              <span>Refresh</span>
            </Button>
          </div>
        </Card>

        <Card className="lg:col-span-5 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-black text-slate-900">Auto-Backup Policy</h3>
            </div>
            <Switch
              checked={schedule.enabled}
              onCheckedChange={(v) => setSchedule((s) => ({ ...s, enabled: v }))}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Frequency</label>
              <select
                value={schedule.frequency}
                onChange={(e) => setSchedule((s) => ({ ...s, frequency: e.target.value }))}
                className={inp}
              >
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Hour (UTC)</label>
              <input
                type="number"
                min={0}
                max={23}
                value={schedule.hourUtc}
                onChange={(e) => setSchedule((s) => ({ ...s, hourUtc: Number(e.target.value) }))}
                className={inp}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Keep Last</label>
              <input
                type="number"
                min={2}
                max={90}
                value={schedule.retentionCount}
                onChange={(e) => setSchedule((s) => ({ ...s, retentionCount: Number(e.target.value) }))}
                className={inp}
              />
            </div>
          </div>
          <Button size="sm" variant="outline" className="w-full" onClick={handleSaveSchedule} disabled={savingSchedule}>
            <Save className="w-3.5 h-3.5" />
            <span>{savingSchedule ? 'Saving...' : 'Save Policy'}</span>
          </Button>
        </Card>
      </div>

      {/* Backups List */}
      <Card className="overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">Available Backups</h3>
        </div>
        {backups.length === 0 ? (
          <div className="py-12 text-center text-xs font-semibold text-slate-400">
            No backups created yet. Click &quot;Create Backup Now&quot; to generate your first snapshot.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50/60 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-2.5">File Name</th>
                  <th className="px-4 py-2.5">Format</th>
                  <th className="px-4 py-2.5">Size</th>
                  <th className="px-4 py-2.5">Created</th>
                  <th className="px-5 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {backups.map((b) => (
                  <tr key={b.fileName} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3 font-mono font-bold text-slate-800">
                      {b.fileName}
                      {b.isPreRestore && <Badge variant="warning" className="ml-2">Pre-Restore</Badge>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{b.format}</td>
                    <td className="px-4 py-3 font-bold tabular-nums text-slate-700">{fmtBytes(b.sizeBytes)}</td>
                    <td className="px-4 py-3 text-slate-500">{new Date(b.createdAt).toLocaleString('en-IN')}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button size="sm" variant="outline" className="h-8 px-2.5" onClick={() => handleDownload(b.fileName)}>
                          <Download className="w-3.5 h-3.5" />
                        </Button>
                        {String(b.fileName).endsWith('.sql.gz') && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-2.5 text-amber-700 hover:bg-amber-50 hover:border-amber-300"
                            onClick={() => {
                              setRestoreFile(b.fileName);
                              setConfirmText('');
                            }}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Restore</span>
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 px-2.5 text-rose-600 hover:bg-rose-50 hover:border-rose-300"
                          onClick={() => setDeleteFile(b.fileName)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Restore Safety Modal */}
      {restoreFile && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Confirm Database Restore</h3>
                <p className="text-xs text-slate-500 mt-1">
                  An automatic pre-restore safety snapshot will be created first. Restoring{' '}
                  <span className="font-mono font-bold text-slate-800">{restoreFile}</span> replaces current records.
                </p>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Type <strong>RESTORE</strong> to confirm
              </label>
              <input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="RESTORE"
                className="w-full h-10 px-3 rounded-xl border border-rose-300 font-mono text-sm font-bold uppercase outline-none focus:ring-2 focus:ring-rose-500/20"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="secondary" size="sm" onClick={() => setRestoreFile(null)}>Cancel</Button>
              <Button variant="destructive" size="sm" onClick={handleRestore} disabled={restoring || confirmText.trim().toUpperCase() !== 'RESTORE'}>
                {restoring ? 'Restoring...' : 'Restore Database'}
              </Button>
            </div>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteFile)}
        onOpenChange={(o) => !o && setDeleteFile(null)}
        title="Delete Backup File?"
        description={`This permanently removes ${deleteFile} from the server backup directory.`}
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => deleteFile && handleDelete(deleteFile)}
      />
    </div>
  );
};

const inp =
  'w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none focus:border-indigo-400';
