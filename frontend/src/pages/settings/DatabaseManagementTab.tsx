import React, { useEffect, useState } from 'react';
import { Database, RefreshCw, Trash2, Activity, Server, Cpu, CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { Badge, Button, Card } from '../../components/shadcn';

const fmtBytes = (bytes?: number) => {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

export const DatabaseManagementTab: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const res: any = await api.get('/api/system-admin/database/status');
      setData(res.data?.data || res.data || null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Super Admin access required for database management');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleAction = async (action: 'clear-cache' | 'analyze') => {
    setWorking(action);
    try {
      const res: any = await api.post(`/api/system-admin/database/${action}`);
      toast.success(res.data?.message || 'Completed');
      loadStatus();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Action failed');
    } finally {
      setWorking(null);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-white/80 rounded-2xl border border-slate-200">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!data) {
    return (
      <Card className="p-10 text-center text-sm font-bold text-slate-500">
        Unable to inspect database status.
      </Card>
    );
  }

  return (
    <div className="h-full overflow-y-auto space-y-4 pb-3">
      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase text-slate-400">Active DB</p>
            <p className="text-sm font-black text-slate-900 truncate">{data.activeDb}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Database Size</p>
            <p className="text-sm font-black text-slate-900 tabular-nums">{fmtBytes(data.databaseSizeBytes)}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Connections</p>
            <p className="text-sm font-black text-slate-900 tabular-nums">{data.activeConnections}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Tenant Pool</p>
            <p className="text-sm font-black text-slate-900 tabular-nums">{data.tenantPoolSize} Active</p>
          </div>
        </Card>
      </div>

      {/* Live Health Checks + Maintenance Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-8 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900">Service Health &amp; Latency</h3>
              <p className="text-[11px] text-slate-500">{data.pgVersion}</p>
            </div>
            <Button variant="outline" size="sm" onClick={loadStatus}>
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Re-Ping</span>
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(data.healthChecks || []).map((hc: any) => (
              <div
                key={hc.name}
                className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {hc.status === 'ONLINE' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : hc.status === 'NOT_CONFIGURED' ? (
                      <Activity className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    )}
                    <span className="text-xs font-bold text-slate-800 truncate">{hc.name}</span>
                  </div>
                  <Badge variant={hc.status === 'ONLINE' ? 'success' : hc.status === 'NOT_CONFIGURED' ? 'secondary' : 'danger'}>
                    {hc.status === 'ONLINE' ? `${hc.latencyMs} ms` : hc.status}
                  </Badge>
                </div>
                {hc.error && (
                  <p className="text-[10px] font-mono text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-2 py-1 break-words leading-snug">
                    {hc.error}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-4 p-5 space-y-3">
          <h3 className="text-sm font-black text-slate-900">Safe Maintenance</h3>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Non-destructive actions that refresh cache and query planner statistics.
          </p>
          <Button
            variant="outline"
            className="w-full justify-start"
            onClick={() => handleAction('clear-cache')}
            disabled={working !== null}
          >
            <Trash2 className="w-4 h-4 text-amber-600" />
            <span>{working === 'clear-cache' ? 'Clearing...' : 'Clear Tenant Cache'}</span>
          </Button>
          <Button
            variant="default"
            className="w-full justify-start"
            onClick={() => handleAction('analyze')}
            disabled={working !== null}
          >
            <Activity className="w-4 h-4" />
            <span>{working === 'analyze' ? 'Analyzing...' : 'Refresh Table Stats (ANALYZE)'}</span>
          </Button>
        </Card>
      </div>

      {/* Top Tables */}
      <Card className="overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">Top Tables by Disk Size</h3>
        </div>
        <div className="overflow-x-auto max-h-80 overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-2.5">Table Name</th>
                <th className="px-4 py-2.5 text-right">Est. Rows</th>
                <th className="px-5 py-2.5 text-right">Total Size</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data.tables || []).map((t: any) => (
                <tr key={t.tableName} className="hover:bg-slate-50/70">
                  <td className="px-5 py-2.5 font-mono font-bold text-slate-800">{t.tableName}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                    {Number(t.rowCount || 0).toLocaleString()}
                  </td>
                  <td className="px-5 py-2.5 text-right font-bold tabular-nums text-indigo-700">
                    {fmtBytes(t.sizeBytes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
