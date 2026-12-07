import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import toast from 'react-hot-toast';
import type { TalentTestRegistrationData } from './talentTestPdf';

interface PaymentProofLightboxModalProps {
  registration: TalentTestRegistrationData | null;
  proofUrl: string;
  passLabel?: string;
  onClose: () => void;
  onVerify: (reg: TalentTestRegistrationData, status: 'VERIFIED' | 'REJECTED') => void | Promise<void>;
}

export const PaymentProofLightboxModal: React.FC<PaymentProofLightboxModalProps> = ({
  registration,
  proofUrl,
  passLabel = 'Hall Ticket',
  onClose,
  onVerify,
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setZoom(1);
  }, [registration?.id, proofUrl]);

  useEffect(() => {
    if (!registration) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))));
      } else if (e.key === '-') {
        setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))));
      } else if (e.key === '0') {
        setZoom(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [registration, onClose]);

  if (!registration || !proofUrl) return null;

  const isVerified = registration.paymentStatus === 'VERIFIED';
  const isRejected = registration.paymentStatus === 'REJECTED';

  const handleDownloadProof = async () => {
    if (!proofUrl) return;
    setDownloading(true);
    try {
      const safeName = (registration.studentName || 'Student')
        .replace(/[^a-z0-9]+/gi, '_')
        .replace(/^_+|_+$/g, '');
      const safeTicket = (registration.hallTicketNo || 'Proof').replace(/[^a-z0-9-_]+/gi, '_');

      if (proofUrl.startsWith('data:')) {
        const mimeMatch = proofUrl.match(/^data:image\/([a-z0-9+.-]+);/i);
        const ext = mimeMatch ? mimeMatch[1].replace('jpeg', 'jpg') : 'png';
        const link = document.createElement('a');
        link.href = proofUrl;
        link.download = `PaymentProof_${safeTicket}_${safeName}.${ext}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        toast.success('Payment screenshot downloaded!');
        return;
      }

      const response = await fetch(proofUrl, { mode: 'cors' });
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const ext = (blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `PaymentProof_${safeTicket}_${safeName}.${ext}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      toast.success('Payment screenshot downloaded!');
    } catch {
      window.open(proofUrl, '_blank', 'noopener,noreferrer');
      toast('Opened screenshot in new tab — use Save Image if blocked.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-100 flex flex-col print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Full-Screen Payment Proof Viewer"
    >
      {/* Clean Light-Theme Full-Screen Top Control Bar */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                Payment Proof — {registration.studentName}
              </h3>
              <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 font-mono text-xs font-black">
                {registration.hallTicketNo}
              </span>
              {isVerified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-black">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                </span>
              )}
              {!isVerified && !isRejected && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-amber-800 text-[11px] font-black">
                  Pending Verification
                </span>
              )}
              {isRejected && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-black">
                  <XCircle className="w-3.5 h-3.5" /> Rejected
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-slate-600 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                Amount:{' '}
                <strong className="text-slate-900">
                  {Number(registration.feeAmount ?? 0) <= 0
                    ? 'FREE'
                    : `₹${registration.feeAmount} (${registration.paymentMethod || 'UPI'})`}
                </strong>
              </span>
              {registration.utrNumber && (
                <span className="font-mono bg-slate-100 px-2 py-0.2 rounded border border-slate-200 text-slate-800">
                  UTR: <strong>{registration.utrNumber}</strong>
                </span>
              )}
              <span>Phone: {registration.phone}</span>
            </p>
          </div>
        </div>

        {/* Zoom, Download, Verify & Close Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1 gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
              className="p-1.5 rounded-lg hover:bg-white text-slate-700 cursor-pointer transition"
              title="Zoom Out (-)"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="px-2.5 py-1 rounded-lg hover:bg-white text-xs font-black text-slate-700 cursor-pointer transition min-w-[54px] text-center"
              title="Reset to Fit Screen (0)"
            >
              {zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`}
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
              className="p-1.5 rounded-lg hover:bg-white text-slate-700 cursor-pointer transition"
              title="Zoom In (+)"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            {zoom !== 1 && (
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="p-1.5 rounded-lg hover:bg-white text-indigo-700 cursor-pointer transition"
                title="Reset View"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleDownloadProof}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-xs cursor-pointer transition disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            {downloading ? 'Downloading...' : 'Download'}
          </button>

          <a
            href={proofUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold transition"
            title="Open original image in new browser tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open Tab
          </a>

          <button
            type="button"
            onClick={() => onVerify(registration, 'REJECTED')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold cursor-pointer transition"
          >
            <XCircle className="w-4 h-4" />
            Reject
          </button>

          <button
            type="button"
            onClick={() => onVerify(registration, 'VERIFIED')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs cursor-pointer transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            {isVerified ? `Verified · ${passLabel} Unlocked` : `Verify & Unlock ${passLabel}`}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold cursor-pointer transition"
            title="Close Full Screen (Esc)"
          >
            <X className="w-4 h-4" />
            Close
          </button>
        </div>
      </div>

      {/* Full-Screen Large Image Stage */}
      <div
        className="flex-1 min-h-0 overflow-auto p-4 sm:p-6 flex items-center justify-center bg-slate-100"
        onClick={(e) => {
          if (e.target === e.currentTarget && zoom === 1) {
            onClose();
          }
        }}
      >
        <div className="bg-white p-2 sm:p-3 rounded-2xl border border-slate-200 shadow-xl inline-flex items-center justify-center max-w-full">
          <img
            src={proofUrl}
            alt={`Payment Proof for ${registration.studentName}`}
            style={
              zoom === 1
                ? undefined
                : {
                    width: `${Math.round(zoom * 560)}px`,
                    maxWidth: 'none',
                  }
            }
            className={
              zoom === 1
                ? 'max-h-[82vh] max-w-[92vw] w-auto h-auto object-contain rounded-xl bg-white'
                : 'h-auto object-contain rounded-xl bg-white'
            }
          />
        </div>
      </div>
    </div>
  );
};
