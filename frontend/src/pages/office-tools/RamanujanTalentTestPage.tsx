import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Globe,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import {
  downloadHallTicketsPDF,
  type SchoolBrandingInfo,
  type TalentTestConfigData,
  type TalentTestRegistrationData,
} from './talentTestPdf';

const CLASS_OPTIONS = [
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
];

const resolveFileUrl = (url?: string | null) => {
  if (!url) return '';
  if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  if (typeof window !== 'undefined' && window.location.protocol === 'https:') {
    return `/${url.replace(/^\//, '')}`;
  }
  const base = (api.defaults.baseURL || 'http://66.116.252.191:19998').replace(/\/$/, '');
  return `${base}/${url.replace(/^\//, '')}`;
};

type AdminTab = 'REGISTRATIONS' | 'MARKS' | 'SETTINGS';

export const RamanujanTalentTestPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('REGISTRATIONS');
  const [registrations, setRegistrations] = useState<TalentTestRegistrationData[]>([]);
  const [config, setConfig] = useState<TalentTestConfigData>({});
  const [school, setSchool] = useState<SchoolBrandingInfo>({});

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');

  // Modals
  const [previewScreenshot, setPreviewScreenshot] = useState<TalentTestRegistrationData | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [publishingLink, setPublishingLink] = useState(false);

  // Walk-in registration state
  const [walkInForm, setWalkInForm] = useState({
    studentName: '',
    fatherName: '',
    phone: '',
    schoolName: '',
    classStudying: 'Class 6',
    medium: 'English',
    village: '',
    paymentMethod: 'CASH',
    utrNumber: '',
    seatOrRoom: '',
  });
  const [savingWalkIn, setSavingWalkIn] = useState(false);

  // Marks & Ranks Draft
  const [marksDraft, setMarksDraft] = useState<Record<string, string>>({});
  const [maxMarksInput, setMaxMarksInput] = useState<string>('100');
  const [savingMarks, setSavingMarks] = useState(false);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<TalentTestConfigData>({});
  const [savingConfig, setSavingConfig] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState<string | null>(null);
  const qrInputRef = useRef<HTMLInputElement>(null);
  const posterInputRef = useRef<HTMLInputElement>(null);

  const publicUrl = useMemo(() => {
    const rawBase = (config.publicWebsiteUrl || 'https://jyschool.vercel.app').trim();
    const withProtocol = /^https?:\/\//i.test(rawBase) ? rawBase : `https://${rawBase}`;
    return `${withProtocol.replace(/\/+$/, '')}/#/srinivasa-ramanujan-talent-test`;
  }, [config.publicWebsiteUrl]);
  const qrShareImageUrl = useMemo(
    () =>
      `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(
        publicUrl
      )}`,
    [publicUrl]
  );

  const fetchAll = async () => {
    try {
      setLoading(true);
      const res: any = await api.get('/api/talent-test/registrations');
      const payload = res.data || {};
      const list: TalentTestRegistrationData[] = payload.registrations || [];
      setRegistrations(list);
      if (payload.config) {
        setConfig(payload.config);
        setSettingsForm(payload.config);
      }
      if (payload.school) setSchool(payload.school);

      const initialDraft: Record<string, string> = {};
      list.forEach((r) => {
        initialDraft[r.id] =
          r.marksObtained !== null && r.marksObtained !== undefined
            ? String(r.marksObtained)
            : '';
      });
      setMarksDraft(initialDraft);
    } catch (err) {
      toast.error('Failed to load Talent Test registrations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const filteredRegistrations = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return registrations.filter((r) => {
      if (classFilter !== 'ALL' && r.classStudying !== classFilter) return false;
      if (paymentStatusFilter !== 'ALL' && r.paymentStatus !== paymentStatusFilter) return false;
      if (term) {
        const hit =
          r.studentName.toLowerCase().includes(term) ||
          r.fatherName.toLowerCase().includes(term) ||
          r.hallTicketNo.toLowerCase().includes(term) ||
          r.phone.toLowerCase().includes(term) ||
          r.schoolName.toLowerCase().includes(term) ||
          (r.village || '').toLowerCase().includes(term);
        if (!hit) return false;
      }
      return true;
    });
  }, [registrations, searchTerm, classFilter, paymentStatusFilter]);

  const stats = useMemo(() => {
    const total = registrations.length;
    const verified = registrations.filter((r) => r.paymentStatus === 'VERIFIED').length;
    const pending = registrations.filter((r) => r.paymentStatus === 'PENDING_VERIFICATION').length;
    const websiteCount = registrations.filter((r) => r.registeredSource === 'WEBSITE').length;
    const marksEntered = registrations.filter(
      (r) => r.marksObtained !== null && r.marksObtained !== undefined
    ).length;
    const totalFeesCollected = registrations
      .filter((r) => r.paymentStatus !== 'REJECTED')
      .reduce((s, r) => s + (Number(r.feeAmount) || 0), 0);

    return { total, verified, pending, websiteCount, marksEntered, totalFeesCollected };
  }, [registrations]);

  const handleCopyPublicLink = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopiedLink(true);
    toast.success('Public registration link copied!');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handlePublishToWebsite = async () => {
    setPublishingLink(true);
    try {
      await api.post('/api/talent-test/publish-website-link', { publicUrl });
      toast.success('Published link to School Website Menu & Ticker!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to publish to Website CMS');
    } finally {
      setPublishingLink(false);
    }
  };

  const handleVerifyPayment = async (
    reg: TalentTestRegistrationData,
    newStatus: 'VERIFIED' | 'REJECTED'
  ) => {
    try {
      await api.put(`/api/talent-test/registrations/${reg.id}`, {
        paymentStatus: newStatus,
        status: newStatus === 'VERIFIED' ? 'APPROVED' : 'REGISTERED',
      });
      toast.success(
        newStatus === 'VERIFIED'
          ? `Payment verified for ${reg.studentName}`
          : `Payment marked rejected for ${reg.studentName}`
      );
      setRegistrations((prev) =>
        prev.map((item) =>
          item.id === reg.id
            ? {
                ...item,
                paymentStatus: newStatus,
                status: newStatus === 'VERIFIED' ? 'APPROVED' : 'REGISTERED',
              }
            : item
        )
      );
      if (previewScreenshot?.id === reg.id) {
        setPreviewScreenshot((prev) => (prev ? { ...prev, paymentStatus: newStatus } : null));
      }
    } catch {
      toast.error('Failed to update verification status');
    }
  };

  const handleDeleteRegistration = async (reg: TalentTestRegistrationData) => {
    if (!confirm(`Delete registration ${reg.hallTicketNo} (${reg.studentName})?`)) return;
    try {
      await api.delete(`/api/talent-test/registrations/${reg.id}`);
      toast.success('Registration deleted');
      setRegistrations((prev) => prev.filter((item) => item.id !== reg.id));
    } catch {
      toast.error('Failed to delete registration');
    }
  };

  const handleUpdateRoom = async (reg: TalentTestRegistrationData, room: string) => {
    try {
      await api.put(`/api/talent-test/registrations/${reg.id}`, { seatOrRoom: room });
      setRegistrations((prev) =>
        prev.map((item) => (item.id === reg.id ? { ...item, seatOrRoom: room } : item))
      );
      toast.success('Room/Seat updated');
    } catch {
      toast.error('Failed to save Room/Seat');
    }
  };

  const handleCreateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !walkInForm.studentName.trim() ||
      !walkInForm.fatherName.trim() ||
      !walkInForm.phone.trim() ||
      !walkInForm.schoolName.trim()
    ) {
      toast.error('Fill all required student fields');
      return;
    }

    setSavingWalkIn(true);
    try {
      const res: any = await api.post('/api/talent-test/registrations', walkInForm);
      const created = res.data;
      if (created) {
        setRegistrations((prev) => [created, ...prev]);
        toast.success(`Registered! Hall Ticket No: ${created.hallTicketNo}`);
        setShowWalkInModal(false);
        setWalkInForm({
          studentName: '',
          fatherName: '',
          phone: '',
          schoolName: '',
          classStudying: 'Class 6',
          medium: 'English',
          village: '',
          paymentMethod: 'CASH',
          utrNumber: '',
          seatOrRoom: '',
        });
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to register walk-in student');
    } finally {
      setSavingWalkIn(false);
    }
  };

  const handleSaveMarksAndRanks = async () => {
    setSavingMarks(true);
    const toastId = toast.loading('Saving marks & calculating class ranks...');
    try {
      const entries = filteredRegistrations.map((r) => {
        const raw = marksDraft[r.id];
        const parsed = raw !== undefined && raw !== '' ? Number(raw) : null;
        return {
          id: r.id,
          marksObtained: parsed !== null && !isNaN(parsed) ? parsed : null,
        };
      });

      const res: any = await api.post('/api/talent-test/registrations/bulk-marks', {
        entries,
        maxMarks: Number(maxMarksInput) || 100,
      });

      if (Array.isArray(res.data)) {
        setRegistrations(res.data);
      } else {
        await fetchAll();
      }
      toast.success('Marks saved and Class Ranks updated!', { id: toastId });
    } catch {
      toast.error('Failed to save marks', { id: toastId });
    } finally {
      setSavingMarks(false);
    }
  };

  const handleConfigAssetUpload = async (file: File, field: 'qrCodeUrl' | 'posterUrl') => {
    setUploadingAsset(field);
    const toastId = toast.loading('Uploading image...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res: any = await api.post('/api/uploads/share', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.url || res.data?.data?.url;
      if (!url) throw new Error('No URL returned');
      setSettingsForm((prev) => ({ ...prev, [field]: url }));
      toast.success('Image uploaded! Click Save Settings to apply.', { id: toastId });
    } catch {
      toast.error('Failed to upload image', { id: toastId });
    } finally {
      setUploadingAsset(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const res: any = await api.put('/api/talent-test/config', settingsForm);
      if (res.data) {
        setConfig((prev) => ({ ...prev, ...res.data }));
      }
      toast.success('Talent Test settings updated!');
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setSavingConfig(false);
    }
  };

  const exportExcel = async (includeMarks = false) => {
    if (filteredRegistrations.length === 0) {
      toast.error('No records to export');
      return;
    }
    try {
      const XLSX = await import('xlsx');
      const headers = includeMarks
        ? [
            'Rank',
            'Hall Ticket No',
            'Student Name',
            'Father Name',
            'Mobile',
            'Class',
            'School Name',
            'Marks Obtained',
            'Max Marks',
          ]
        : [
            'S.No',
            'Hall Ticket No',
            'Student Name',
            'Father Name',
            'Mobile',
            'Class',
            'Medium',
            'School Name',
            'Village',
            'Fee (Rs)',
            'Payment Mode',
            'UTR No',
            'Payment Status',
            'Source',
            'Registered On',
          ];

      const rows = filteredRegistrations.map((r, i) =>
        includeMarks
          ? [
              r.rank || '-',
              r.hallTicketNo,
              r.studentName,
              r.fatherName,
              r.phone,
              r.classStudying,
              r.schoolName,
              r.marksObtained ?? '-',
              r.maxMarks ?? 100,
            ]
          : [
              i + 1,
              r.hallTicketNo,
              r.studentName,
              r.fatherName,
              r.phone,
              r.classStudying,
              r.medium || 'English',
              r.schoolName,
              r.village || '-',
              r.feeAmount ?? 0,
              r.paymentMethod || 'UPI',
              r.utrNumber || '-',
              r.paymentStatus || '-',
              r.registeredSource || 'WEBSITE',
              r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '-',
            ]
      );

      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, includeMarks ? 'Merit List' : 'Registrations');
      XLSX.writeFile(
        wb,
        includeMarks ? 'Ramanujan_Talent_Test_Merit_List.xlsx' : 'Ramanujan_Talent_Test_Registrations.xlsx'
      );
      toast.success('Excel exported!');
    } catch {
      toast.error('Failed to export Excel');
    }
  };

  const exportMeritListPDF = async () => {
    const ranked = filteredRegistrations
      .filter((r) => r.marksObtained !== null && r.marksObtained !== undefined)
      .sort((a, b) => (b.marksObtained || 0) - (a.marksObtained || 0));

    if (ranked.length === 0) {
      toast.error('Enter marks first to export Merit List PDF');
      return;
    }

    const jspdfModule: any = await import('jspdf');
    const jsPDF = jspdfModule.jsPDF || jspdfModule.default || jspdfModule;
    const autoTableModule: any = await import('jspdf-autotable');
    const autoTable = autoTableModule.default || autoTableModule;

    const doc = new jsPDF('p', 'mm', 'a4');
    doc.setFontSize(16);
    doc.setTextColor(79, 70, 229);
    doc.setFont('helvetica', 'bold');
    doc.text(school.schoolName || 'SRI VENKATESWARA JY SCHOOL', 105, 14, { align: 'center' });
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text(`${config.title || 'SRINIVASA RAMANUJAN TALENT TEST'} — MERIT RANK LIST`, 105, 21, {
      align: 'center',
    });

    autoTable(doc, {
      head: [['Rank', 'Hall Ticket', 'Student Name', 'Class', 'School Name', 'Marks']],
      body: ranked.map((r) => [
        r.rank ? `#${r.rank}` : '-',
        r.hallTicketNo,
        r.studentName,
        r.classStudying,
        r.schoolName,
        `${r.marksObtained} / ${r.maxMarks || 100}`,
      ]),
      startY: 28,
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 2 },
      headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255], fontStyle: 'bold' },
    });

    doc.save('Ramanujan_Talent_Test_Merit_List.pdf');
    toast.success('Merit List PDF downloaded!');
  };

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Srinivasa Ramanujan Talent Test"
        icon={<Award className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black border ${
                config.isRegistrationOpen !== false
                  ? 'bg-emerald-500/20 text-emerald-100 border-emerald-300/40'
                  : 'bg-amber-500/20 text-amber-100 border-amber-300/40'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  config.isRegistrationOpen !== false ? 'bg-emerald-300 animate-pulse' : 'bg-amber-300'
                }`}
              />
              {config.isRegistrationOpen !== false ? 'Portal Open' : 'Portal Closed'}
            </span>
            <button
              type="button"
              onClick={fetchAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold transition-all cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="max-w-[1600px] mx-auto p-4 md:p-5 space-y-4">
        {/* ── Executive Command & Public Share Card ── */}
        <div className="relative overflow-hidden bg-white rounded-[20px] border border-indigo-200/80 shadow-[0_10px_30px_-10px_rgba(79,70,229,0.12)]">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#10B981]" />
          <div className="p-4 md:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="space-y-2.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                    config.isRegistrationOpen !== false
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      config.isRegistrationOpen !== false ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                    }`}
                  />
                  {config.isRegistrationOpen !== false ? 'Registrations Open' : 'Registrations Closed'}
                </span>
                {config.examDate && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70 text-[10.5px] font-extrabold">
                    <Calendar className="w-3 h-3" />
                    {config.examDate}
                  </span>
                )}
                {config.examTime && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200/70 text-[10.5px] font-extrabold">
                    <Clock className="w-3 h-3" />
                    {config.examTime}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/70 text-[10.5px] font-black">
                  Fee: {Number(config.registrationFee ?? 50) > 0 ? `₹${config.registrationFee ?? 50}` : 'FREE'}
                </span>
              </div>

              {/* Clean Integrated URL Pill Strip */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-xl bg-[#F6F8FF] border border-indigo-200/80 max-w-full">
                  <Globe className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <code className="text-[11.5px] sm:text-xs font-extrabold text-indigo-800 select-all truncate">
                    {publicUrl}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyPublicLink}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-600 text-slate-700 hover:text-white border border-indigo-100 text-[11px] font-bold shadow-2xs transition-all cursor-pointer shrink-0"
                  >
                    {copiedLink ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                  </button>
                  <a
                    href={publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shadow-2xs transition-all shrink-0"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Open Form</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Action Pills */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePublishToWebsite}
                disabled={publishingLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#6D28D9] hover:opacity-95 text-white text-xs font-extrabold shadow-sm transition-all active:scale-95 cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                {publishingLink ? 'Publishing...' : 'Publish to Website Menu'}
              </button>
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-extrabold transition-all cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-amber-700" />
                Registration QR
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `*${config.title || 'Srinivasa Ramanujan Talent Test'}*\nApply Online & Download Hall Ticket:\n${publicUrl}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-xs transition-all"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Share on WhatsApp
              </a>
            </div>
          </div>
        </div>

        {/* ── 4 Executive Pastel KPI Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white rounded-[18px] p-4 border border-indigo-100 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase tracking-wider">
                Total Registered
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1.5 tabular-nums leading-none">
                {stats.total}
              </h3>
              <p className="text-[11px] font-semibold text-slate-500 mt-1.5 flex items-center gap-1">
                <Globe className="w-3 h-3 text-indigo-500" />
                <span>{stats.websiteCount} via Public Website</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-indigo-100 border border-indigo-200/70 text-indigo-700 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div
            onClick={() => {
              setActiveTab('REGISTRATIONS');
              setPaymentStatusFilter('PENDING_VERIFICATION');
            }}
            className="bg-white rounded-[18px] p-4 border border-amber-200/80 shadow-xs hover:shadow-md hover:border-amber-300 hover:-translate-y-0.5 transition-all flex items-center justify-between gap-3 cursor-pointer"
          >
            <div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[10px] font-black uppercase tracking-wider">
                Pending Payment Check
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1.5 tabular-nums leading-none">
                {stats.pending}
              </h3>
              <p className="text-[11px] font-bold text-amber-700 mt-1.5">Tap to verify screenshots →</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200/80 text-amber-700 flex items-center justify-center shrink-0">
              <Eye className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-[18px] p-4 border border-emerald-200/80 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase tracking-wider">
                Verified &amp; Fees
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1.5 tabular-nums leading-none">
                ₹{stats.totalFeesCollected.toLocaleString('en-IN')}
              </h3>
              <p className="text-[11px] font-semibold text-emerald-700 mt-1.5 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{stats.verified} verified entries</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100 border border-emerald-200/80 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div
            onClick={() => setActiveTab('MARKS')}
            className="bg-white rounded-[18px] p-4 border border-sky-200/80 shadow-xs hover:shadow-md hover:border-sky-300 hover:-translate-y-0.5 transition-all flex items-center justify-between gap-3 cursor-pointer"
          >
            <div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 text-[10px] font-black uppercase tracking-wider">
                Marks Entered
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1.5 tabular-nums leading-none">
                {stats.marksEntered}
              </h3>
              <p className="text-[11px] font-semibold text-slate-500 mt-1.5">
                Out of <strong className="text-slate-700">{stats.total}</strong> candidates
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-50 to-sky-100 border border-sky-200/80 text-sky-700 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* ── Navigation Sub-Tabs & Action Toolbar ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-2xl bg-white p-1.5 border border-indigo-100 shadow-xs gap-1">
            {(
              [
                { id: 'REGISTRATIONS', label: 'Registrations & Hall Tickets', count: stats.total, icon: Users },
                { id: 'MARKS', label: 'Marks & Merit Ranks', count: stats.marksEntered, icon: Award },
                { id: 'SETTINGS', label: 'Test Settings & UPI QR', icon: Settings },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#4F46E5] to-[#6D28D9] text-white shadow-sm'
                      : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                  {'count' in t && typeof t.count === 'number' && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-700'
                      }`}
                    >
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeTab === 'REGISTRATIONS' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowWalkInModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#6D28D9] hover:opacity-95 text-white text-xs font-black shadow-sm transition-all active:scale-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Walk-in Student
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!filteredRegistrations.length) return toast.error('No records to print');
                  downloadHallTicketsPDF(filteredRegistrations, config, school);
                  toast.success('Bulk Hall Tickets PDF generated!');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-extrabold shadow-2xs transition-all cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Bulk Hall Tickets PDF
              </button>
              <button
                type="button"
                onClick={() => exportExcel(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold shadow-2xs transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Export Excel
              </button>
            </div>
          )}
        </div>

        {/* ── TAB 1: REGISTRATIONS LIST ── */}
        {activeTab === 'REGISTRATIONS' && (
          <div className="bg-white rounded-[20px] border border-indigo-100/90 shadow-[0_12px_32px_-8px_rgba(79,70,229,0.09)] overflow-hidden">
            {/* Search, Quick Filter Pills & Class Selector */}
            <div className="p-3.5 sm:p-4 border-b border-indigo-100/80 bg-[#FAF9FF] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
                <div className="relative flex-1 min-w-[220px] max-w-md">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search Hall Ticket No, student, father, phone, or school..."
                    className="w-full pl-9 pr-3 py-2 bg-white border border-indigo-100 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400 shadow-2xs"
                  />
                </div>

                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="px-3 py-2 bg-white border border-indigo-100 rounded-xl text-xs font-bold text-slate-700 cursor-pointer outline-none focus:border-indigo-400 shadow-2xs"
                >
                  <option value="ALL">All Classes</option>
                  {CLASS_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'ALL', label: 'All', count: stats.total },
                  { key: 'PENDING_VERIFICATION', label: 'Pending', count: stats.pending },
                  { key: 'VERIFIED', label: 'Verified', count: stats.verified },
                  {
                    key: 'REJECTED',
                    label: 'Rejected',
                    count: registrations.filter((r) => r.paymentStatus === 'REJECTED').length,
                  },
                ].map((f) => {
                  const active = paymentStatusFilter === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setPaymentStatusFilter(f.key)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-white text-slate-600 border border-indigo-100 hover:bg-indigo-50/70'
                      }`}
                    >
                      <span>{f.label}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-black tabular-nums ${
                          active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {f.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {loading ? (
              <div className="p-14 text-center space-y-2">
                <RefreshCw className="w-7 h-7 text-indigo-500 animate-spin mx-auto" />
                <p className="text-xs font-bold text-slate-500">Loading Talent Test registrations...</p>
              </div>
            ) : filteredRegistrations.length === 0 ? (
              <div className="p-14 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto">
                  <Users className="w-6 h-6" />
                </div>
                <h3 className="text-base font-black text-slate-800">No Matching Registrations</h3>
                <p className="text-xs font-medium text-slate-500 max-w-md mx-auto">
                  Share the public link above on WhatsApp or Website — every student who registers appears here immediately, or click Add Walk-in Student.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gradient-to-r from-[#5B21B6] via-[#4F46E5] to-[#4338CA] text-white font-black uppercase tracking-wider text-[10.5px]">
                      <th className="px-3.5 py-3 text-center w-12 border-r border-white/15">#</th>
                      <th className="px-4 py-3 border-r border-white/15">Hall Ticket / Source</th>
                      <th className="px-4 py-3 border-r border-white/15">Student &amp; Parent</th>
                      <th className="px-4 py-3 border-r border-white/15">Class &amp; School</th>
                      <th className="px-4 py-3 border-r border-white/15">Payment &amp; Proof</th>
                      <th className="px-4 py-3 border-r border-white/15">Room / Seat</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRegistrations.map((reg, idx) => (
                      <tr
                        key={reg.id}
                        className={`even:bg-[#FAF9FF] hover:bg-indigo-50/40 transition-colors bg-white ${
                          idx === filteredRegistrations.length - 1 ? '' : 'border-b border-[#EAE7F6]'
                        }`}
                      >
                        <td className="px-3.5 py-3 text-center font-bold text-slate-400 border-r border-[#EAE7F6]">
                          {idx + 1}
                        </td>

                        <td className="px-4 py-3 border-r border-[#EAE7F6] whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#EFEAFE] text-[#5B21B6] border border-[#DDD6FE] font-black font-mono text-[11.5px]">
                            {reg.hallTicketNo}
                          </span>
                          <div className="flex items-center gap-1.5 mt-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                                reg.registeredSource === 'WEBSITE'
                                  ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                  : 'bg-slate-100 text-slate-700 border border-slate-200'
                              }`}
                            >
                              <Globe className="w-2.5 h-2.5" />
                              {reg.registeredSource === 'WEBSITE' ? 'Website' : 'Office Desk'}
                            </span>
                            {reg.createdAt && (
                              <span className="text-[10px] font-semibold text-slate-400">
                                {new Date(reg.createdAt).toLocaleDateString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                })}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3 border-r border-[#EAE7F6]">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6366F1] to-[#5B21B6] text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                              {reg.studentName.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="font-extrabold text-slate-900 text-[13px] leading-tight">
                                {reg.studentName}
                              </div>
                              <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
                                F: {reg.fatherName}
                              </div>
                              <a
                                href={`tel:${reg.phone}`}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline mt-0.5 tabular-nums"
                              >
                                <Phone className="w-3 h-3" />
                                {reg.phone}
                              </a>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 border-r border-[#EAE7F6]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 font-extrabold border border-indigo-200/80 text-[11px]">
                              {reg.classStudying}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-bold text-[10px]">
                              {reg.medium || 'English'}
                            </span>
                          </div>
                          <div className="font-bold text-slate-800 mt-1 text-[11.5px]">{reg.schoolName}</div>
                          {reg.village && (
                            <div className="text-[10.5px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-2.5 h-2.5 text-slate-400" />
                              {reg.village}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3 border-r border-[#EAE7F6] space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-black text-slate-900 text-xs">
                              ₹{reg.feeAmount ?? 0}
                            </span>
                            <span className="text-[10.5px] font-bold text-slate-500">({reg.paymentMethod})</span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black border ${
                                reg.paymentStatus === 'VERIFIED'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : reg.paymentStatus === 'REJECTED'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  reg.paymentStatus === 'VERIFIED'
                                    ? 'bg-emerald-500'
                                    : reg.paymentStatus === 'REJECTED'
                                      ? 'bg-rose-500'
                                      : 'bg-amber-500'
                                }`}
                              />
                              {reg.paymentStatus === 'VERIFIED'
                                ? 'Verified'
                                : reg.paymentStatus === 'REJECTED'
                                  ? 'Rejected'
                                  : 'Pending Check'}
                            </span>
                          </div>
                          {reg.utrNumber && (
                            <div className="text-[10px] font-mono font-semibold text-slate-500">
                              UTR: {reg.utrNumber}
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-1.5">
                            {reg.paymentScreenshotUrl && (
                              <button
                                type="button"
                                onClick={() => setPreviewScreenshot(reg)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 text-[10.5px] font-bold cursor-pointer transition"
                              >
                                <Eye className="w-3 h-3" />
                                Screenshot
                              </button>
                            )}
                            {reg.paymentStatus !== 'VERIFIED' && (
                              <button
                                type="button"
                                onClick={() => handleVerifyPayment(reg, 'VERIFIED')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold cursor-pointer shadow-2xs transition"
                              >
                                <Check className="w-3 h-3" />
                                Verify
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3 border-r border-[#EAE7F6]">
                          <input
                            type="text"
                            defaultValue={reg.seatOrRoom || ''}
                            onBlur={(e) => {
                              if (e.target.value.trim() !== (reg.seatOrRoom || '')) {
                                handleUpdateRoom(reg, e.target.value.trim());
                              }
                            }}
                            placeholder="Room / Seat"
                            className="w-28 px-2.5 py-1.5 bg-[#FAF9FF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-400 transition"
                          />
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => downloadHallTicketsPDF([reg], config, school)}
                              className="p-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white border border-indigo-200 transition-all cursor-pointer"
                              title="Download Hall Ticket PDF"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <a
                              href={`https://wa.me/${
                                reg.phone.replace(/\D/g, '').length === 10
                                  ? `91${reg.phone.replace(/\D/g, '')}`
                                  : reg.phone.replace(/\D/g, '')
                              }?text=${encodeURIComponent(
                                `Dear Parent, *${reg.studentName}* is registered for *${
                                  config.title || 'Srinivasa Ramanujan Talent Test'
                                }*.\nHall Ticket No: *${reg.hallTicketNo}*\nExam Date: ${
                                  config.examDate || '-'
                                }\nDownload Hall Ticket: ${publicUrl}`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 transition-all"
                              title="Send Hall Ticket on WhatsApp"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleDeleteRegistration(reg)}
                              className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white border border-rose-200 transition-all cursor-pointer"
                              title="Delete Registration"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: MARKS & MERIT RANK LIST ── */}
        {activeTab === 'MARKS' && (
          <div className="bg-white rounded-[20px] border border-indigo-100/90 shadow-[0_12px_32px_-8px_rgba(79,70,229,0.09)] overflow-hidden">
            <div className="p-3.5 sm:p-4 border-b border-indigo-100/80 bg-[#FAF9FF] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="px-3 py-2 bg-white border border-indigo-100 rounded-xl text-xs font-bold text-slate-700 cursor-pointer outline-none focus:border-indigo-400"
                >
                  <option value="ALL">All Classes</option>
                  {CLASS_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2 bg-white border border-indigo-100 rounded-xl px-3 py-1.5">
                  <span className="text-xs font-bold text-slate-500">Max Marks:</span>
                  <input
                    type="number"
                    value={maxMarksInput}
                    onChange={(e) => setMaxMarksInput(e.target.value)}
                    className="w-16 text-xs font-black text-indigo-700 outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={exportMeritListPDF}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 text-xs font-extrabold cursor-pointer transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Merit List PDF
                </button>
                <button
                  type="button"
                  onClick={() => exportExcel(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-extrabold cursor-pointer transition"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Merit Excel
                </button>
                <button
                  type="button"
                  onClick={handleSaveMarksAndRanks}
                  disabled={savingMarks}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#6D28D9] hover:opacity-95 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60 transition"
                >
                  <Award className="w-3.5 h-3.5" />
                  {savingMarks ? 'Calculating...' : 'Save Marks & Compute Ranks'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gradient-to-r from-[#5B21B6] via-[#4F46E5] to-[#4338CA] text-white font-black uppercase tracking-wider text-[10.5px]">
                    <th className="px-4 py-3 text-center w-24 border-r border-white/15">Class Rank</th>
                    <th className="px-4 py-3 border-r border-white/15">Hall Ticket No</th>
                    <th className="px-4 py-3 border-r border-white/15">Student &amp; School</th>
                    <th className="px-4 py-3 border-r border-white/15">Class</th>
                    <th className="px-4 py-3 w-44">Marks Obtained</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRegistrations.map((reg, idx) => (
                    <tr
                      key={reg.id}
                      className={`even:bg-[#FAF9FF] hover:bg-indigo-50/35 transition-colors bg-white ${
                        idx === filteredRegistrations.length - 1 ? '' : 'border-b border-[#EAE7F6]'
                      }`}
                    >
                      <td className="px-4 py-3 text-center border-r border-[#EAE7F6]">
                        {reg.rank ? (
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full font-black text-xs ${
                              reg.rank === 1
                                ? 'bg-amber-100 text-amber-800 border border-amber-300 shadow-2xs'
                                : reg.rank === 2
                                  ? 'bg-slate-100 text-slate-800 border border-slate-300'
                                  : reg.rank === 3
                                    ? 'bg-orange-100 text-orange-800 border border-orange-300'
                                    : 'bg-indigo-50 text-indigo-700'
                            }`}
                          >
                            #{reg.rank}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-bold">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-[#5B21B6] border-r border-[#EAE7F6]">
                        {reg.hallTicketNo}
                      </td>
                      <td className="px-4 py-3 border-r border-[#EAE7F6]">
                        <div className="font-extrabold text-slate-900">{reg.studentName}</div>
                        <div className="text-[11px] text-slate-500">{reg.schoolName}</div>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-700 border-r border-[#EAE7F6]">
                        {reg.classStudying}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          step="0.5"
                          value={marksDraft[reg.id] ?? ''}
                          onChange={(e) =>
                            setMarksDraft((prev) => ({ ...prev, [reg.id]: e.target.value }))
                          }
                          placeholder={`Out of ${maxMarksInput}`}
                          className="w-32 px-3 py-1.5 bg-[#FAF9FF] border border-indigo-100 rounded-xl text-xs font-black text-slate-900 focus:bg-white focus:border-indigo-500 outline-none"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── TAB 3: TEST SETTINGS & UPI QR / POSTER ── */}
        {activeTab === 'SETTINGS' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white rounded-[20px] border border-indigo-100/90 shadow-[0_12px_32px_-8px_rgba(79,70,229,0.09)] p-5 md:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Exam Configuration, Payment QR &amp; Website Poster
                </h3>
                <p className="text-xs font-medium text-slate-500 mt-0.5">
                  Changes here immediately update both the Website Registration Page and Hall Tickets.
                </p>
              </div>
              <label className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.isRegistrationOpen !== false}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, isRegistrationOpen: e.target.checked }))
                  }
                  className="w-4 h-4 accent-emerald-600"
                />
                <span className="text-xs font-black text-emerald-900">Website Registrations Open</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Exam Title</label>
                <input
                  type="text"
                  value={settingsForm.title || ''}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Subtitle / Tagline</label>
                <input
                  type="text"
                  value={settingsForm.subtitle || ''}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, subtitle: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Academic Year</label>
                <input
                  type="text"
                  value={settingsForm.academicYear || ''}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, academicYear: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Exam Date</label>
                <input
                  type="text"
                  value={settingsForm.examDate || ''}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, examDate: e.target.value }))}
                  placeholder="e.g. 22 Dec 2026"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Exam Time</label>
                <input
                  type="text"
                  value={settingsForm.examTime || ''}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, examTime: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Reporting Time</label>
                <input
                  type="text"
                  value={settingsForm.reportingTime || ''}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, reportingTime: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Registration Fee (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={settingsForm.registrationFee ?? 50}
                  onChange={(e) =>
                    setSettingsForm((p) => ({
                      ...p,
                      registrationFee: parseInt(e.target.value, 10) || 0,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-emerald-700 outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">UPI ID (for Payments)</label>
                <input
                  type="text"
                  value={settingsForm.upiId || ''}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, upiId: e.target.value }))}
                  placeholder="Leave blank to use School Default UPI"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Hall Ticket Prefix</label>
                <input
                  type="text"
                  value={settingsForm.hallTicketPrefix || 'SRMT-2026-'}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, hallTicketPrefix: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold font-mono outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Eligible Classes</label>
                <input
                  type="text"
                  value={settingsForm.eligibleClasses || ''}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, eligibleClasses: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Helpdesk Phone</label>
                <input
                  type="text"
                  value={settingsForm.contactPhone || ''}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, contactPhone: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Exam Venue</label>
                <input
                  type="text"
                  value={settingsForm.venue || ''}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, venue: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div className="md:col-span-2 lg:col-span-3">
                <label className="block text-[11px] font-black text-indigo-700 uppercase mb-1">
                  Public Website Domain URL (for Shareable Link)
                </label>
                <input
                  type="url"
                  value={settingsForm.publicWebsiteUrl || 'https://jyschool.vercel.app'}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, publicWebsiteUrl: e.target.value }))}
                  placeholder="https://jyschool.vercel.app"
                  className="w-full px-3.5 py-2.5 bg-indigo-50/40 border border-indigo-200 rounded-xl text-sm font-bold text-indigo-900 outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                  Prizes / Scholarship Banner
                </label>
                <textarea
                  rows={2}
                  value={settingsForm.prizesInfo || ''}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, prizesInfo: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                  Hall Ticket Instructions
                </label>
                <textarea
                  rows={2}
                  value={settingsForm.instructions || ''}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, instructions: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Custom UPI QR & Poster Upload */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-[#FAF9FF] border border-indigo-100 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-black text-slate-800 uppercase">Custom UPI QR Image (Optional)</h4>
                  <p className="text-[11px] text-slate-500">Leave blank to auto-generate dynamic UPI QR from UPI ID.</p>
                </div>
                <input
                  type="file"
                  ref={qrInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleConfigAssetUpload(f, 'qrCodeUrl');
                  }}
                />
                <div className="flex items-center gap-2 shrink-0">
                  {settingsForm.qrCodeUrl && (
                    <button
                      type="button"
                      onClick={() => setSettingsForm((p) => ({ ...p, qrCodeUrl: '' }))}
                      className="text-xs font-bold text-rose-600 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => qrInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingAsset === 'qrCodeUrl' ? 'Uploading...' : 'Upload QR'}
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF9FF] border border-indigo-100 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-black text-slate-800 uppercase">Exam Poster Banner (Optional)</h4>
                  <p className="text-[11px] text-slate-500">Displayed at top of Public Website registration page.</p>
                </div>
                <input
                  type="file"
                  ref={posterInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleConfigAssetUpload(f, 'posterUrl');
                  }}
                />
                <div className="flex items-center gap-2 shrink-0">
                  {settingsForm.posterUrl && (
                    <button
                      type="button"
                      onClick={() => setSettingsForm((p) => ({ ...p, posterUrl: '' }))}
                      className="text-xs font-bold text-rose-600 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => posterInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingAsset === 'posterUrl' ? 'Uploading...' : 'Upload Poster'}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingConfig}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#6D28D9] hover:opacity-95 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60"
              >
                {savingConfig ? 'Saving Settings...' : 'Save Talent Test Settings'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ── MODAL 1: PAYMENT SCREENSHOT REVIEW ── */}
      {previewScreenshot && (
        <div className="fixed inset-0 z-50 bg-slate-600/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-[#FAF9FF]">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Payment Proof — {previewScreenshot.hallTicketNo}
                </h3>
                <p className="text-xs font-semibold text-slate-500">
                  {previewScreenshot.studentName} · ₹{previewScreenshot.feeAmount} ({previewScreenshot.paymentMethod})
                  {previewScreenshot.utrNumber ? ` · UTR: ${previewScreenshot.utrNumber}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewScreenshot(null)}
                className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 bg-slate-50 flex items-center justify-center max-h-[60vh] overflow-auto">
              <img
                src={resolveFileUrl(previewScreenshot.paymentScreenshotUrl)}
                alt="Payment Screenshot"
                className="max-h-[52vh] object-contain rounded-2xl border border-slate-200 bg-white"
              />
            </div>
            <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-white">
              <button
                type="button"
                onClick={() => handleVerifyPayment(previewScreenshot, 'REJECTED')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                Reject
              </button>
              <button
                type="button"
                onClick={() => handleVerifyPayment(previewScreenshot, 'VERIFIED')}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer shadow-xs"
              >
                <CheckCircle2 className="w-4 h-4" />
                Verify Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: REGISTRATION QR CODE ── */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-slate-600/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-sm w-full p-6 text-center space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">Scan to Register</h3>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs font-medium text-slate-500">
              Print this QR code on pamphlets &amp; banners for direct student registration.
            </p>
            <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-200 inline-block">
              <img src={qrShareImageUrl} alt="Registration QR" className="w-56 h-56 rounded-xl bg-white p-2" />
            </div>
            <div className="text-xs font-mono font-bold text-indigo-700 break-all">{publicUrl}</div>
            <button
              type="button"
              onClick={handleCopyPublicLink}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#6D28D9] text-white text-xs font-black cursor-pointer shadow-sm"
            >
              Copy Public Registration Link
            </button>
          </div>
        </div>
      )}

      {/* ── MODAL 3: WALK-IN STUDENT ENTRY ── */}
      {showWalkInModal && (
        <div className="fixed inset-0 z-50 bg-slate-600/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-indigo-100 flex items-center justify-between bg-[#FAF9FF]">
              <h3 className="text-base font-black text-slate-900">Add Walk-in / Office Registration</h3>
              <button
                type="button"
                onClick={() => setShowWalkInModal(false)}
                className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateWalkIn} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Student Name *</label>
                  <input
                    type="text"
                    required
                    value={walkInForm.studentName}
                    onChange={(e) => setWalkInForm((p) => ({ ...p, studentName: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Father Name *</label>
                  <input
                    type="text"
                    required
                    value={walkInForm.fatherName}
                    onChange={(e) => setWalkInForm((p) => ({ ...p, fatherName: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={walkInForm.phone}
                    onChange={(e) => setWalkInForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">School Name *</label>
                  <input
                    type="text"
                    required
                    value={walkInForm.schoolName}
                    onChange={(e) => setWalkInForm((p) => ({ ...p, schoolName: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Class</label>
                  <select
                    value={walkInForm.classStudying}
                    onChange={(e) => setWalkInForm((p) => ({ ...p, classStudying: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    {CLASS_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Village / Town</label>
                  <input
                    type="text"
                    value={walkInForm.village}
                    onChange={(e) => setWalkInForm((p) => ({ ...p, village: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Payment Mode</label>
                  <select
                    value={walkInForm.paymentMethod}
                    onChange={(e) => setWalkInForm((p) => ({ ...p, paymentMethod: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="CASH">Cash (Paid at Office)</option>
                    <option value="UPI">UPI</option>
                    <option value="FREE">Free / Exempt</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Room / Seat (Optional)</label>
                  <input
                    type="text"
                    value={walkInForm.seatOrRoom}
                    onChange={(e) => setWalkInForm((p) => ({ ...p, seatOrRoom: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWalkInModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingWalkIn}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {savingWalkIn ? 'Registering...' : 'Register & Generate Hall Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RamanujanTalentTestPage;
