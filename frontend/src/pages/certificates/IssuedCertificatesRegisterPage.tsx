import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ScrollText,
  Search,
  RefreshCw,
  Copy,
  ExternalLink,
  Ban,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { Badge, Button, Card, ConfirmDialog } from '../../components/shadcn';

export const IssuedCertificatesRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, active: 0, duplicate: 0, revoked: 0 });
  const [search, setSearch] = useState('');
  const [certType, setCertType] = useState('ALL');
  const [revokeTarget, setRevokeTarget] = useState<any>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res: any = await api.get('/api/certificates', {
        params: { certType, search: search.trim() || undefined, limit: 150 },
      });
      const d = res.data?.data || res.data || {};
      setItems(Array.isArray(d.items) ? d.items : []);
      if (d.stats) setStats(d.stats);
    } catch {
      toast.error('Failed to load certificate register');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [certType, search]);

  const handleDuplicate = async (id: string) => {
    try {
      const res: any = await api.post(`/api/certificates/${id}/reissue-duplicate`);
      toast.success(res.data?.message || 'Duplicate issued');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Duplicate failed');
    }
  };

  const handleRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await api.post(`/api/certificates/${revokeTarget.id}/revoke`, { reason: 'Revoked by administrator' });
      toast.success(`Revoked ${revokeTarget.serialNo}`);
      loadData();
    } catch {
      toast.error('Failed to revoke');
    } finally {
      setRevokeTarget(null);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#F8FAFC] overflow-hidden">
      <PageHeader
        title="Issued Certificates Register"
        icon={<ScrollText className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/certificates')} className="bg-white/15 hover:bg-white/25 text-white border-white/25 hover:text-white">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Hub</span>
            </Button>
            <Button variant="outline" size="sm" onClick={loadData} className="bg-white text-indigo-700 border-transparent">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </Button>
          </div>
        }
      />

      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: 'Total Issued', val: stats.total, cls: 'text-slate-900' },
            { label: 'Active Valid', val: stats.active, cls: 'text-emerald-700' },
            { label: 'Duplicates', val: stats.duplicate, cls: 'text-amber-700' },
            { label: 'Revoked', val: stats.revoked, cls: 'text-rose-700' },
          ].map((k) => (
            <Card key={k.label} className="p-4">
              <p className="text-[11px] font-bold uppercase text-slate-400">{k.label}</p>
              <p className={`text-2xl font-black tabular-nums mt-1 ${k.cls}`}>{k.val}</p>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <Card className="p-3.5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, serial no or roll no..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-indigo-400"
            />
          </div>
          <select value={certType} onChange={(e) => setCertType(e.target.value)} className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 outline-none">
            <option value="ALL">All Types</option>
            <option value="STUDY_CONDUCT">Study</option>
            <option value="BONAFIDE">Bonafide</option>
            <option value="TRANSFER">Transfer</option>
            <option value="CONDUCT">Conduct</option>
            <option value="CHARACTER">Character</option>
            <option value="FEE">Fee</option>
            <option value="CUSTOM">Custom</option>
          </select>
        </Card>

        {/* Table */}
        <Card className="overflow-hidden">
          {loading ? (
            <div className="py-12 flex justify-center"><LoadingSpinner size="lg" /></div>
          ) : items.length === 0 ? (
            <p className="py-12 text-center text-xs font-semibold text-slate-400">No issued certificates found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Serial No</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Student</th>
                    <th className="px-4 py-2.5">Class</th>
                    <th className="px-4 py-2.5">Issued</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const verifyUrl = `${window.location.origin}/verify/certificate/${item.verifyToken}`;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-mono font-bold text-indigo-700">{item.serialNo}</td>
                        <td className="px-4 py-2.5 font-bold text-slate-700">{item.certType}</td>
                        <td className="px-4 py-2.5">
                          <div className="font-bold text-slate-900">{item.studentName}</div>
                          <div className="text-[10px] text-slate-400">{item.rollNo || '—'}</div>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{item.className || '—'}</td>
                        <td className="px-4 py-2.5 text-slate-500">{new Date(item.issuedAt).toLocaleDateString('en-IN')}</td>
                        <td className="px-4 py-2.5">
                          <Badge variant={item.status === 'ACTIVE' ? 'success' : item.status === 'DUPLICATE' ? 'warning' : 'danger'}>
                            {item.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2"
                              title="Open Public Verify Page"
                              onClick={() => window.open(verifyUrl, '_blank')}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2"
                              title="Issue Duplicate Copy"
                              onClick={() => handleDuplicate(item.id)}
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </Button>
                            {item.status !== 'REVOKED' && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-rose-600 hover:bg-rose-50"
                                title="Revoke Certificate"
                                onClick={() => setRevokeTarget(item)}
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(o) => !o && setRevokeTarget(null)}
        title={`Revoke ${revokeTarget?.serialNo}?`}
        description="QR verification will immediately display this certificate as REVOKED."
        confirmText="Revoke"
        variant="destructive"
        onConfirm={handleRevoke}
      />
    </div>
  );
};

export default IssuedCertificatesRegisterPage;
