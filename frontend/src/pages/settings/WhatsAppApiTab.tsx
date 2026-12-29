import React, { useEffect, useState } from 'react';
import { MessageCircle, Save, Send, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { Badge, Button, Card, Switch } from '../../components/shadcn';

export const WhatsAppApiTab: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const [provider, setProvider] = useState('META_CLOUD');
  const [isEnabled, setIsEnabled] = useState(false);
  const [phoneNumberId, setPhoneNumberId] = useState('');
  const [wabaId, setWabaId] = useState('');
  const [apiVersion, setApiVersion] = useState('v21.0');
  const [languageCode, setLanguageCode] = useState('en');
  const [accessToken, setAccessToken] = useState('');
  const [webhookVerifyToken, setWebhookVerifyToken] = useState('');
  const [triggers, setTriggers] = useState({
    feeReceipt: true,
    absentAlert: false,
    marksPublished: false,
    gatePass: false,
  });

  const [testMobile, setTestMobile] = useState('');
  const [testTemplate, setTestTemplate] = useState('');
  const [testMsg, setTestMsg] = useState('Hello! This is a test WhatsApp message from JY School ERP.');
  const [logs, setLogs] = useState<any[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cfgRes, logsRes]: any[] = await Promise.all([
        api.get('/api/system-admin/integrations/WHATSAPP'),
        api.get('/api/system-admin/integrations/WHATSAPP/logs').catch(() => ({ data: [] })),
      ]);
      const d = cfgRes.data?.data || cfgRes.data || {};
      const c = d.config || {};
      const m = d.maskedSecrets || {};
      setProvider(d.provider || 'META_CLOUD');
      setIsEnabled(Boolean(d.isEnabled));
      setPhoneNumberId(c.phoneNumberId || '');
      setWabaId(c.wabaId || '');
      setApiVersion(c.apiVersion || 'v21.0');
      setLanguageCode(c.languageCode || 'en');
      if (c.triggers) setTriggers({ ...triggers, ...c.triggers });
      setAccessToken(m.accessToken || '');
      setWebhookVerifyToken(m.webhookVerifyToken || '');
      setLogs(Array.isArray(logsRes.data?.data) ? logsRes.data.data : logsRes.data || []);
    } catch {
      toast.error('Failed to load WhatsApp API settings');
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
      await api.put('/api/system-admin/integrations/WHATSAPP', {
        provider,
        mode: 'LIVE',
        isEnabled,
        config: { phoneNumberId, wabaId, apiVersion, languageCode, triggers },
        secrets: { accessToken, webhookVerifyToken },
      });
      toast.success('WhatsApp API settings encrypted & saved');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save WhatsApp settings');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (!testMobile.trim()) return toast.error('Enter phone number with country code');
    setTesting(true);
    try {
      const res: any = await api.post('/api/system-admin/integrations/whatsapp/test', {
        mobile: testMobile.trim(),
        templateName: testTemplate.trim() || undefined,
        message: testMsg.trim(),
      });
      toast.success(res.data?.message || 'WhatsApp test message sent');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'WhatsApp test failed');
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
          <div className="px-5 py-4 border-b border-slate-100 bg-emerald-50/50 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 text-white flex items-center justify-center shadow-sm">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-black text-slate-900">WhatsApp Business API</h2>
                <p className="text-[11px] text-slate-500">Meta Cloud API / Gupshup / Wati ready</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Badge variant={isEnabled ? 'success' : 'secondary'}>{isEnabled ? 'Enabled' : 'Disabled'}</Badge>
              <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Provider</label>
                <select value={provider} onChange={(e) => setProvider(e.target.value)} className={inp}>
                  <option value="META_CLOUD">Meta WhatsApp Cloud API (Official)</option>
                  <option value="GUPSHUP">Gupshup Enterprise</option>
                  <option value="WATI">Wati</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Phone Number ID</label>
                <input value={phoneNumberId} onChange={(e) => setPhoneNumberId(e.target.value)} placeholder="e.g. 105492817364" className={inp} />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Business Account ID (WABA)</label>
                <input value={wabaId} onChange={(e) => setWabaId(e.target.value)} placeholder="e.g. 1129384756" className={inp} />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Graph API Version</label>
                <input value={apiVersion} onChange={(e) => setApiVersion(e.target.value)} placeholder="v21.0" className={inp} />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Default Language</label>
                <input value={languageCode} onChange={(e) => setLanguageCode(e.target.value)} placeholder="en" className={inp} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Permanent Access Token (Encrypted)</label>
                <input value={accessToken} onChange={(e) => setAccessToken(e.target.value)} placeholder="EAAG..." className={inp} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Webhook Verify Token (Encrypted)</label>
                <input value={webhookVerifyToken} onChange={(e) => setWebhookVerifyToken(e.target.value)} placeholder="Custom verify secret" className={inp} />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2.5">Auto-Notification Events</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { key: 'feeReceipt', label: 'Fee Receipt Alerts' },
                  { key: 'absentAlert', label: 'Daily Absent Alerts' },
                  { key: 'marksPublished', label: 'Exam Marks Published' },
                  { key: 'gatePass', label: 'Gate Pass Notifications' },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-xs font-bold text-slate-700">{item.label}</span>
                    <Switch
                      checked={Boolean((triggers as any)[item.key])}
                      onCheckedChange={(v) => setTriggers((t) => ({ ...t, [item.key]: v }))}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="success" disabled={saving}>
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save WhatsApp Config'}</span>
              </Button>
            </div>
          </div>
        </Card>
      </form>

      <div className="lg:col-span-5 space-y-4">
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-black text-slate-900">Send Test Message</h3>
          <input value={testMobile} onChange={(e) => setTestMobile(e.target.value)} placeholder="919876543210" className={inp} />
          <input value={testTemplate} onChange={(e) => setTestTemplate(e.target.value)} placeholder="Approved template name (optional)" className={inp} />
          <textarea rows={2} value={testMsg} onChange={(e) => setTestMsg(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-emerald-400" />
          <Button type="button" variant="success" className="w-full" onClick={handleTest} disabled={testing}>
            <Send className="w-4 h-4" />
            <span>{testing ? 'Sending...' : 'Send Test WhatsApp'}</span>
          </Button>
        </Card>

        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">Delivery Logs</h3>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={loadData}>
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
          </div>
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
            {logs.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400 font-medium">No WhatsApp logs yet.</p>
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
  'w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/15';
