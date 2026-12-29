import React, { useEffect, useState } from 'react';
import { MessageSquareCode, Save, Send, ShieldCheck, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { Badge, Button, Card, Switch } from '../../components/shadcn';

const PROVIDERS = [
  { value: 'SAAKSHI', label: 'Saakshi BulkSMS (Current Default)' },
  { value: 'MSG91', label: 'MSG91 Flow API' },
  { value: 'FAST2SMS', label: 'Fast2SMS Bulk V2' },
];

export const SmsGatewayTab: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const [provider, setProvider] = useState('SAAKSHI');
  const [isEnabled, setIsEnabled] = useState(false);
  const [user, setUser] = useState('');
  const [senderId, setSenderId] = useState('');
  const [peid, setPeid] = useState('');
  const [route, setRoute] = useState('q');
  const [defaultTemplateId, setDefaultTemplateId] = useState('');
  const [feeTemplateId, setFeeTemplateId] = useState('');
  const [marksTemplateId, setMarksTemplateId] = useState('');
  const [absentTemplateId, setAbsentTemplateId] = useState('');

  const [password, setPassword] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [authToken, setAuthToken] = useState('');
  const [envStatus, setEnvStatus] = useState<{ saakshiEnvReady?: boolean; apitxtEnvReady?: boolean }>({});

  const [testMobile, setTestMobile] = useState('');
  const [testMsg, setTestMsg] = useState('Test SMS from JY School ERP Gateway.');
  const [logs, setLogs] = useState<any[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cfgRes, logsRes]: any[] = await Promise.all([
        api.get('/api/system-admin/integrations/SMS'),
        api.get('/api/system-admin/integrations/SMS/logs').catch(() => ({ data: [] })),
      ]);
      const d = cfgRes.data?.data || cfgRes.data || {};
      const c = d.config || {};
      const m = d.maskedSecrets || {};
      setProvider(d.provider || 'SAAKSHI');
      setIsEnabled(Boolean(d.isEnabled));
      setUser(c.user || '');
      setSenderId(c.senderId || '');
      setPeid(c.peid || '');
      setRoute(c.route || 'q');
      setDefaultTemplateId(c.defaultTemplateId || '');
      setFeeTemplateId(c.feeTemplateId || '');
      setMarksTemplateId(c.marksTemplateId || '');
      setAbsentTemplateId(c.absentTemplateId || '');
      setPassword(m.password || '');
      setApiKey(m.apiKey || '');
      setAuthToken(m.authToken || '');
      setEnvStatus(d.envStatus || {});
      setLogs(Array.isArray(logsRes.data?.data) ? logsRes.data.data : logsRes.data || []);
    } catch {
      toast.error('Failed to load SMS gateway settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/api/system-admin/integrations/SMS', {
        provider,
        mode: 'LIVE',
        isEnabled,
        config: { user, senderId, peid, route, defaultTemplateId, feeTemplateId, marksTemplateId, absentTemplateId },
        secrets: { password, apiKey, authToken },
      });
      toast.success('SMS gateway settings encrypted & saved');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save SMS settings');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (!testMobile.trim()) return toast.error('Enter a 10-digit mobile number');
    setTesting(true);
    try {
      const res: any = await api.post('/api/system-admin/integrations/sms/test', {
        mobile: testMobile.trim(),
        message: testMsg.trim(),
        templateId: defaultTemplateId || undefined,
      });
      toast.success(res.data?.message || 'Test SMS dispatched');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Test SMS failed');
    } finally {
      setTesting(false);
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
    <div className="h-full overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-start pb-3">
      <form onSubmit={handleSave} className="lg:col-span-7">
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shadow-sm">
                <MessageSquareCode className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-black text-slate-900">SMS Gateway Configuration</h2>
                <p className="text-[11px] text-slate-500">Encrypted with AES-256-GCM inside database</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Badge variant={isEnabled ? 'success' : 'secondary'}>{isEnabled ? 'Active' : 'Fallback / Env'}</Badge>
              <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
            </div>
          </div>

          <div className="p-5 space-y-4">
            {envStatus.saakshiEnvReady && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Server `.env` SMS credentials detected — live SMS stays online even when override is off.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">SMS Provider</label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-800 outline-none focus:border-indigo-400"
                >
                  {PROVIDERS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {provider === 'SAAKSHI' && (
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Username</label>
                    <input value={user} onChange={(e) => setUser(e.target.value)} placeholder="svjyschool" className={inp} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Password (Encrypted)</label>
                    <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password to update" className={inp} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Sender ID</label>
                    <input value={senderId} onChange={(e) => setSenderId(e.target.value)} placeholder="SVJY" className={inp} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">DLT PEID</label>
                    <input value={peid} onChange={(e) => setPeid(e.target.value)} placeholder="1701..." className={inp} />
                  </div>
                </>
              )}

              {provider === 'FAST2SMS' && (
                <>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Fast2SMS API Key (Encrypted)</label>
                    <input value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="Paste authorization key" className={inp} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Route</label>
                    <select value={route} onChange={(e) => setRoute(e.target.value)} className={inp}>
                      <option value="q">Quick SMS (q)</option>
                      <option value="dlt">DLT Route (dlt)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Sender ID</label>
                    <input value={senderId} onChange={(e) => setSenderId(e.target.value)} placeholder="SVJY" className={inp} />
                  </div>
                </>
              )}

              {provider === 'MSG91' && (
                <>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">MSG91 Auth Key (Encrypted)</label>
                    <input value={authToken} onChange={(e) => setAuthToken(e.target.value)} placeholder="Paste authkey" className={inp} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Sender ID</label>
                    <input value={senderId} onChange={(e) => setSenderId(e.target.value)} placeholder="SVJY" className={inp} />
                  </div>
                </>
              )}

              <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">DLT Template IDs</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Default Template ID</label>
                    <input value={defaultTemplateId} onChange={(e) => setDefaultTemplateId(e.target.value)} placeholder="1707..." className={inp} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Fee Receipt Template</label>
                    <input value={feeTemplateId} onChange={(e) => setFeeTemplateId(e.target.value)} placeholder="1707..." className={inp} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Exam Marks Template</label>
                    <input value={marksTemplateId} onChange={(e) => setMarksTemplateId(e.target.value)} placeholder="1707..." className={inp} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Absent Alert Template</label>
                    <input value={absentTemplateId} onChange={(e) => setAbsentTemplateId(e.target.value)} placeholder="1707..." className={inp} />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="gradient" disabled={saving}>
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save SMS Settings'}</span>
              </Button>
            </div>
          </div>
        </Card>
      </form>

      <div className="lg:col-span-5 space-y-4">
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-black text-slate-900">Send Test SMS</h3>
          <input value={testMobile} onChange={(e) => setTestMobile(e.target.value)} placeholder="10-digit mobile number" className={inp} />
          <textarea rows={2} value={testMsg} onChange={(e) => setTestMsg(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-indigo-400" />
          <Button type="button" variant="default" className="w-full" onClick={handleTest} disabled={testing}>
            <Send className="w-4 h-4" />
            <span>{testing ? 'Sending...' : 'Send Test SMS'}</span>
          </Button>
        </Card>

        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">Recent SMS Logs</h3>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={loadData}>
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
          </div>
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
            {logs.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400 font-medium">No SMS logs yet.</p>
            ) : (
              logs.map((l) => (
                <div key={l.id} className="px-4 py-2.5 flex items-start justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 truncate">{l.action} • {l.target || '—'}</p>
                    <p className="text-[10px] text-slate-500 truncate">{l.message}</p>
                  </div>
                  <Badge variant={l.status === 'SUCCESS' ? 'success' : 'danger'}>{l.status}</Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

const inp =
  'w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15';
