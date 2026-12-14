import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Save, UploadCloud, CreditCard, Landmark, QrCode, ShieldCheck, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export const PaymentSettingsTab: React.FC = () => {
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [upiId, setUpiId] = useState('');
  const [qrCodeFile, setQrCodeFile] = useState<File | null>(null);
  const [qrCodePreview, setQrCodePreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res: any = await api.get('/api/settings');
      const settings = res.data;
      if (settings) {
        setBankName(settings.bankName || '');
        setBankAccountNumber(settings.bankAccountNumber || '');
        setBankIfsc(settings.bankIfsc || '');
        setUpiId(settings.upiId || '');
        if (settings.qrCodeUrl) {
          setQrCodePreview(settings.qrCodeUrl);
        }
      }
    } catch {
      toast.error('Failed to load payment settings');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setQrCodeFile(file);
      setQrCodePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.append('bankName', bankName);
      formData.append('bankAccountNumber', bankAccountNumber);
      formData.append('bankIfsc', bankIfsc);
      formData.append('upiId', upiId);
      if (qrCodeFile) {
        formData.append('qrCode', qrCodeFile);
      }

      await api.put('/api/settings', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      toast.success('Payment settings saved successfully!');
      fetchSettings();
    } catch (error: any) {
      toast.error(error.message || 'Error updating payment settings');
    } finally {
      setIsSaving(false);
    }
  };

  const resolvedQrUrl = qrCodePreview
    ? qrCodePreview.startsWith('blob:') || qrCodePreview.startsWith('http') || qrCodePreview.startsWith('data:')
      ? qrCodePreview
      : `${(api.defaults.baseURL || 'http://66.116.252.191:19998').replace(/\/$/, '')}/${qrCodePreview.replace(/^\//, '')}`
    : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* LEFT (7 cols): Bank & UPI Configuration Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden"
      >
        <div className="bg-gradient-to-r from-emerald-50/90 via-teal-50/70 to-sky-50/60 px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">Bank Account &amp; UPI Gateway</h2>
              <p className="text-xs text-slate-500">Used for online &amp; mobile app fee collections</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-emerald-700 border border-emerald-200 text-[11px] font-extrabold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{upiId ? 'UPI Active' : 'Pending'}</span>
          </span>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                Bank Name
              </label>
              <div className="relative">
                <CreditCard className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="e.g. State Bank of India"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50/60 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                Account Number
              </label>
              <input
                type="text"
                placeholder="e.g. 3xxxxxx5678"
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50/60 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                IFSC Code
              </label>
              <input
                type="text"
                placeholder="e.g. SBIN0001234"
                value={bankIfsc}
                onChange={(e) => setBankIfsc(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50/60 border border-slate-200 rounded-xl text-sm font-mono font-bold uppercase text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                Official UPI ID
              </label>
              <div className="relative">
                <QrCode className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="e.g. schoolname@sbi"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50/60 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                Upload UPI QR Code Image
              </label>
              <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50 cursor-pointer transition">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-white border border-emerald-200 flex items-center justify-center text-emerald-600">
                    <UploadCloud className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-800">
                      {qrCodeFile ? qrCodeFile.name : 'Click to upload QR Code (PNG / JPG)'}
                    </p>
                    <p className="text-[11px] text-slate-500">Shown to parents on fee payment checkout</p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-700 text-[11px] font-extrabold">
                  Browse
                </span>
                <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              </label>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white text-xs sm:text-sm font-extrabold shadow-sm transition cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Payment Config'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* RIGHT (5 cols): Live Checkout Preview Card */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-slate-600">Live Payment Preview</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified Gateway
          </span>
        </div>

        <div className="p-6 flex flex-col items-center text-center space-y-4">
          <div className="w-48 h-48 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center p-3 overflow-hidden">
            {resolvedQrUrl ? (
              <img src={resolvedQrUrl} alt="UPI QR Code" className="w-full h-full object-contain rounded-lg" />
            ) : (
              <div className="text-center space-y-1.5">
                <QrCode className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-[11px] font-bold text-slate-400">No QR Uploaded</p>
              </div>
            )}
          </div>

          <div className="w-full rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-left space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">UPI ID</span>
              <span className="font-mono font-black text-emerald-700 truncate">{upiId || 'Not configured'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">Bank</span>
              <span className="font-bold text-slate-800 truncate">{bankName || '—'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">Account</span>
              <span className="font-mono font-bold text-slate-800">{bankAccountNumber || '—'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">IFSC</span>
              <span className="font-mono font-bold text-slate-800">{bankIfsc || '—'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
