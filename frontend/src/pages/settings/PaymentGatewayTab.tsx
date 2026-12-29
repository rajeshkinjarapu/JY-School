import React, { useEffect, useState } from 'react';
import { CreditCard, Landmark, Save, ShieldCheck, Copy } from 'lucide-react';
import { toast } from 'sonner';
import api from '../../api/axios';
import { Badge, Button, Card, Switch } from '../../components/shadcn';
import { PaymentSettingsTab } from './PaymentSettingsTab';

export const PaymentGatewayTab: React.FC = () => {
  const [subTab, setSubTab] = useState<'manual' | 'online'>('manual');
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [provider, setProvider] = useState('RAZORPAY');
  const [mode, setMode] = useState<'TEST' | 'LIVE'>('TEST');
  const [isEnabled, setIsEnabled] = useState(false);
  const [keyId, setKeyId] = useState('');
  const [keySecret, setKeySecret] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [currency, setCurrency] = useState('INR');

  const webhookUrl = `${window.location.origin}/api/payments/webhook/${provider.toLowerCase()}`;

  const loadGateway = async () => {
    try {
      const res: any = await api.get('/api/system-admin/integrations/PAYMENT');
      const d = res.data?.data || res.data || {};
      const c = d.config || {};
      const m = d.maskedSecrets || {};
      setProvider(d.provider || 'RAZORPAY');
      setMode(d.mode === 'LIVE' ? 'LIVE' : 'TEST');
      setIsEnabled(Boolean(d.isEnabled));
      setKeyId(c.keyId || '');
      setCurrency(c.currency || 'INR');
      setKeySecret(m.keySecret || '');
      setWebhookSecret(m.webhookSecret || '');
    } catch {}
  };

  useEffect(() => {
    loadGateway();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/api/system-admin/integrations/PAYMENT', {
        provider,
        mode,
        isEnabled,
        config: { keyId, currency },
        secrets: { keySecret, webhookSecret },
      });
      toast.success('Payment gateway settings encrypted & saved');
      loadGateway();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save gateway config');
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async () => {
    setVerifying(true);
    try {
      const res: any = await api.post('/api/system-admin/integrations/payment/verify-keys');
      toast.success(res.data?.message || 'Keys verified!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Key verification failed');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="h-full flex flex-col gap-3.5">
      <div className="shrink-0 bg-white/90 rounded-2xl border border-slate-200 p-1.5 inline-flex self-start gap-1">
        <button
          type="button"
          onClick={() => setSubTab('manual')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
            subTab === 'manual'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-emerald-700'
          }`}
        >
          <Landmark className="w-3.5 h-3.5" />
          <span>Manual Bank &amp; UPI QR</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('online')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
            subTab === 'online'
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-indigo-700'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Online Payment Gateway</span>
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pb-3">
        {subTab === 'manual' ? (
          <PaymentSettingsTab />
        ) : (
          <form onSubmit={handleSave} className="max-w-3xl">
            <Card className="overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 bg-indigo-50/50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-900">Online Payment Gateway</h2>
                    <p className="text-[11px] text-slate-500">Secrets encrypted at rest (AES-256-GCM)</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={mode === 'LIVE' ? 'success' : 'warning'}>{mode}</Badge>
                  <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Provider</label>
                    <select value={provider} onChange={(e) => setProvider(e.target.value)} className={inp}>
                      <option value="RAZORPAY">Razorpay</option>
                      <option value="CASHFREE">Cashfree</option>
                      <option value="PHONEPE">PhonePe PG</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Environment Mode</label>
                    <select value={mode} onChange={(e) => setMode(e.target.value === 'LIVE' ? 'LIVE' : 'TEST')} className={inp}>
                      <option value="TEST">Test / Sandbox</option>
                      <option value="LIVE">Live Production</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Key ID / App ID</label>
                    <input value={keyId} onChange={(e) => setKeyId(e.target.value)} placeholder="rzp_test_..." className={inp} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Currency</label>
                    <input value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="INR" className={inp} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Key Secret (Encrypted)</label>
                    <input value={keySecret} onChange={(e) => setKeySecret(e.target.value)} placeholder="Paste secret key" className={inp} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Webhook Secret (Encrypted)</label>
                    <input value={webhookSecret} onChange={(e) => setWebhookSecret(e.target.value)} placeholder="Paste webhook signing secret" className={inp} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Webhook Endpoint URL</label>
                    <div className="flex gap-2">
                      <input readOnly value={webhookUrl} className={`${inp} bg-slate-50 font-mono text-[11px]`} />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 shrink-0"
                        onClick={() => {
                          navigator.clipboard?.writeText(webhookUrl);
                          toast.success('Webhook URL copied');
                        }}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap justify-between gap-2">
                  <Button type="button" variant="outline" onClick={handleVerify} disabled={verifying}>
                    <ShieldCheck className="w-4 h-4" />
                    <span>{verifying ? 'Verifying...' : 'Verify Keys'}</span>
                  </Button>
                  <Button type="submit" variant="gradient" disabled={saving}>
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Saving...' : 'Save Gateway Config'}</span>
                  </Button>
                </div>
              </div>
            </Card>
          </form>
        )}
      </div>
    </div>
  );
};

const inp =
  'w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15';
