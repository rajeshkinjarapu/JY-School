import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, AlertTriangle, ShieldCheck } from 'lucide-react';
import api from '../../api/axios';
import { getPhotoUrl } from '../../utils/photo';

export const VerifyCertificatePage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm font-bold text-slate-500">
        Verifying official certificate record...
      </div>
    );
  }

  const cert = data?.certificate;
  const school = data?.school;
  const isRevoked = cert?.status === 'REVOKED';
  const isDup = cert?.status === 'DUPLICATE';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-indigo-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-6 py-5 bg-gradient-to-r from-[#0E2666] to-[#143D99] text-white text-center">
          {school?.logoUrl && (
            <img src={getPhotoUrl(school.logoUrl)} alt="Logo" className="w-14 h-14 object-contain bg-white rounded-2xl p-1.5 mx-auto mb-2.5 shadow" />
          )}
          <h1 className="text-base font-black tracking-tight">{school?.schoolName || 'School Verification Portal'}</h1>
          <p className="text-[11px] text-blue-100 mt-0.5 inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Official QR Verification
          </p>
        </div>

        <div className="p-6 space-y-4">
          {error || !cert ? (
            <div className="text-center py-6 space-y-2">
              <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
              <h2 className="text-lg font-black text-rose-700">Invalid Certificate</h2>
              <p className="text-xs text-slate-500">{error || 'No matching official record found.'}</p>
            </div>
          ) : (
            <>
              <div className={`rounded-2xl p-3.5 flex items-center gap-3 ${isRevoked ? 'bg-rose-50 border border-rose-200' : isDup ? 'bg-amber-50 border border-amber-200' : 'bg-emerald-50 border border-emerald-200'}`}>
                {isRevoked ? (
                  <XCircle className="w-8 h-8 text-rose-600 shrink-0" />
                ) : isDup ? (
                  <AlertTriangle className="w-8 h-8 text-amber-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
                )}
                <div>
                  <p className={`text-sm font-black ${isRevoked ? 'text-rose-800' : isDup ? 'text-amber-800' : 'text-emerald-800'}`}>
                    {isRevoked ? 'CERTIFICATE REVOKED' : isDup ? 'VALID DUPLICATE COPY' : 'AUTHENTIC & VALID'}
                  </p>
                  <p className="text-[11px] text-slate-600 font-mono">{cert.serialNo}</p>
                </div>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                {[
                  ['Certificate Type', cert.certType],
                  ['Student Name', cert.studentName],
                  ['Roll / Adm No', cert.rollNo || '—'],
                  ['Class', cert.className || '—'],
                  ['Academic Year', cert.academicYear],
                  ['Issued Date', new Date(cert.issuedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })],
                ].map(([label, val]) => (
                  <div key={label} className="py-2.5 flex justify-between gap-3">
                    <span className="font-bold text-slate-400">{label}</span>
                    <span className="font-black text-slate-800 text-right">{val}</span>
                  </div>
                ))}
              </div>
              {isRevoked && cert.revokedReason && (
                <p className="text-[11px] font-semibold text-rose-600 bg-rose-50 rounded-xl p-2.5">
                  Reason: {cert.revokedReason}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerifyCertificatePage;
