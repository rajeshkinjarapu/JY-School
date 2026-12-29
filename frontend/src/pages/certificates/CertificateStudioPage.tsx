import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Printer,
  ShieldCheck,
  Award,
  HeartHandshake,
  ReceiptIndianRupee,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toJpeg } from 'html-to-image';
import jsPDF from 'jspdf';
import { toast } from 'sonner';
import api from '../../api/axios';
import { getPhotoUrl } from '../../utils/photo';
import { PageHeader } from '../../components/UI/PageHeader';
import { Badge, Button, Card, Switch } from '../../components/shadcn';

type CertMode = 'CONDUCT' | 'CHARACTER' | 'FEE';

const THEMES = {
  navy: { border: '#1e3a8a', accent: '#1d4ed8', bg: '#f8fafc', heading: '#0f172a' },
  maroon: { border: '#881337', accent: '#9f1239', bg: '#fffbfa', heading: '#4c0519' },
  emerald: { border: '#065f46', accent: '#047857', bg: '#f7fdf9', heading: '#022c22' },
  gold: { border: '#92400e', accent: '#b45309', bg: '#fffdf5', heading: '#451a03' },
};

const CERT_TITLES: Record<CertMode, { title: string; subtitle: string; icon: React.ReactNode }> = {
  CONDUCT: { title: 'CONDUCT CERTIFICATE', subtitle: 'Official Student Conduct Statement', icon: <Award className="w-5 h-5" /> },
  CHARACTER: { title: 'CHARACTER CERTIFICATE', subtitle: 'Official Character & Moral Conduct Certificate', icon: <HeartHandshake className="w-5 h-5" /> },
  FEE: { title: 'FEE PAYMENT CERTIFICATE', subtitle: 'Annual Tuition & Fee Statement (80C / Reimbursement)', icon: <ReceiptIndianRupee className="w-5 h-5" /> },
};

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : '—';

const fmtMoney = (n?: number) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const CertificateStudioPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawType = String(searchParams.get('type') || 'CONDUCT').toUpperCase();
  const certType: CertMode = rawType === 'CHARACTER' || rawType === 'FEE' ? rawType : 'CONDUCT';

  const previewRef = useRef<HTMLDivElement>(null);

  const [school, setSchool] = useState<any>({});
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [dossier, setDossier] = useState<any>(null);

  const [theme, setTheme] = useState<keyof typeof THEMES>('navy');
  const [conductGrade, setConductGrade] = useState('Exemplary');
  const [remarks, setRemarks] = useState('He/She has been regular, disciplined, and respectful toward teachers and peers.');
  const [purpose, setPurpose] = useState('Income Tax (Section 80C) / Official Submission');
  const [showPhoto, setShowPhoto] = useState(true);
  const [showQr, setShowQr] = useState(true);
  const [showSeal, setShowSeal] = useState(true);
  const [showSign, setShowSign] = useState(true);

  const [issuedMeta, setIssuedMeta] = useState<{ serialNo: string; verifyToken: string } | null>(null);
  const [issuing, setIssuing] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/api/settings').catch(() => ({ data: {} })),
      api.get('/api/classes', { params: { limit: 500 } }).catch(() => ({ data: [] })),
    ]).then(([sRes, cRes]: any[]) => {
      setSchool(sRes.data?.data || sRes.data || {});
      const list = cRes.data?.data || cRes.data || [];
      setClasses(Array.isArray(list) ? list : []);
    });
  }, []);

  useEffect(() => {
    if (!selectedClassId) {
      setStudents([]);
      setSelectedStudentId('');
      return;
    }
    api
      .get(`/api/classes/${selectedClassId}/students`, { params: { includePhoto: 'true' } })
      .then((res: any) => {
        const list = res.data?.data || res.data || [];
        setStudents(Array.isArray(list) ? list : []);
        setSelectedStudentId(list?.[0]?.id || '');
      })
      .catch(() => toast.error('Failed to load students'));
  }, [selectedClassId]);

  useEffect(() => {
    if (!selectedStudentId) {
      setDossier(null);
      return;
    }
    setIssuedMeta(null);
    api
      .get(`/api/certificates/student-dossier/${selectedStudentId}`)
      .then((res: any) => {
        setDossier(res.data?.data || res.data || null);
      })
      .catch(() => toast.error('Failed to load student record'));
  }, [selectedStudentId]);

  const student = dossier?.student;
  const fee = dossier?.feeSummary;
  const t = THEMES[theme];
  const verifyUrl = issuedMeta
    ? `${window.location.origin}/verify/certificate/${issuedMeta.verifyToken}`
    : `${window.location.origin}/verify/certificate/preview`;

  const handleIssue = async (): Promise<{ serialNo: string; verifyToken: string } | null> => {
    if (!student) {
      toast.error('Select a student first');
      return null;
    }
    setIssuing(true);
    try {
      const res: any = await api.post('/api/certificates/issue', {
        certType,
        studentId: student.id,
        studentName: student.name,
        rollNo: student.rollNo,
        className: student.className,
        academicYear: student.academicYear || school.currentYear || '2026-2027',
        remarks: certType === 'FEE' ? purpose : `${conductGrade} — ${remarks}`,
        snapshot: { student, feeSummary: fee, conductGrade, remarks, purpose, theme },
      });
      const data = res.data?.data || res.data;
      const meta = { serialNo: data.serialNo, verifyToken: data.verifyToken };
      setIssuedMeta(meta);
      toast.success(`Issued & saved: ${data.serialNo}`);
      return meta;
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to issue certificate');
      return null;
    } finally {
      setIssuing(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!previewRef.current || !student) return toast.error('Select a student first');
    setDownloading(true);
    try {
      if (!issuedMeta) {
        await handleIssue();
        await new Promise((r) => setTimeout(r, 120));
      }
      const dataUrl = await toJpeg(previewRef.current, {
        quality: 0.96,
        pixelRatio: 2.5,
        backgroundColor: '#ffffff',
      });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      pdf.addImage(dataUrl, 'JPEG', 0, 0, 210, 297);
      const safeName = String(student.name || 'Student').replace(/[^a-z0-9]+/gi, '_');
      pdf.save(`${student.rollNo || 'CERT'}_${safeName}_${certType}.pdf`);
      toast.success('PDF downloaded successfully!');
    } catch {
      toast.error('Failed to generate PDF');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    if (!previewRef.current) return;
    const html = previewRef.current.outerHTML;
    const win = window.open('', '_blank', 'width=900,height=1000');
    if (!win) return toast.error('Allow popups to print');
    win.document.write(`<html><head><title>${CERT_TITLES[certType].title}</title><style>@page{size:A4 portrait;margin:0}body{margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${html}</body></html>`);
    win.document.close();
    setTimeout(() => {
      win.focus();
      win.print();
    }, 350);
  };

  const meta = CERT_TITLES[certType];

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#F1F5F9] overflow-hidden">
      <PageHeader
        title={meta.title}
        icon={meta.icon}
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/certificates')}
              className="bg-white/15 hover:bg-white/25 text-white border-white/25 hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Hub</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint} className="bg-white text-slate-800 border-transparent">
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </Button>
            <Button variant="gradient" size="sm" onClick={handleDownloadPdf} disabled={downloading || !student}>
              <Download className="w-3.5 h-3.5" />
              <span>{downloading ? 'Generating...' : 'Auto PDF'}</span>
            </Button>
          </div>
        }
      />

      <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-4 p-4 overflow-hidden">
        {/* Controls */}
        <Card className="xl:col-span-4 p-4 overflow-y-auto space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Select Class</label>
            <select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)} className={inp}>
              <option value="">-- Choose Class --</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} - {c.section} ({c.academicYear})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Select Student</label>
            <select value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)} className={inp}>
              <option value="">-- Choose Student --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.rollNo} — {s.user?.name || s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1.5">Border Theme</label>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(THEMES) as Array<keyof typeof THEMES>).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTheme(k)}
                  className={`py-1.5 rounded-xl text-[11px] font-extrabold capitalize border cursor-pointer ${
                    theme === k ? 'border-indigo-500 ring-2 ring-indigo-500/20 text-indigo-700 bg-indigo-50' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          {certType === 'FEE' ? (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Certificate Purpose</label>
              <input value={purpose} onChange={(e) => setPurpose(e.target.value)} className={inp} />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Conduct / Character Grade</label>
                <select value={conductGrade} onChange={(e) => setConductGrade(e.target.value)} className={inp}>
                  <option value="Exemplary">Exemplary</option>
                  <option value="Very Good">Very Good</option>
                  <option value="Good">Good</option>
                  <option value="Satisfactory">Satisfactory</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Remarks</label>
                <textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-indigo-400" />
              </div>
            </>
          )}

          <div className="space-y-2 pt-2 border-t border-slate-100">
            {[
              { label: 'Show Student Photo', val: showPhoto, set: setShowPhoto },
              { label: 'Show QR Verification', val: showQr, set: setShowQr },
              { label: 'Show School Seal Box', val: showSeal, set: setShowSeal },
              { label: 'Show Principal Signature', val: showSign, set: setShowSign },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">{row.label}</span>
                <Switch checked={row.val} onCheckedChange={row.set} />
              </div>
            ))}
          </div>

          <Button className="w-full" variant="default" onClick={handleIssue} disabled={issuing || !student}>
            <ShieldCheck className="w-4 h-4" />
            <span>{issuing ? 'Issuing...' : issuedMeta ? `Issued: ${issuedMeta.serialNo}` : 'Issue & Register in DB'}</span>
          </Button>
          {issuedMeta && (
            <Badge variant="success" className="w-full justify-center py-1">
              Verified Serial: {issuedMeta.serialNo}
            </Badge>
          )}
        </Card>

        {/* Live A4 Preview */}
        <div className="xl:col-span-8 overflow-auto flex justify-center items-start bg-slate-200/70 rounded-2xl p-4 border border-slate-300/60">
          <div
            ref={previewRef}
            style={{
              width: '210mm',
              minHeight: '297mm',
              background: t.bg,
              padding: '12mm',
              boxSizing: 'border-box',
              fontFamily: 'Georgia, "Times New Roman", serif',
              color: '#0f172a',
              boxShadow: '0 18px 40px -12px rgba(15,23,42,0.28)',
            }}
          >
            <div style={{ border: `4px double ${t.border}`, height: '100%', minHeight: '273mm', padding: '10mm 12mm', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#ffffff' }}>
              <div>
                {/* School Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `2px solid ${t.border}`, paddingBottom: '12px', gap: '12px' }}>
                  {school.logoUrl ? (
                    <img src={getPhotoUrl(school.logoUrl)} alt="Logo" crossOrigin="anonymous" style={{ width: '68px', height: '68px', objectFit: 'contain' }} />
                  ) : (
                    <div style={{ width: '68px' }} />
                  )}
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 900, color: t.heading, letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                      {school.schoolName || 'SCHOOL NAME'}
                    </h1>
                    {school.schoolSubtitle && (
                      <p style={{ margin: '2px 0 0', fontSize: '11px', color: t.accent, fontWeight: 700 }}>{school.schoolSubtitle}</p>
                    )}
                    <p style={{ margin: '3px 0 0', fontSize: '11px', color: '#475569' }}>
                      {school.address || ''} {school.phone ? `• Ph: ${school.phone}` : ''}
                    </p>
                  </div>
                  <div style={{ width: '68px', textAlign: 'right' }}>
                    {showPhoto && student?.photoUrl ? (
                      <img src={getPhotoUrl(student.photoUrl)} alt="Student" crossOrigin="anonymous" style={{ width: '62px', height: '74px', objectFit: 'cover', border: `1.5px solid ${t.border}`, borderRadius: '4px' }} />
                    ) : null}
                  </div>
                </div>

                {/* Serial & Date Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginTop: '14px', fontFamily: 'sans-serif', fontWeight: 700, color: '#334155' }}>
                  <span>Serial No: <strong style={{ color: t.heading }}>{issuedMeta?.serialNo || 'DRAFT-PREVIEW'}</strong></span>
                  <span>Date: <strong>{new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</strong></span>
                </div>

                {/* Heading */}
                <div style={{ textAlign: 'center', margin: '26px 0 22px' }}>
                  <span style={{ display: 'inline-block', padding: '8px 26px', border: `2px solid ${t.border}`, background: t.bg, color: t.heading, fontSize: '18px', fontWeight: 900, letterSpacing: '1.8px', borderRadius: '4px' }}>
                    {meta.title}
                  </span>
                </div>

                {/* Body Content */}
                {certType === 'FEE' ? (
                  <div style={{ fontSize: '13.5px', lineHeight: 1.85 }}>
                    <p style={{ textAlign: 'justify', marginBottom: '16px' }}>
                      This is to certify that <strong>{student?.name || '______________________'}</strong>, Son/Daughter of{' '}
                      <strong>{student?.fatherName || '______________________'}</strong>, bearing Admission / Roll No.{' '}
                      <strong>{student?.rollNo || '________'}</strong>, is a bonafide student of Class{' '}
                      <strong>{student?.className || '________'}</strong> during the academic year{' '}
                      <strong>{student?.academicYear || school.currentYear || '2026-2027'}</strong>.
                    </p>

                    <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'sans-serif', fontSize: '12px', margin: '14px 0' }}>
                      <thead>
                        <tr style={{ background: t.border, color: '#fff' }}>
                          <th style={{ padding: '8px', textAlign: 'left', border: `1px solid ${t.border}` }}>Receipt No</th>
                          <th style={{ padding: '8px', textAlign: 'left', border: `1px solid ${t.border}` }}>Fee Head</th>
                          <th style={{ padding: '8px', textAlign: 'left', border: `1px solid ${t.border}` }}>Date</th>
                          <th style={{ padding: '8px', textAlign: 'left', border: `1px solid ${t.border}` }}>Mode</th>
                          <th style={{ padding: '8px', textAlign: 'right', border: `1px solid ${t.border}` }}>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(fee?.payments || []).length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ padding: '14px', textAlign: 'center', border: '1px solid #cbd5e1', color: '#64748b' }}>
                              No recorded fee payments found for this student.
                            </td>
                          </tr>
                        ) : (
                          fee.payments.map((p: any) => (
                            <tr key={p.id}>
                              <td style={{ padding: '7px 8px', border: '1px solid #cbd5e1' }}>{String(p.receiptNo).slice(0, 14)}</td>
                              <td style={{ padding: '7px 8px', border: '1px solid #cbd5e1' }}>{p.headName}</td>
                              <td style={{ padding: '7px 8px', border: '1px solid #cbd5e1' }}>{fmtDate(p.paymentDate)}</td>
                              <td style={{ padding: '7px 8px', border: '1px solid #cbd5e1' }}>{p.method}</td>
                              <td style={{ padding: '7px 8px', border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: 700 }}>{fmtMoney(p.amountPaid)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginTop: '14px', fontFamily: 'sans-serif', fontSize: '12px' }}>
                      <div style={{ border: '1px solid #cbd5e1', padding: '10px', borderRadius: '6px' }}>
                        <div style={{ color: '#64748b', fontSize: '10px', fontWeight: 700 }}>NET PAYABLE</div>
                        <div style={{ fontSize: '15px', fontWeight: 900, marginTop: '2px' }}>{fmtMoney(fee?.netPayable)}</div>
                      </div>
                      <div style={{ border: '1px solid #86efac', background: '#f0fdf4', padding: '10px', borderRadius: '6px' }}>
                        <div style={{ color: '#166534', fontSize: '10px', fontWeight: 700 }}>TOTAL PAID</div>
                        <div style={{ fontSize: '15px', fontWeight: 900, color: '#15803d', marginTop: '2px' }}>{fmtMoney(fee?.totalPaid)}</div>
                      </div>
                      <div style={{ border: fee?.totalDue > 0 ? '1px solid #fecaca' : '1px solid #cbd5e1', background: fee?.totalDue > 0 ? '#fef2f2' : '#f8fafc', padding: '10px', borderRadius: '6px' }}>
                        <div style={{ color: '#64748b', fontSize: '10px', fontWeight: 700 }}>BALANCE DUE</div>
                        <div style={{ fontSize: '15px', fontWeight: 900, color: fee?.totalDue > 0 ? '#b91c1c' : '#0f172a', marginTop: '2px' }}>{fmtMoney(fee?.totalDue)}</div>
                      </div>
                    </div>

                    <p style={{ marginTop: '18px', fontSize: '12.5px' }}>
                      This certificate is issued upon request for the purpose of: <strong>{purpose}</strong>.
                    </p>
                  </div>
                ) : (
                  <div style={{ fontSize: '15px', lineHeight: 2.05, textAlign: 'justify', padding: '0 4px' }}>
                    <p>
                      This is to certify that <strong>{student?.name || '______________________'}</strong>, Son / Daughter of Sri{' '}
                      <strong>{student?.fatherName || '______________________'}</strong> and Smt.{' '}
                      <strong>{student?.motherName || '______________________'}</strong>, bearing Admission No.{' '}
                      <strong>{student?.rollNo || '________'}</strong>, studied in Class{' '}
                      <strong>{student?.className || '________'}</strong> during the academic year{' '}
                      <strong>{student?.academicYear || school.currentYear || '2026-2027'}</strong>.
                    </p>
                    <p style={{ marginTop: '14px' }}>
                      According to our school records, his/her Date of Birth is <strong>{fmtDate(student?.dob)}</strong>.
                      During his/her stay in this institution, his/her{' '}
                      {certType === 'CONDUCT' ? 'conduct and behaviour' : 'character and moral conduct'} were found to be{' '}
                      <strong style={{ color: t.heading }}>{conductGrade.toUpperCase()}</strong>.
                    </p>
                    <p style={{ marginTop: '14px' }}>{remarks}</p>
                    <p style={{ marginTop: '14px' }}>We wish him/her every success in all future endeavours.</p>
                  </div>
                )}
              </div>

              {/* Footer: QR + Seal + Principal Sign */}
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', borderTop: '1px solid #e2e8f0', paddingTop: '16px', marginTop: '24px' }}>
                <div style={{ textAlign: 'center' }}>
                  {showQr && (
                    <div style={{ padding: '6px', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '6px', display: 'inline-block' }}>
                      <QRCodeSVG value={verifyUrl} size={68} />
                    </div>
                  )}
                  <div style={{ fontSize: '9px', color: '#64748b', fontFamily: 'sans-serif', marginTop: '4px', fontWeight: 700 }}>
                    {issuedMeta ? 'SCAN TO VERIFY' : 'QR PREVIEW'}
                  </div>
                </div>

                {showSeal && (
                  <div style={{ width: '92px', height: '92px', borderRadius: '999px', border: `2px dashed ${t.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', color: '#64748b', fontFamily: 'sans-serif', fontWeight: 800, textAlign: 'center', padding: '8px' }}>
                    OFFICIAL SCHOOL SEAL
                  </div>
                )}

                <div style={{ textAlign: 'center', minWidth: '150px' }}>
                  {showSign && school.principalSignatureUrl ? (
                    <img src={getPhotoUrl(school.principalSignatureUrl)} alt="Signature" crossOrigin="anonymous" style={{ height: '54px', objectFit: 'contain', margin: '0 auto 4px' }} />
                  ) : (
                    <div style={{ height: '54px' }} />
                  )}
                  <div style={{ borderTop: `1.5px solid ${t.heading}`, paddingTop: '4px', fontSize: '12px', fontWeight: 800, fontFamily: 'sans-serif', color: t.heading }}>
                    Principal / Headmaster
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const inp =
  'w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none focus:border-indigo-400';

export default CertificateStudioPage;
