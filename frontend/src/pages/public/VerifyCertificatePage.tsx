import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, AlertTriangle, ShieldCheck, Download } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import jsPDF from 'jspdf';
import api from '../../api/axios';
import { getPhotoUrl } from '../../utils/photo';
import {
  STUDY_CERT_CW,
  STUDY_CERT_CH,
  renderRoyalStudyCertCanvas,
} from '../office-tools/studyCertificateRoyalCanvas';

export const VerifyCertificatePage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [certReady, setCertReady] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!token) return;
    api
      .get(`/api/certificates/verify/${encodeURIComponent(token)}`)
      .then((res: any) => setData(res.data?.data || res.data))
      .catch((err: any) => {
        const body = err?.response?.data;
        if (body?.school) setData({ school: body.school });
        setError(body?.message || 'Invalid or expired verification code.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const cert = data?.certificate;
  const school = data?.school;
  const snapshot = cert?.snapshot;
  const isStudyRoyal = Boolean(
    cert &&
      snapshot &&
      (cert.certType === 'STUDY_CONDUCT' || cert.certType === 'STUDY') &&
      snapshot.studentName
  );
  const verifyUrl = typeof window !== 'undefined' ? window.location.href : '';

  useEffect(() => {
    if (!isStudyRoyal || !canvasRef.current) return;
    let cancelled = false;
    const rafId = requestAnimationFrame(() => {
      if (cancelled || !canvasRef.current) return;
      renderRoyalStudyCertCanvas(canvasRef.current, {
        admissionNo: String(snapshot.admissionNo || cert.rollNo || '').replace(/_/g, '').trim(),
        udiseCode: snapshot.udiseCode || undefined,
        studentName: String(snapshot.studentName || cert.studentName || '').replace(/_/g, '').trim(),
        fatherName: String(snapshot.fatherName || '').replace(/_/g, '').trim(),
        dob: String(snapshot.dob || '').replace(/_/g, '').trim(),
        relationPhrase: snapshot.relationPhrase,
        conduct: snapshot.conduct || 'Excellent',
        academicRows: Array.isArray(snapshot.academicRows) ? snapshot.academicRows : [],
        place: snapshot.place || undefined,
        date:
          snapshot.date ||
          new Date(cert.issuedAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          }),
        qrValue: verifyUrl,
        qrCanvasEl: qrCanvasRef.current,
        showQr: true,
        useErpSignature: true,
        principalSignatureUrl: school?.principalSignatureUrl,
        useErpLogo: true,
        schoolLogoUrl: school?.logoUrl,
      }).then((ok) => {
        if (!cancelled) setCertReady(Boolean(ok));
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [isStudyRoyal, snapshot, cert, school, verifyUrl]);

  const handleDownloadPdf = () => {
    if (!canvasRef.current || !certReady) return;
    const imgData = canvasRef.current.toDataURL('image/jpeg', 0.95);
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
    const safeName = String(cert?.studentName || 'Certificate').replace(/[^a-z0-9]+/gi, '_');
    pdf.save(`${cert?.serialNo?.replace(/\//g, '_') || 'CERT'}_${safeName}.pdf`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm font-bold text-slate-500">
        Verifying official certificate record...
      </div>
    );
  }

  const isRevoked = cert?.status === 'REVOKED';
  const isDup = cert?.status === 'DUPLICATE';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-indigo-50 py-5 px-3 sm:px-6 flex flex-col items-center gap-4">
      {/* Top Verification Status Card */}
      <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-[#0E2666] to-[#143D99] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {school?.logoUrl && (
              <img
                src={getPhotoUrl(school.logoUrl)}
                alt="Logo"
                className="w-11 h-11 object-contain bg-white rounded-xl p-1 shrink-0 shadow"
              />
            )}
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-black tracking-tight truncate">
                {school?.schoolName || 'School Verification Portal'}
              </h1>
              <p className="text-[11px] text-blue-100 inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Official QR Verification
              </p>
            </div>
          </div>
          {isStudyRoyal && certReady && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-3.5 py-2 rounded-xl bg-white text-[#0E2666] text-xs font-black inline-flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
          )}
        </div>

        <div className="p-4 sm:p-5">
          {error || !cert ? (
            <div className="text-center py-6 space-y-2">
              <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
              <h2 className="text-lg font-black text-rose-700">Invalid Certificate</h2>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {error || 'No matching official record found.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div
                className={`rounded-2xl p-3 flex items-center gap-3 ${
                  isRevoked
                    ? 'bg-rose-50 border border-rose-200'
                    : isDup
                    ? 'bg-amber-50 border border-amber-200'
                    : 'bg-emerald-50 border border-emerald-200'
                }`}
              >
                {isRevoked ? (
                  <XCircle className="w-7 h-7 text-rose-600 shrink-0" />
                ) : isDup ? (
                  <AlertTriangle className="w-7 h-7 text-amber-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0" />
                )}
                <div className="min-w-0">
                  <p
                    className={`text-sm font-black ${
                      isRevoked ? 'text-rose-800' : isDup ? 'text-amber-800' : 'text-emerald-800'
                    }`}
                  >
                    {isRevoked
                      ? 'CERTIFICATE REVOKED'
                      : isDup
                      ? 'VALID DUPLICATE COPY'
                      : 'AUTHENTIC & VALID CERTIFICATE'}
                  </p>
                  <p className="text-[11px] text-slate-600 font-mono truncate">
                    {cert.serialNo} • {cert.studentName}
                  </p>
                </div>
              </div>

              {!isStudyRoyal && (
                <div className="divide-y divide-slate-100 text-xs">
                  {[
                    ['Certificate Type', cert.certType],
                    ['Student Name', cert.studentName],
                    ['Roll / Adm No', cert.rollNo || '—'],
                    ['Class', cert.className || '—'],
                    ['Academic Year', cert.academicYear],
                    [
                      'Issued Date',
                      new Date(cert.issuedAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      }),
                    ],
                  ].map(([label, val]) => (
                    <div key={label} className="py-2 flex justify-between gap-3">
                      <span className="font-bold text-slate-400">{label}</span>
                      <span className="font-black text-slate-800 text-right">{val}</span>
                    </div>
                  ))}
                </div>
              )}

              {isRevoked && cert.revokedReason && (
                <p className="text-[11px] font-semibold text-rose-600 bg-rose-50 rounded-xl p-2.5">
                  Reason: {cert.revokedReason}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Exact Same Full Royal Certificate Preview! */}
      {isStudyRoyal && (
        <div className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden p-1.5 sm:p-2">
          <canvas
            ref={canvasRef}
            width={STUDY_CERT_CW}
            height={STUDY_CERT_CH}
            className="w-full h-auto block rounded-lg"
          />
          <div style={{ position: 'fixed', left: '-99999px', top: 0, pointerEvents: 'none', opacity: 0 }} aria-hidden>
            <QRCodeCanvas
              ref={qrCanvasRef}
              value={verifyUrl}
              size={320}
              level="M"
              marginSize={2}
              bgColor="#FFFFFF"
              fgColor="#0F172A"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default VerifyCertificatePage;
