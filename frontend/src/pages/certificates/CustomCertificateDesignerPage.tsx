import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Palette,
  Save,
  Download,
  Trash2,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toJpeg } from 'html-to-image';
import jsPDF from 'jspdf';
import { toast } from 'sonner';
import api from '../../api/axios';
import { getPhotoUrl } from '../../utils/photo';
import { PageHeader } from '../../components/UI/PageHeader';
import { Button, Card, ConfirmDialog, Switch } from '../../components/shadcn';

const PLACEHOLDERS = [
  '{{studentName}}',
  '{{fatherName}}',
  '{{rollNo}}',
  '{{className}}',
  '{{academicYear}}',
  '{{dob}}',
  '{{schoolName}}',
  '{{issueDate}}',
  '{{serialNo}}',
];

const THEMES = {
  navy: { border: '#1e3a8a', accent: '#1d4ed8', bg: '#f8fafc', heading: '#0f172a' },
  maroon: { border: '#881337', accent: '#9f1239', bg: '#fffbfa', heading: '#4c0519' },
  emerald: { border: '#065f46', accent: '#047857', bg: '#f7fdf9', heading: '#022c22' },
  gold: { border: '#92400e', accent: '#b45309', bg: '#fffdf5', heading: '#451a03' },
};

const DEFAULT_BODY =
  'This is proudly presented to {{studentName}}, Son/Daughter of {{fatherName}} (Roll No: {{rollNo}}, Class: {{className}}), in recognition of outstanding performance during the academic year {{academicYear}} at {{schoolName}}.';

export const CustomCertificateDesignerPage: React.FC = () => {
  const navigate = useNavigate();
  const previewRef = useRef<HTMLDivElement>(null);

  const [school, setSchool] = useState<any>({});
  const [classes, setClasses] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);

  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('Merit Appreciation Certificate');
  const [orientation, setOrientation] = useState<'LANDSCAPE' | 'PORTRAIT'>('LANDSCAPE');
  const [pageSize, setPageSize] = useState<'A4' | 'LEGAL'>('A4');
  const [theme, setTheme] = useState<keyof typeof THEMES>('gold');
  const [headerTitle, setHeaderTitle] = useState('CERTIFICATE OF APPRECIATION');
  const [subtitle, setSubtitle] = useState('Awarded for Excellence & Dedication');
  const [bodyText, setBodyText] = useState(DEFAULT_BODY);
  const [footerNote, setFooterNote] = useState('Issued with pride and best wishes for continued success.');
  const [showPhoto, setShowPhoto] = useState(false);
  const [showLogo, setShowLogo] = useState(true);
  const [showQr, setShowQr] = useState(true);
  const [showSeal, setShowSeal] = useState(true);
  const [showPrincipalSign, setShowPrincipalSign] = useState(true);

  const [issuedMeta, setIssuedMeta] = useState<{ serialNo: string; verifyToken: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const loadTemplates = () =>
    api
      .get('/api/certificates/templates')
      .then((res: any) => setTemplates(res.data?.data || res.data || []))
      .catch(() => {});

  useEffect(() => {
    Promise.all([
      api.get('/api/settings').catch(() => ({ data: {} })),
      api.get('/api/classes', { params: { limit: 500 } }).catch(() => ({ data: [] })),
      loadTemplates(),
    ]).then(([sRes, cRes]: any[]) => {
      setSchool(sRes.data?.data || sRes.data || {});
      setClasses(cRes.data?.data || cRes.data || []);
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
      .catch(() => {});
  }, [selectedClassId]);

  const student = useMemo(() => students.find((s) => s.id === selectedStudentId) || null, [students, selectedStudentId]);
  const selectedClass = useMemo(() => classes.find((c) => c.id === selectedClassId) || null, [classes, selectedClassId]);

  const renderedBody = useMemo(() => {
    const map: Record<string, string> = {
      '{{studentName}}': student?.user?.name || student?.name || 'STUDENT NAME',
      '{{fatherName}}': student?.fatherName || 'FATHER NAME',
      '{{rollNo}}': student?.rollNo || 'ROLL-NO',
      '{{className}}': selectedClass ? `${selectedClass.name} - ${selectedClass.section}` : 'CLASS',
      '{{academicYear}}': selectedClass?.academicYear || school.currentYear || '2026-2027',
      '{{dob}}': student?.dob ? new Date(student.dob).toLocaleDateString('en-IN') : 'DD/MM/YYYY',
      '{{schoolName}}': school.schoolName || 'SCHOOL NAME',
      '{{issueDate}}': new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }),
      '{{serialNo}}': issuedMeta?.serialNo || 'DRAFT-PREVIEW',
    };
    return Object.entries(map).reduce((acc, [k, v]) => acc.split(k).join(v), bodyText);
  }, [bodyText, student, selectedClass, school, issuedMeta]);

  const applyTemplate = (tpl: any) => {
    setEditingId(tpl.id);
    setName(tpl.name || '');
    setOrientation(tpl.orientation === 'PORTRAIT' ? 'PORTRAIT' : 'LANDSCAPE');
    setPageSize(tpl.pageSize === 'LEGAL' ? 'LEGAL' : 'A4');
    setTheme(['navy', 'maroon', 'emerald', 'gold'].includes(tpl.theme) ? tpl.theme : 'gold');
    setHeaderTitle(tpl.headerTitle || '');
    setSubtitle(tpl.subtitle || '');
    setBodyText(tpl.bodyText || '');
    setFooterNote(tpl.footerNote || '');
    setShowPhoto(Boolean(tpl.showPhoto));
    setShowLogo(tpl.showLogo !== false);
    setShowQr(tpl.showQr !== false);
    setShowSeal(tpl.showSeal !== false);
    setShowPrincipalSign(tpl.showPrincipalSign !== false);
  };

  const handleSaveTemplate = async () => {
    setSaving(true);
    try {
      const payload = {
        name,
        orientation,
        pageSize,
        theme,
        headerTitle,
        subtitle,
        bodyText,
        footerNote,
        showPhoto,
        showLogo,
        showQr,
        showSeal,
        showPrincipalSign,
      };
      const res: any = editingId
        ? await api.put(`/api/certificates/templates/${editingId}`, payload)
        : await api.post('/api/certificates/templates', payload);
      const savedId = res.data?.data?.id || editingId;
      if (savedId) setEditingId(savedId);
      toast.success('Template saved!');
      loadTemplates();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    try {
      await api.delete(`/api/certificates/templates/${id}`);
      if (editingId === id) setEditingId(null);
      toast.success('Template deleted');
      loadTemplates();
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleIssue = async () => {
    if (!student) return toast.error('Select a student first');
    try {
      const res: any = await api.post('/api/certificates/issue', {
        certType: 'CUSTOM',
        studentId: student.id,
        studentName: student.user?.name || student.name,
        rollNo: student.rollNo,
        className: selectedClass ? `${selectedClass.name} - ${selectedClass.section}` : '',
        academicYear: selectedClass?.academicYear || school.currentYear || '2026-2027',
        remarks: name,
        snapshot: { headerTitle, subtitle, bodyText: renderedBody, theme, orientation, pageSize },
      });
      const d = res.data?.data || res.data;
      setIssuedMeta({ serialNo: d.serialNo, verifyToken: d.verifyToken });
      toast.success(`Issued: ${d.serialNo}`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Issue failed');
    }
  };

  const handleDownloadPdf = async () => {
    if (!previewRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toJpeg(previewRef.current, { quality: 0.96, pixelRatio: 2.2, backgroundColor: '#ffffff' });
      const pdf = new jsPDF({
        orientation: orientation === 'LANDSCAPE' ? 'landscape' : 'portrait',
        unit: 'mm',
        format: pageSize === 'LEGAL' ? 'legal' : 'a4',
      });
      const w = pdf.internal.pageSize.getWidth();
      const h = pdf.internal.pageSize.getHeight();
      pdf.addImage(dataUrl, 'JPEG', 0, 0, w, h);
      pdf.save(`${(name || 'Custom_Certificate').replace(/[^a-z0-9]+/gi, '_')}.pdf`);
      toast.success('PDF downloaded!');
    } catch {
      toast.error('PDF generation failed');
    } finally {
      setDownloading(false);
    }
  };

  const t = THEMES[theme];
  const widthMm = orientation === 'LANDSCAPE' ? (pageSize === 'LEGAL' ? 355.6 : 297) : pageSize === 'LEGAL' ? 215.9 : 210;
  const heightMm = orientation === 'LANDSCAPE' ? (pageSize === 'LEGAL' ? 215.9 : 210) : pageSize === 'LEGAL' ? 355.6 : 297;
  const verifyUrl = issuedMeta
    ? `${window.location.origin}/verify/certificate/${issuedMeta.verifyToken}`
    : `${window.location.origin}/verify/certificate/preview`;

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#F1F5F9] overflow-hidden">
      <PageHeader
        title="Custom Certificate Designer"
        icon={<Palette className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/certificates')} className="bg-white/15 hover:bg-white/25 text-white border-white/25 hover:text-white">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Hub</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handleSaveTemplate} disabled={saving} className="bg-white text-indigo-700 border-transparent">
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Template'}</span>
            </Button>
            <Button variant="gradient" size="sm" onClick={handleDownloadPdf} disabled={downloading}>
              <Download className="w-3.5 h-3.5" />
              <span>{downloading ? 'Exporting...' : 'Auto PDF'}</span>
            </Button>
          </div>
        }
      />

      <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-4 p-4 overflow-hidden">
        {/* Designer Controls */}
        <Card className="xl:col-span-4 p-4 overflow-y-auto space-y-3.5">
          {/* Saved Templates */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-500">Saved Templates ({templates.length})</label>
              <button type="button" onClick={() => { setEditingId(null); setName('New Certificate'); setIssuedMeta(null); }} className="text-[11px] font-bold text-indigo-600 inline-flex items-center gap-1 cursor-pointer">
                <Plus className="w-3 h-3" /> New
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {templates.map((tpl) => (
                <div key={tpl.id} className={`inline-flex items-center rounded-lg border text-[11px] font-bold overflow-hidden ${editingId === tpl.id ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-slate-50 text-slate-700'}`}>
                  <button type="button" onClick={() => applyTemplate(tpl)} className="px-2.5 py-1 cursor-pointer">{tpl.name}</button>
                  <button type="button" onClick={() => setDeleteTarget(tpl.id)} className="px-1.5 py-1 hover:bg-rose-100 text-rose-500 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Preview Class</label>
              <select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)} className={inp}>
                <option value="">Sample</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}-{c.section}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Preview Student</label>
              <select value={selectedStudentId} onChange={(e) => { setSelectedStudentId(e.target.value); setIssuedMeta(null); }} className={inp}>
                <option value="">Sample</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.user?.name || s.name}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Template Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className={inp} />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Layout</label>
              <select value={orientation} onChange={(e) => setOrientation(e.target.value as any)} className={inp}>
                <option value="LANDSCAPE">Landscape</option>
                <option value="PORTRAIT">Portrait</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Size</label>
              <select value={pageSize} onChange={(e) => setPageSize(e.target.value as any)} className={inp}>
                <option value="A4">A4</option>
                <option value="LEGAL">Legal</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Theme</label>
              <select value={theme} onChange={(e) => setTheme(e.target.value as any)} className={inp}>
                <option value="gold">Gold</option>
                <option value="navy">Navy</option>
                <option value="maroon">Maroon</option>
                <option value="emerald">Emerald</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Heading Title</label>
            <input value={headerTitle} onChange={(e) => setHeaderTitle(e.target.value)} className={inp} />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Subtitle</label>
            <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className={inp} />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Body Text</label>
            <div className="flex flex-wrap gap-1 mb-1.5">
              {PLACEHOLDERS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setBodyText((b) => `${b} ${p}`)}
                  className="px-1.5 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-mono font-bold cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
            <textarea rows={4} value={bodyText} onChange={(e) => setBodyText(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-indigo-400" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Footer Note</label>
            <input value={footerNote} onChange={(e) => setFooterNote(e.target.value)} className={inp} />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            {[
              { l: 'Logo', v: showLogo, s: setShowLogo },
              { l: 'Photo', v: showPhoto, s: setShowPhoto },
              { l: 'QR Code', v: showQr, s: setShowQr },
              { l: 'Seal', v: showSeal, s: setShowSeal },
              { l: 'Principal Sign', v: showPrincipalSign, s: setShowPrincipalSign },
            ].map((item) => (
              <div key={item.l} className="flex items-center justify-between px-2 py-1 rounded-lg bg-slate-50">
                <span className="text-[11px] font-bold text-slate-700">{item.l}</span>
                <Switch checked={item.v} onCheckedChange={item.s} />
              </div>
            ))}
          </div>

          <Button className="w-full" onClick={handleIssue} disabled={!student}>
            <ShieldCheck className="w-4 h-4" />
            <span>{issuedMeta ? `Issued: ${issuedMeta.serialNo}` : 'Issue & Register in DB'}</span>
          </Button>
        </Card>

        {/* Live Canvas Preview */}
        <div className="xl:col-span-8 overflow-auto flex justify-center items-start bg-slate-200/70 rounded-2xl p-4 border border-slate-300/60">
          <div
            ref={previewRef}
            style={{
              width: `${widthMm}mm`,
              minHeight: `${heightMm}mm`,
              background: t.bg,
              padding: '10mm',
              boxSizing: 'border-box',
              fontFamily: 'Georgia, "Times New Roman", serif',
              boxShadow: '0 20px 45px -16px rgba(15,23,42,0.32)',
              zoom: orientation === 'LANDSCAPE' ? 0.72 : 0.78,
            }}
          >
            <div style={{ border: `6px double ${t.border}`, minHeight: `${heightMm - 20}mm`, padding: '12mm 16mm', background: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', textAlign: 'center' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  {showLogo && school.logoUrl ? (
                    <img src={getPhotoUrl(school.logoUrl)} alt="Logo" crossOrigin="anonymous" style={{ width: '70px', height: '70px', objectFit: 'contain' }} />
                  ) : <div style={{ width: '70px' }} />}
                  <div style={{ flex: 1 }}>
                    <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, color: t.heading, textTransform: 'uppercase' }}>{school.schoolName || 'SCHOOL NAME'}</h2>
                    <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#475569' }}>{school.address || ''}</p>
                  </div>
                  {showPhoto && student?.user?.photoUrl ? (
                    <img src={getPhotoUrl(student.user.photoUrl)} alt="Student" crossOrigin="anonymous" style={{ width: '62px', height: '72px', objectFit: 'cover', border: `2px solid ${t.border}`, borderRadius: '6px' }} />
                  ) : <div style={{ width: '70px' }} />}
                </div>

                <div style={{ fontSize: '11px', fontFamily: 'sans-serif', fontWeight: 700, color: '#64748b', display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <span>No: {issuedMeta?.serialNo || 'DRAFT-PREVIEW'}</span>
                  <span>{new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                </div>

                <h1 style={{ margin: '12px 0 6px', fontSize: '30px', fontWeight: 900, color: t.border, letterSpacing: '2px', textTransform: 'uppercase' }}>{headerTitle}</h1>
                {subtitle && <p style={{ margin: '0 0 22px', fontSize: '14px', color: t.accent, fontStyle: 'italic', fontWeight: 700 }}>{subtitle}</p>}

                <p style={{ margin: '18px auto', maxWidth: '88%', fontSize: '17px', lineHeight: 1.9, color: '#1e293b' }}>{renderedBody}</p>
                {footerNote && <p style={{ marginTop: '14px', fontSize: '12.5px', color: '#64748b', fontStyle: 'italic' }}>{footerNote}</p>}
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: '24px', paddingTop: '14px', borderTop: `1px solid ${t.border}33` }}>
                <div style={{ textAlign: 'center', minWidth: '100px' }}>
                  {showQr && <QRCodeSVG value={verifyUrl} size={62} />}
                </div>
                {showSeal && (
                  <div style={{ width: '82px', height: '82px', borderRadius: '999px', border: `2px dashed ${t.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontFamily: 'sans-serif', fontWeight: 800, color: t.border }}>
                    SCHOOL SEAL
                  </div>
                )}
                <div style={{ textAlign: 'center', minWidth: '160px' }}>
                  {showPrincipalSign && school.principalSignatureUrl ? (
                    <img src={getPhotoUrl(school.principalSignatureUrl)} alt="Sign" crossOrigin="anonymous" style={{ height: '48px', objectFit: 'contain', margin: '0 auto 4px' }} />
                  ) : <div style={{ height: '48px' }} />}
                  <div style={{ borderTop: `1.5px solid ${t.heading}`, paddingTop: '4px', fontSize: '12px', fontFamily: 'sans-serif', fontWeight: 800, color: t.heading }}>
                    Principal
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Template?"
        description="This removes the saved custom certificate template permanently."
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => deleteTarget && handleDeleteTemplate(deleteTarget)}
      />
    </div>
  );
};

const inp = 'w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none focus:border-indigo-400';

export default CustomCertificateDesignerPage;
