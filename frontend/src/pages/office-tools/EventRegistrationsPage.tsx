import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileDown,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Layers,
  MapPin,
  MessageCircle,
  PenTool,
  Phone,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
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
import { PaymentProofLightboxModal } from './PaymentProofLightboxModal';
import {
  buildActiveFilterSummary,
  buildRegistrationFacets,
  exportClassWiseCandidateListPDF,
  exportStructuredRegisterPDF,
  filterAndSortRegistrations,
  GROUP_MODE_LABELS,
  groupRegistrationsByMode,
  printStructuredRegisterA4,
  SORT_FIELD_LABELS,
  type RegistrationGroupMode,
  type RegistrationSortField,
} from './talentTestFilterSort';
import { SCHOOL_NAME, SCHOOL_SHORT_NAME, getSchoolBranding } from '../../config/branding';
import { getPhotoUrl } from '../../utils/photo';

const AVATAR_TONES = [
  'from-indigo-500 to-violet-600',
  'from-emerald-500 to-teal-600',
  'from-sky-500 to-blue-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
];

const toTitleCase = (str?: string | null, fallback = 'Hall Ticket') => {
  const s = (str || '').trim();
  if (!s) return fallback;
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
};

const resolveFileUrl = (url?: string | null) => {
  if (!url) return '';
  if (url === 'ramanujan-tribute.svg') {
    return 'https://upload.wikimedia.org/wikipedia/commons/c/c1/Srinivasa_Ramanujan_-_OPC_-_1.jpg';
  }
  if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  return getPhotoUrl(url) || '';
};

// The API now streams registration photos/proofs from a cacheable endpoint
// (`/registration-image/:id`) instead of inlining base64 blobs. For small
// thumbnails we append a width so the server returns a downscaled image
// (a few KB) rather than the full-size upload.
const resolveThumbUrl = (url?: string | null, width = 96) => {
  const resolved = resolveFileUrl(url);
  if (!resolved || !resolved.includes('/registration-image/')) return resolved;
  return `${resolved}${resolved.includes('?') ? '&' : '?'}w=${width}`;
};

export const EventRegistrationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialEventId = searchParams.get('eventId') || '1';
  const initialFilter = searchParams.get('filter') || 'ALL';

  const [events, setEvents] = useState<TalentTestConfigData[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(initialEventId);
  const [config, setConfig] = useState<TalentTestConfigData>({
    id: initialEventId,
    title: 'Event Registrations',
    examDate: '',
    examTime: '',
    venue: '',
    registrationFee: 0,
    isFreeEvent: true,
    classOptions: [],
    isRegistrationOpen: true,
  });
  const [school, setSchool] = useState<SchoolBrandingInfo>(() => {
    const b = getSchoolBranding();
    return {
      schoolName: b.schoolName,
      address: b.address,
    };
  });
  const [registrations, setRegistrations] = useState<TalentTestRegistrationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [villageFilter, setVillageFilter] = useState('ALL');
  const [teacherFilter, setTeacherFilter] = useState('ALL');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState(initialFilter);
  const [sortBy, setSortBy] = useState<RegistrationSortField>('LATEST');
  const [groupBy, setGroupBy] = useState<RegistrationGroupMode>('NONE');
  const PAGE_SIZE = 50;
  const [currentPage, setCurrentPage] = useState(1);
  const [proofModalReg, setProofModalReg] = useState<TalentTestRegistrationData | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [showClassPdfModal, setShowClassPdfModal] = useState(false);
  const [classPdfTarget, setClassPdfTarget] = useState('ALL');
  const [signatureUrlInput, setSignatureUrlInput] = useState('');
  const [signatureLabelInput, setSignatureLabelInput] = useState('Exam Convenor');
  const [uploadingSig, setUploadingSig] = useState(false);
  const [savingSig, setSavingSig] = useState(false);
  const [editingReg, setEditingReg] = useState<TalentTestRegistrationData | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    studentName: '',
    fatherName: '',
    motherName: '',
    phone: '',
    alternatePhone: '',
    dob: '',
    gender: 'MALE',
    classStudying: '',
    medium: 'English',
    schoolName: '',
    village: '',
    referenceTeacher: '',
    paymentMethod: 'UPI',
    paymentStatus: 'PENDING_VERIFICATION',
    utrNumber: '',
    remarks: '',
  });

  const loadData = async (eventIdToLoad: string) => {
    setLoading(true);
    try {
      const [evRes, regRes]: any[] = await Promise.all([
        api.get('/api/talent-test/events').catch(() => ({ data: [] })),
        api.get(`/api/talent-test/events/${encodeURIComponent(eventIdToLoad)}/registrations`),
      ]);
      const evList: TalentTestConfigData[] = Array.isArray(evRes?.data)
        ? evRes.data
        : evRes?.data?.events || [];
      if (evList.length > 0) setEvents(evList);

      const payload = regRes?.data || {};
      setRegistrations(payload.registrations || []);
      const loadedCfg = payload.event || payload.config;
      if (loadedCfg) setConfig(loadedCfg);
      if (payload.school) setSchool(payload.school);
    } catch {
      toast.error('Failed to load registered candidates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedEventId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEventId]);

  const handleSelectEvent = (evId: string) => {
    setSelectedEventId(evId);
    setSearchParams({ eventId: evId, filter: paymentStatusFilter });
  };

  const passLabel = toTitleCase(config.passTitle, 'Hall Ticket');

  const facets = useMemo(
    () => buildRegistrationFacets(registrations, config.classOptions || []),
    [registrations, config.classOptions]
  );

  const stats = useMemo(() => {
    const total = registrations.length;
    const verified = registrations.filter((r) => r.paymentStatus === 'VERIFIED').length;
    const pending = registrations.filter((r) => r.paymentStatus === 'PENDING_VERIFICATION').length;
    const rejected = registrations.filter((r) => r.paymentStatus === 'REJECTED').length;
    const totalFeesCollected = registrations
      .filter((r) => r.paymentStatus === 'VERIFIED')
      .reduce((acc, r) => acc + Number(r.feeAmount ?? config.registrationFee ?? 0), 0);
    return { total, verified, pending, rejected, totalFeesCollected };
  }, [registrations, config.registrationFee]);

  const filteredRegistrations = useMemo(
    () =>
      filterAndSortRegistrations(registrations, {
        searchTerm,
        classFilter,
        villageFilter,
        teacherFilter,
        paymentStatusFilter,
        sortBy,
      }),
    [registrations, searchTerm, classFilter, villageFilter, teacherFilter, paymentStatusFilter, sortBy]
  );

  const totalPages = useMemo(() => Math.max(1, Math.ceil(filteredRegistrations.length / PAGE_SIZE)), [filteredRegistrations.length]);
  const safePage = Math.min(currentPage, totalPages);
  const pageStartIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedRegistrations = useMemo(
    () => (groupBy === 'NONE' ? filteredRegistrations.slice(pageStartIndex, pageStartIndex + PAGE_SIZE) : filteredRegistrations),
    [filteredRegistrations, groupBy, pageStartIndex]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, classFilter, villageFilter, teacherFilter, paymentStatusFilter, sortBy, groupBy, selectedEventId]);

  const groupedBuckets = useMemo(
    () => groupRegistrationsByMode(paginatedRegistrations, groupBy, Number(config.registrationFee || 0)),
    [paginatedRegistrations, groupBy, config.registrationFee]
  );

  const filterSummaryText = useMemo(
    () =>
      buildActiveFilterSummary(
        {
          searchTerm,
          classFilter,
          villageFilter,
          teacherFilter,
          paymentStatusFilter,
          sortBy,
        },
        groupBy
      ),
    [searchTerm, classFilter, villageFilter, teacherFilter, paymentStatusFilter, sortBy, groupBy]
  );

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    classFilter !== 'ALL' ||
    villageFilter !== 'ALL' ||
    teacherFilter !== 'ALL' ||
    paymentStatusFilter !== 'ALL' ||
    sortBy !== 'LATEST' ||
    groupBy !== 'NONE';

  const resetAllFilters = () => {
    setSearchTerm('');
    setClassFilter('ALL');
    setVillageFilter('ALL');
    setTeacherFilter('ALL');
    setPaymentStatusFilter('ALL');
    setSortBy('LATEST');
    setGroupBy('NONE');
  };

  const handleVerifyPayment = async (regId: string, status: 'VERIFIED' | 'REJECTED') => {
    try {
      await api.put(`/api/talent-test/registrations/${regId}`, {
        paymentStatus: status,
        status: status === 'VERIFIED' ? 'APPROVED' : 'REGISTERED',
      });
      setRegistrations((prev) =>
        prev.map((r) =>
          r.id === regId
            ? {
                ...r,
                paymentStatus: status,
                status: status === 'VERIFIED' ? 'APPROVED' : 'REGISTERED',
              }
            : r
        )
      );
      toast.success(
        status === 'VERIFIED'
          ? `Payment verified! ${passLabel} unlocked.`
          : 'Registration marked as rejected'
      );
      setProofModalReg(null);
    } catch {
      toast.error('Failed to update verification status');
    }
  };

  const openEditModal = (reg: TalentTestRegistrationData) => {
    setEditingReg(reg);
    setEditForm({
      studentName: reg.studentName || '',
      fatherName: reg.fatherName || '',
      motherName: reg.motherName || '',
      phone: reg.phone || '',
      alternatePhone: reg.alternatePhone || '',
      dob: reg.dob || '',
      gender: (reg.gender || 'MALE').toUpperCase(),
      classStudying: reg.classStudying || '',
      medium: reg.medium || 'English',
      schoolName: reg.schoolName || '',
      village: reg.village || '',
      referenceTeacher: reg.referenceTeacher || '',
      paymentMethod: (reg.paymentMethod || 'UPI').toUpperCase(),
      paymentStatus: (reg.paymentStatus || 'PENDING_VERIFICATION').toUpperCase(),
      utrNumber: reg.utrNumber || '',
      remarks: (reg as any).remarks || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReg) return;

    const cleanName = editForm.studentName.trim().toUpperCase();
    const cleanFather = editForm.fatherName.trim().toUpperCase();
    const cleanPhone = editForm.phone.replace(/\D/g, '');

    if (!cleanName || !cleanFather) {
      toast.error('Student Name and Father Name are required');
      return;
    }
    if (cleanPhone.length < 10) {
      toast.error('Please enter a valid 10-digit mobile number');
      return;
    }

    setSavingEdit(true);
    try {
      const payload = {
        studentName: cleanName,
        fatherName: cleanFather,
        motherName: editForm.motherName.trim().toUpperCase() || null,
        phone: cleanPhone.slice(-10),
        alternatePhone: editForm.alternatePhone.trim() || null,
        dob: editForm.dob.trim() || null,
        gender: editForm.gender || null,
        classStudying: editForm.classStudying.trim() || editingReg.classStudying,
        medium: editForm.medium.trim() || 'English',
        schoolName: editForm.schoolName.trim().toUpperCase(),
        village: editForm.village.trim().toUpperCase() || null,
        referenceTeacher: editForm.referenceTeacher.trim().toUpperCase() || null,
        paymentMethod: editForm.paymentMethod,
        paymentStatus: editForm.paymentStatus,
        status: editForm.paymentStatus === 'VERIFIED' ? 'APPROVED' : 'REGISTERED',
        utrNumber: editForm.utrNumber.trim().toUpperCase() || null,
        remarks: editForm.remarks.trim() || null,
      };

      const res = await api.put(`/api/talent-test/registrations/${editingReg.id}`, payload);
      const updated = res.data?.data;

      setRegistrations((prev) =>
        prev.map((r) => (r.id === editingReg.id ? { ...r, ...payload, ...(updated || {}) } : r))
      );
      toast.success(`Updated details for ${cleanName} (${editingReg.hallTicketNo})`);
      setEditingReg(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update candidate details');
    } finally {
      setSavingEdit(false);
    }
  };

  // Isolated A4 Iframe Printer (Prevents blank print pages caused by fixed/overflow layout wrappers)
  const handlePrintRegisterSheet = async () => {
    const sheetEl = document.getElementById('er-printable-register-sheet');
    if (!sheetEl) {
      window.print();
      return;
    }

    const oldIframe = document.getElementById('er-print-iframe');
    if (oldIframe) oldIframe.remove();

    const cloneEl = sheetEl.cloneNode(true) as HTMLElement;
    cloneEl.style.boxShadow = 'none';
    cloneEl.style.border = 'none';
    cloneEl.style.borderRadius = '0';
    cloneEl.style.width = '100%';
    cloneEl.style.margin = '0';

    const toastId = toast.loading('Preparing A4 print preview...');
    const iframe = document.createElement('iframe');
    iframe.id = 'er-print-iframe';
    iframe.style.cssText =
      'position:fixed;top:0;left:0;width:297mm;height:100vh;border:0;opacity:0;pointer-events:none;z-index:-9999;';
    document.body.appendChild(iframe);

    const printDoc = iframe.contentDocument;
    const printWin = iframe.contentWindow;
    if (!printDoc || !printWin) {
      toast.dismiss(toastId);
      iframe.remove();
      window.print();
      return;
    }

    const safeTitle = String(config.title || 'Candidate Registration Register')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const inlineStylesMarkup = Array.from(document.querySelectorAll('style'))
      .map((s) => s.outerHTML)
      .join('\n');
    const stylesheetLinks = Array.from(
      document.querySelectorAll('link[rel="stylesheet"]')
    ) as HTMLLinkElement[];

    printDoc.open();
    printDoc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="color-scheme" content="light" />
  <title>${safeTitle}</title>
  ${inlineStylesMarkup}
  <meta id="er-print-style-anchor" />
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      color: #0f172a !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    #er-printable-register-sheet {
      width: 100% !important;
      max-width: none !important;
      box-shadow: none !important;
      border: 0 !important;
      padding: 0 !important;
    }
    table { page-break-inside: auto; border-collapse: collapse; width: 100%; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    thead { display: table-header-group; }
  </style>
</head>
<body>${cloneEl.outerHTML}</body>
</html>`);
    printDoc.close();

    const waitTimeout = (p: Promise<unknown>, ms: number) =>
      Promise.race([p, new Promise<void>((r) => setTimeout(r, ms))]);

    const anchorEl = printDoc.getElementById('er-print-style-anchor');
    const fallbacks: Array<() => void> = [];
    const linkPromises = stylesheetLinks.map(
      (srcLink) =>
        new Promise<void>((resolve) => {
          const href = srcLink.href || srcLink.getAttribute('href');
          if (!href) {
            resolve();
            return;
          }
          const link = printDoc.createElement('link');
          link.rel = 'stylesheet';
          if (srcLink.crossOrigin) link.crossOrigin = srcLink.crossOrigin;
          let settled = false;
          const finish = () => {
            if (!settled) {
              settled = true;
              resolve();
            }
          };
          const injectFallback = () => {
            if (!link.sheet) {
              try {
                if (srcLink.sheet?.cssRules) {
                  const st = printDoc.createElement('style');
                  st.textContent = Array.from(srcLink.sheet.cssRules)
                    .map((r) => r.cssText)
                    .join('\n');
                  anchorEl?.parentNode?.insertBefore(st, anchorEl);
                }
              } catch {
                // cross-origin ignore
              }
            }
          };
          fallbacks.push(injectFallback);
          link.onload = finish;
          link.onerror = () => {
            injectFallback();
            finish();
          };
          link.href = href;
          anchorEl?.parentNode?.insertBefore(link, anchorEl);
          if (link.sheet) finish();
        })
    );

    await waitTimeout(Promise.all(linkPromises), 5000);
    fallbacks.forEach((fn) => fn());
    if (printDoc.fonts) {
      await waitTimeout(printDoc.fonts.ready.catch(() => {}), 2500);
    }
    await waitTimeout(
      new Promise<void>((resolve) =>
        printWin.requestAnimationFrame(() => printWin.requestAnimationFrame(() => resolve()))
      ),
      250
    );

    toast.dismiss(toastId);
    const cleanup = () => {
      setTimeout(() => iframe.remove(), 300);
    };
    printWin.addEventListener('afterprint', cleanup, { once: true });
    setTimeout(cleanup, 60000);
    printWin.focus();
    printWin.print();
  };

  const openSignatureModal = () => {
    setSignatureUrlInput(config.formConfig?.convenorSignatureUrl || '');
    setSignatureLabelInput(config.formConfig?.convenorSignatureLabel || 'Exam Convenor');
    setShowSignatureModal(true);
  };

  const handleUploadHallTicketSignature = async (file: File) => {
    setUploadingSig(true);
    const toastId = toast.loading('Uploading signature...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res: any = await api.post('/api/uploads/share', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.url || res.data?.data?.url;
      if (!url) throw new Error('Upload failed');
      setSignatureUrlInput(url);
      toast.success('Signature uploaded! Click Save Signature to apply on Hall Tickets.', { id: toastId });
    } catch {
      toast.error('Failed to upload signature image', { id: toastId });
    } finally {
      setUploadingSig(false);
    }
  };

  const handleSaveHallTicketSignature = async () => {
    setSavingSig(true);
    try {
      const nextFormConfig = {
        ...(config.formConfig || {}),
        convenorSignatureUrl: signatureUrlInput,
        convenorSignatureLabel: signatureLabelInput.trim() || 'Exam Convenor',
      };
      const res: any = await api.put(`/api/talent-test/events/${selectedEventId}`, {
        formConfig: nextFormConfig,
      });
      const updated = res.data?.data || res.data || { ...config, formConfig: nextFormConfig };
      setConfig(updated);
      toast.success('Hall Ticket signature updated!');
      setShowSignatureModal(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save signature');
    } finally {
      setSavingSig(false);
    }
  };

  const handleDeleteRegistration = async (reg: TalentTestRegistrationData) => {
    if (!window.confirm(`Delete registration for ${reg.studentName} (${reg.hallTicketNo})?`)) return;
    try {
      await api.delete(`/api/talent-test/registrations/${reg.id}`);
      setRegistrations((prev) => prev.filter((r) => r.id !== reg.id));
      toast.success('Registration deleted');
    } catch {
      toast.error('Failed to delete registration');
    }
  };

  const exportExcel = async () => {
    try {
      const XLSX = await import('xlsx');
      const headers = [
        'S.No',
        `${passLabel} No`,
        'Student Name',
        'Father Name',
        'Mobile',
        'DOB',
        'Class',
        'Medium',
        'School Name',
        'Village',
        'Reference Teacher',
        'Fee Paid (INR)',
        'Method',
        'UTR No',
        'Status',
        'Source',
      ];
      const rows = filteredRegistrations.map((r, i) => [
        i + 1,
        r.hallTicketNo,
        r.studentName,
        r.fatherName,
        r.phone,
        r.dob || '-',
        r.classStudying,
        r.medium || 'English',
        r.schoolName,
        r.village || '-',
        r.referenceTeacher || '-',
        r.feeAmount ?? 0,
        r.paymentMethod || 'UPI',
        r.utrNumber || '-',
        r.paymentStatus || '-',
        r.registeredSource || 'WEBSITE',
      ]);
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Registrations');
      const fileSlug = (config.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');
      XLSX.writeFile(wb, `${fileSlug}_Registrations.xlsx`);
      toast.success('Excel exported!');
    } catch {
      toast.error('Failed to export Excel');
    }
  };

  const exportRegisterPDF = async () => {
    if (filteredRegistrations.length === 0) {
      toast.error('No records to export');
      return;
    }
    await exportStructuredRegisterPDF({
      registrations: filteredRegistrations,
      config,
      passLabel,
      groupBy,
      filterSummary: filterSummaryText,
    });
    toast.success('Registration Register PDF downloaded!');
  };

  const exportClassWisePDF = async () => {
    const targetClass = classPdfTarget === 'ALL' ? '' : classPdfTarget;
    const targets = targetClass
      ? registrations.filter((r) => (r.classStudying || '').trim() === targetClass)
      : registrations;

    if (targets.length === 0) {
      toast.error(targetClass ? `No candidates found in ${targetClass}` : 'No candidates to export');
      return;
    }

    await exportClassWiseCandidateListPDF({
      registrations: targets,
      config,
      school,
      passLabel,
      classLabel: targetClass || undefined,
    });
    toast.success(
      targetClass
        ? `${targetClass} candidate list PDF downloaded!`
        : 'Class-wise candidate list PDF downloaded!'
    );
    setShowClassPdfModal(false);
  };

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <div className="print:hidden">
        <PageHeader
          title={`Registered Candidates — ${config.title || 'Event'}`}
          icon={<Users className="w-5 h-5" />}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/office-tools/ramanujan-talent-test')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Studio
              </button>
              <button
                type="button"
                onClick={() => setShowPrintPreview(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-black shadow-sm transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Preview
              </button>
              <button
                type="button"
                onClick={() => loadData(selectedEventId)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          }
        />

        <div className="p-4 md:p-5 space-y-4">
          {/* Event Switcher + Quick Export Bar */}
          {events.length > 1 && (
            <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-2.5 flex flex-wrap items-center gap-2 shadow-2xs">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-500 mr-1">
                Event:
              </span>
              {events.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => handleSelectEvent(ev.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer border ${
                    ev.id === selectedEventId
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50'
                  }`}
                >
                  {ev.title}
                </button>
              ))}
            </div>
          )}

          {/* 4 Pastel Tap-to-Filter KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => setPaymentStatusFilter('ALL')}
              className={`text-left px-4 py-3.5 rounded-2xl bg-[#EAF3FF] border transition-all cursor-pointer flex items-center gap-3.5 ${
                paymentStatusFilter === 'ALL' ? 'border-[#0B63CE] ring-2 ring-blue-200/70' : 'border-[#CFE2FF] hover:shadow-sm'
              }`}
            >
              <div className="w-11 h-11 rounded-2xl bg-white/80 border border-blue-200/70 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6 text-[#0B63CE]" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-[#1E3A8A]">All Registered</div>
                <div className="text-2xl font-black text-[#0F172A] tabular-nums">{stats.total}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPaymentStatusFilter('VERIFIED')}
              className={`text-left px-4 py-3.5 rounded-2xl bg-[#E7F9EE] border transition-all cursor-pointer flex items-center gap-3.5 ${
                paymentStatusFilter === 'VERIFIED' ? 'border-[#059669] ring-2 ring-emerald-200/70' : 'border-[#BBF7D0] hover:shadow-sm'
              }`}
            >
              <div className="w-11 h-11 rounded-2xl bg-white/80 border border-emerald-200/80 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-[#059669]" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-[#064E3B]">Verified</div>
                <div className="text-2xl font-black text-[#0F172A] tabular-nums">{stats.verified}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPaymentStatusFilter('PENDING_VERIFICATION')}
              className={`text-left px-4 py-3.5 rounded-2xl bg-[#FEF6DC] border transition-all cursor-pointer flex items-center gap-3.5 ${
                paymentStatusFilter === 'PENDING_VERIFICATION' ? 'border-[#D97706] ring-2 ring-amber-200/70' : 'border-[#FDE68A] hover:shadow-sm'
              }`}
            >
              <div className="w-11 h-11 rounded-2xl bg-white/80 border border-amber-200/80 flex items-center justify-center shrink-0">
                <Eye className="w-6 h-6 text-[#D97706]" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-[#78350F]">Pending Check</div>
                <div className="text-2xl font-black text-[#0F172A] tabular-nums">{stats.pending}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPaymentStatusFilter('REJECTED')}
              className={`text-left px-4 py-3.5 rounded-2xl bg-[#FEECEF] border transition-all cursor-pointer flex items-center gap-3.5 ${
                paymentStatusFilter === 'REJECTED' ? 'border-[#E11D48] ring-2 ring-rose-200/70' : 'border-[#FECDD3] hover:shadow-sm'
              }`}
            >
              <div className="w-11 h-11 rounded-2xl bg-white/80 border border-rose-200/80 flex items-center justify-center shrink-0">
                <XCircle className="w-6 h-6 text-[#E11D48]" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-[#881337]">Rejected / Fee</div>
                <div className="text-2xl font-black text-[#0F172A] tabular-nums">
                  {stats.rejected > 0 ? stats.rejected : `₹${stats.totalFeesCollected.toLocaleString('en-IN')}`}
                </div>
              </div>
            </button>
          </div>

          {/* Clean Filter & Action Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-4 py-3 bg-[#F8FAFC] border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black text-slate-700">
                  Showing <span className="text-[#0B63CE]">{filteredRegistrations.length}</span> of {registrations.length} candidates
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/office-tools/ramanujan-talent-test/enroll?eventId=${encodeURIComponent(selectedEventId)}`)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition cursor-pointer"
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  Enroll School Students
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintPreview(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-xs transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Preview
                </button>
                <button
                  type="button"
                  onClick={openSignatureModal}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                    config.formConfig?.convenorSignatureUrl
                      ? 'bg-violet-50 hover:bg-violet-100 text-violet-800 border-violet-200'
                      : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                  }`}
                  title="Upload Authority Signature for Hall Ticket PDF"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  {config.formConfig?.convenorSignatureUrl ? 'Signature ✓' : 'Upload Signature'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const verifiedOnly = filteredRegistrations.filter(
                      (r) => r.paymentStatus === 'VERIFIED' || config.isFreeEvent
                    );
                    const targets = verifiedOnly.length > 0 ? verifiedOnly : filteredRegistrations;
                    downloadHallTicketsPDF(targets, config, school);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold transition cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Bulk {passLabel}s PDF
                </button>
                <button
                  type="button"
                  onClick={exportRegisterPDF}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-extrabold transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Register PDF
                </button>
                <button
                  type="button"
                  onClick={exportExcel}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Excel
                </button>
                <button
                  type="button"
                  onClick={() => setShowClassPdfModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs transition cursor-pointer"
                  title="Generate a class-wise candidate list PDF (S.No, Name, Class, Hall Ticket No, Mobile)"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Class-wise PDF
                </button>
              </div>
            </div>

            {/* Search, Village, Reference Teacher, Class Filter & Sort Strip */}
            <div className="px-4 py-3.5 bg-[#FAF9FF] border-b border-slate-200/70 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={`Search ${passLabel} No, student, father, mobile, village, school, or teacher...`}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400 shadow-2xs"
                  />
                </div>

                {/* Village / Town Filter */}
                <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 shadow-2xs">
                  <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <select
                    value={villageFilter}
                    onChange={(e) => setVillageFilter(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-700 cursor-pointer outline-none max-w-[175px]"
                    title="Filter by Village / Town"
                  >
                    <option value="ALL">All Villages ({facets.villages.length})</option>
                    {facets.villages.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label} ({v.count})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Reference Teacher Filter */}
                <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 shadow-2xs">
                  <Users className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <select
                    value={teacherFilter}
                    onChange={(e) => setTeacherFilter(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-700 cursor-pointer outline-none max-w-[195px]"
                    title="Filter by Reference Teacher"
                  >
                    <option value="ALL">All Ref Teachers ({facets.teachers.length})</option>
                    {facets.teachers.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label} ({t.count})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Class Filter */}
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer outline-none focus:border-indigo-400 shadow-2xs"
                >
                  <option value="ALL">All Classes ({registrations.length})</option>
                  {facets.classes.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label} ({c.count})
                    </option>
                  ))}
                </select>

                {/* Sort By Selector */}
                <div className="inline-flex items-center gap-1.5 bg-indigo-50/70 border border-indigo-200 rounded-xl px-2.5 py-1.5 shadow-2xs">
                  <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as RegistrationSortField)}
                    className="bg-transparent text-xs font-extrabold text-indigo-900 cursor-pointer outline-none"
                    title="Sort candidates"
                  >
                    {(Object.keys(SORT_FIELD_LABELS) as RegistrationSortField[]).map((k) => (
                      <option key={k} value={k}>
                        Sort: {SORT_FIELD_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-black cursor-pointer transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                )}
              </div>

              {/* Row 2: Quick Group & Print View Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-200/60">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-black text-slate-600 uppercase tracking-wider mr-1">
                    <Layers className="w-3.5 h-3.5 text-indigo-600" />
                    Group &amp; Print By:
                  </span>
                  {(['NONE', 'VILLAGE', 'REFERENCE_TEACHER', 'CLASS'] as RegistrationGroupMode[]).map((mode) => {
                    const active = groupBy === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setGroupBy(mode);
                          if (mode === 'VILLAGE' && sortBy !== 'VILLAGE') setSortBy('VILLAGE');
                          if (mode === 'REFERENCE_TEACHER' && sortBy !== 'REFERENCE_TEACHER') {
                            setSortBy('REFERENCE_TEACHER');
                          }
                          if (mode === 'CLASS' && sortBy !== 'CLASS') setSortBy('CLASS');
                        }}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50 hover:text-indigo-700'
                        }`}
                      >
                        {GROUP_MODE_LABELS[mode]}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                  {groupBy !== 'NONE' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-black">
                      {groupedBuckets.length}{' '}
                      {groupBy === 'VILLAGE'
                        ? 'Villages'
                        : groupBy === 'REFERENCE_TEACHER'
                          ? 'Teachers'
                          : 'Classes'}
                    </span>
                  )}
                  <span>
                    Showing <span className="font-black text-slate-900">{filteredRegistrations.length === 0 ? 0 : groupBy === 'NONE' ? `${pageStartIndex + 1}–${Math.min(pageStartIndex + PAGE_SIZE, filteredRegistrations.length)}` : filteredRegistrations.length}</span> of{' '}
                    <span className="font-black text-slate-900">{filteredRegistrations.length}</span> candidates
                  </span>
                  {groupBy === 'NONE' && filteredRegistrations.length > PAGE_SIZE && (
                    <div className="inline-flex items-center gap-1 ml-1">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-[11px] font-extrabold text-slate-700 cursor-pointer"
                      >
                        Prev
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-6 h-6 rounded-lg text-[11px] font-black transition cursor-pointer ${
                            pageNum === safePage
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-indigo-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-[11px] font-extrabold text-slate-700 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Candidates Table (Flat Sorted or Grouped Village-Wise / Teacher-Wise) */}
            {loading ? (
              <div className="p-16 text-center space-y-2">
                <RefreshCw className="w-7 h-7 text-indigo-500 animate-spin mx-auto" />
                <p className="text-xs font-bold text-slate-500">Loading registered candidates...</p>
              </div>
            ) : filteredRegistrations.length === 0 ? (
              <div className="p-16 text-center space-y-2.5">
                <Users className="w-10 h-10 text-indigo-300 mx-auto" />
                <p className="text-sm font-black text-slate-700">No candidates match your filter</p>
                <p className="text-xs text-slate-500">Try clearing the search box or resetting Village / Teacher filters.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {groupedBuckets.map((bucket) => (
                  <div key={bucket.groupKey} className="overflow-x-auto">
                    {groupBy !== 'NONE' && (
                      <div className="px-4 py-3 bg-gradient-to-r from-indigo-50 via-slate-50 to-emerald-50/50 border-y border-indigo-100 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                            {groupBy === 'VILLAGE' ? (
                              <MapPin className="w-4 h-4" />
                            ) : (
                              <Users className="w-4 h-4" />
                            )}
                          </span>
                          <div>
                            <div className="text-[10px] font-black uppercase tracking-wider text-indigo-600">
                              {groupBy === 'VILLAGE'
                                ? 'Village / Town Group'
                                : groupBy === 'REFERENCE_TEACHER'
                                  ? 'Reference Teacher Group'
                                  : 'Class Group'}
                            </div>
                            <h4 className="text-sm font-black text-slate-900">{bucket.groupLabel}</h4>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-white border border-indigo-200 text-indigo-800 text-[11px] font-black">
                            {bucket.items.length} Candidate{bucket.items.length !== 1 ? 's' : ''}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-extrabold">
                            Verified: {bucket.verifiedCount}
                          </span>
                          {bucket.pendingCount > 0 && (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-amber-800 text-[10.5px] font-extrabold">
                              Pending: {bucket.pendingCount}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              printStructuredRegisterA4({
                                registrations: bucket.items,
                                config,
                                school,
                                passLabel,
                                groupBy: 'NONE',
                                headingOverride: `${
                                  groupBy === 'VILLAGE'
                                    ? 'Village'
                                    : groupBy === 'REFERENCE_TEACHER'
                                      ? 'Ref Teacher'
                                      : 'Class'
                                }: ${bucket.groupLabel}`,
                                filterSummary: `${
                                  groupBy === 'VILLAGE'
                                    ? 'Village'
                                    : groupBy === 'REFERENCE_TEACHER'
                                      ? 'Reference Teacher'
                                      : 'Class'
                                }: ${bucket.groupLabel} | Sorted: ${SORT_FIELD_LABELS[sortBy]}`,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black shadow-2xs cursor-pointer transition"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Print This Group
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await exportStructuredRegisterPDF({
                                registrations: bucket.items,
                                config,
                                passLabel,
                                groupBy: 'NONE',
                                customSubtitle: `${
                                  groupBy === 'VILLAGE'
                                    ? 'VILLAGE'
                                    : groupBy === 'REFERENCE_TEACHER'
                                      ? 'REFERENCE TEACHER'
                                      : 'CLASS'
                                }: ${bucket.groupLabel} (${bucket.items.length} Candidates)`,
                                fileNameSuffix: bucket.groupLabel,
                              });
                              toast.success(`Downloaded PDF for ${bucket.groupLabel}`);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-extrabold cursor-pointer transition"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Group PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const verified = bucket.items.filter(
                                (r) => r.paymentStatus === 'VERIFIED' || config.isFreeEvent
                              );
                              downloadHallTicketsPDF(
                                verified.length > 0 ? verified : bucket.items,
                                config,
                                school,
                                `${bucket.groupLabel.replace(/[^a-z0-9-_]+/gi, '_')}_HallTickets.pdf`
                              );
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-extrabold cursor-pointer transition"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            {passLabel}s
                          </button>
                        </div>
                      </div>
                    )}

                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#EFF6FF] border-b border-slate-200 text-[#1E293B] text-[11px] font-black uppercase tracking-wider">
                          <th className="py-3 px-4 text-[#1E293B]">#</th>
                          <th className="py-3 px-4 text-[#1E293B]">{passLabel} No &amp; Source</th>
                          <th className="py-3 px-4 text-[#1E293B]">Candidate Identity</th>
                          <th className="py-3 px-4 text-[#1E293B]">Class, School &amp; Town</th>
                          <th className="py-3 px-4 text-[#1E293B]">Payment &amp; Verification</th>
                          <th className="py-3 px-4 text-right text-[#1E293B]">{passLabel} &amp; Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {bucket.items.map((reg, idx) => {
                          const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
                          const initials = (reg.studentName || 'S')
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((w) => w[0]?.toUpperCase() || '')
                            .join('');
                          const isVerified = reg.paymentStatus === 'VERIFIED';
                          const isPending = reg.paymentStatus === 'PENDING_VERIFICATION';
                          const isRejected = reg.paymentStatus === 'REJECTED';

                          return (
                            <tr key={reg.id} className="hover:bg-indigo-50/40 transition-colors">
                              <td className="py-3 px-4 font-bold text-slate-400">{groupBy === 'NONE' ? pageStartIndex + idx + 1 : idx + 1}</td>
                              <td className="py-3 px-4">
                                <span className="inline-block px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200/80 text-indigo-800 font-black font-mono text-[11px]">
                                  {reg.hallTicketNo}
                                </span>
                                <div className="flex items-center gap-1.5 mt-1">
                                  <span
                                    className={`text-[9.5px] font-extrabold px-1.5 py-0.2 rounded ${
                                      reg.registeredSource === 'OFFICE_DESK'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-sky-100 text-sky-800'
                                    }`}
                                  >
                                    {reg.registeredSource === 'OFFICE_DESK' ? 'Office Desk' : 'Web Form'}
                                  </span>
                                  {reg.createdAt && (
                                    <span className="text-[10px] text-slate-400 font-semibold">
                                      {new Date(reg.createdAt).toLocaleDateString('en-IN', {
                                        day: '2-digit',
                                        month: 'short',
                                      })}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  {reg.photoUrl ? (
                                    <img
                                      src={resolveThumbUrl(reg.photoUrl, 96)}
                                      alt={reg.studentName}
                                      loading="lazy"
                                      decoding="async"
                                      className="w-11 h-11 rounded-2xl object-cover border-2 border-indigo-200 shadow-2xs shrink-0"
                                    />
                                  ) : (
                                    <div
                                      className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${tone} text-white font-black text-sm flex items-center justify-center shadow-2xs shrink-0`}
                                    >
                                      {initials || 'S'}
                                    </div>
                                  )}
                                  <div>
                                    <div className="font-black text-slate-900 text-[13px]">{reg.studentName}</div>
                                    <div className="text-[11px] font-semibold text-slate-500">
                                      Father: <span className="text-slate-700 font-bold">{reg.fatherName}</span>
                                    </div>
                                    <div className="text-[11px] font-bold text-indigo-700 inline-flex items-center gap-1 mt-0.5">
                                      <Phone className="w-3 h-3" /> {reg.phone}
                                      {reg.dob && <span className="text-slate-400 ml-1.5">DOB: {reg.dob}</span>}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-1.5">
                                  <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 font-extrabold text-[10.5px]">
                                    {reg.classStudying}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 font-bold text-[10px] border border-teal-200/70">
                                    {reg.medium || 'English'}
                                  </span>
                                </div>
                                <div className="font-bold text-slate-800 mt-1 max-w-[230px] truncate">{reg.schoolName}</div>
                                {reg.village && (
                                  <div className="text-[10.5px] font-semibold text-rose-600 inline-flex items-center gap-1 mt-0.5">
                                    <MapPin className="w-3 h-3" /> {reg.village}
                                  </div>
                                )}
                                {reg.referenceTeacher && (
                                  <div className="text-[10.5px] font-bold text-indigo-700 mt-0.5">
                                    Ref: {reg.referenceTeacher}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-black text-slate-900">
                                    {Number(reg.feeAmount ?? 0) <= 0 ? 'FREE' : `₹${reg.feeAmount}`}
                                  </span>
                                  <span className="text-[10px] font-bold text-slate-400">({reg.paymentMethod || 'UPI'})</span>
                                  {isVerified && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black">
                                      <CheckCircle2 className="w-3 h-3" /> Verified · Unlocked
                                    </span>
                                  )}
                                  {isPending && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-[10px] font-black">
                                      Pending Check
                                    </span>
                                  )}
                                  {isRejected && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-black">
                                      <XCircle className="w-3 h-3" /> Rejected
                                    </span>
                                  )}
                                </div>
                                {reg.utrNumber && (
                                  <div className="text-[10px] font-mono font-semibold text-slate-600 bg-slate-50 inline-block px-2 py-0.5 rounded border border-slate-200 mt-1">
                                    UTR: {reg.utrNumber}
                                  </div>
                                )}
                                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                  {(reg.paymentScreenshotUrl || (reg as any).paymentProofUrl) && (
                                    <button
                                      type="button"
                                      onClick={() => setProofModalReg(reg)}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10.5px] font-extrabold border border-indigo-200 cursor-pointer"
                                    >
                                      <img
                                        src={resolveThumbUrl(
                                          reg.paymentScreenshotUrl || (reg as any).paymentProofUrl,
                                          48
                                        )}
                                        alt="Proof thumb"
                                        loading="lazy"
                                        decoding="async"
                                        className="w-4 h-4 rounded object-cover border border-indigo-200"
                                      />
                                      <Eye className="w-3 h-3" />
                                      <span>View Proof</span>
                                    </button>
                                  )}
                                  {!isVerified && (
                                    <button
                                      type="button"
                                      onClick={() => handleVerifyPayment(reg.id, 'VERIFIED')}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black cursor-pointer"
                                    >
                                      <Check className="w-3 h-3" /> Verify
                                    </button>
                                  )}
                                  {isPending && (
                                    <button
                                      type="button"
                                      onClick={() => handleVerifyPayment(reg.id, 'REJECTED')}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-black cursor-pointer"
                                    >
                                      Reject
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(reg)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-[11px] font-extrabold cursor-pointer transition"
                                    title="Edit Candidate Details"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => downloadHallTicketsPDF([reg], config, school)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-extrabold cursor-pointer"
                                  >
                                    <Download className="w-3.5 h-3.5" /> PDF
                                  </button>
                                  <a
                                    href={`https://wa.me/91${reg.phone.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(
                                      `Hello ${reg.studentName}, your ${config.title || 'Event'} registration (${reg.hallTicketNo}) is ${isVerified ? 'VERIFIED! You can download your Hall Ticket.' : 'received.'}`
                                    )}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200"
                                    title="Send WhatsApp Message"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteRegistration(reg)}
                                    className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer"
                                    title="Delete Registration"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pagination Bar (50 per page in Standard List) */}
      {groupBy === 'NONE' && filteredRegistrations.length > PAGE_SIZE && (
        <div className="px-4 sm:px-6 pb-6 -mt-2">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs font-bold text-slate-600">
              Page <span className="font-black text-slate-900">{safePage}</span> of{' '}
              <span className="font-black text-slate-900">{totalPages}</span> · Showing{' '}
              <span className="font-black text-indigo-700">
                {pageStartIndex + 1}–{Math.min(pageStartIndex + PAGE_SIZE, filteredRegistrations.length)}
              </span>{' '}
              of <span className="font-black text-slate-900">{filteredRegistrations.length}</span> candidates
            </div>
            <div className="flex items-center gap-1.5 flex-wrap justify-center">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-extrabold text-slate-700 cursor-pointer transition"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-8 h-8 rounded-xl text-xs font-black transition cursor-pointer ${
                    pageNum === safePage
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                  }`}
                >
                  {pageNum}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-extrabold text-slate-700 cursor-pointer transition"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Payment Proof Viewer */}
      <PaymentProofLightboxModal
        registration={proofModalReg}
        proofUrl={
          proofModalReg
            ? resolveFileUrl(
                proofModalReg.paymentScreenshotUrl || (proofModalReg as any).paymentProofUrl
              )
            : ''
        }
        passLabel={passLabel}
        onClose={() => setProofModalReg(null)}
        onVerify={(reg, status) => handleVerifyPayment(reg.id, status)}
      />

      {/* Light-Theme Edit Candidate Details Modal */}
      {editingReg && (
        <div className="fixed inset-0 z-50 bg-slate-600/30 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto print:hidden">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden my-auto">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-slate-900">Edit Candidate Details</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-black tracking-wide">
                      {editingReg.hallTicketNo}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-500">
                    Update student profile, reference teacher, or payment verification details
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingReg(null)}
                className="p-2 rounded-xl bg-white hover:bg-slate-100 text-slate-500 border border-slate-200 cursor-pointer transition"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveEdit} className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              {/* Section 1: Candidate Identity */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-black uppercase tracking-wider text-indigo-600 border-b border-slate-100 pb-1.5">
                  Candidate Identity
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Student Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editForm.studentName}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, studentName: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                      placeholder="Enter student name"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Father / Guardian Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editForm.fatherName}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, fatherName: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                      placeholder="Enter father name"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Mother Name
                    </label>
                    <input
                      type="text"
                      value={editForm.motherName}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, motherName: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                      placeholder="Enter mother name"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Mobile / WhatsApp Number *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={15}
                      value={editForm.phone}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                      placeholder="10-digit mobile number"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Alternate Mobile
                    </label>
                    <input
                      type="tel"
                      maxLength={15}
                      value={editForm.alternatePhone}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, alternatePhone: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                      placeholder="Optional alternate phone"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={editForm.dob}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, dob: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Gender</label>
                    <select
                      value={editForm.gender}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, gender: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition cursor-pointer"
                    >
                      <option value="MALE">MALE</option>
                      <option value="FEMALE">FEMALE</option>
                      <option value="OTHER">OTHER</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 2: Academic & School Details */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-black uppercase tracking-wider text-emerald-600 border-b border-slate-100 pb-1.5">
                  Academic, School & Reference
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Studying Class *
                    </label>
                    {Array.isArray(config.classOptions) && config.classOptions.length > 0 ? (
                      <select
                        value={editForm.classStudying}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, classStudying: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition cursor-pointer"
                      >
                        {!config.classOptions.includes(editForm.classStudying) &&
                          editForm.classStudying && (
                            <option value={editForm.classStudying}>{editForm.classStudying}</option>
                          )}
                        {config.classOptions.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        required
                        value={editForm.classStudying}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, classStudying: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                        placeholder="e.g. Class 6"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Medium</label>
                    <select
                      value={editForm.medium}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, medium: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition cursor-pointer"
                    >
                      <option value="English">English</option>
                      <option value="Telugu">Telugu</option>
                      <option value="Hindi">Hindi</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Present School Name
                    </label>
                    <input
                      type="text"
                      value={editForm.schoolName}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, schoolName: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                      placeholder="Enter present school name"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Village / Town
                    </label>
                    <input
                      type="text"
                      value={editForm.village}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, village: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                      placeholder="Enter village or town"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Reference Teacher
                    </label>
                    <input
                      type="text"
                      value={editForm.referenceTeacher}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, referenceTeacher: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                      placeholder="Reference teacher name"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Payment & Verification */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-black uppercase tracking-wider text-amber-600 border-b border-slate-100 pb-1.5">
                  Payment & Verification
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Payment Status
                    </label>
                    <select
                      value={editForm.paymentStatus}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, paymentStatus: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition cursor-pointer"
                    >
                      <option value="VERIFIED">VERIFIED</option>
                      <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
                      <option value="PENDING">PENDING</option>
                      <option value="REJECTED">REJECTED</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Payment Method
                    </label>
                    <select
                      value={editForm.paymentMethod}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, paymentMethod: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition cursor-pointer"
                    >
                      <option value="UPI">UPI</option>
                      <option value="CASH">CASH</option>
                      <option value="FREE">FREE</option>
                      <option value="ONLINE">ONLINE</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      UTR / Receipt No
                    </label>
                    <input
                      type="text"
                      value={editForm.utrNumber}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, utrNumber: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                      placeholder="UTR / Transaction ID"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Admin Remarks
                    </label>
                    <input
                      type="text"
                      value={editForm.remarks}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, remarks: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                      placeholder="Optional note or correction remark"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingReg(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-black shadow-sm cursor-pointer transition"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingEdit ? 'Saving Changes...' : 'Save Candidate Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* A4 Live Print Preview Modal */}
      {showPrintPreview && (
        <div className="fixed inset-0 z-50 bg-slate-600/30 backdrop-blur-xs overflow-y-auto p-3 sm:p-6 print:static print:bg-white print:p-0">
          <div className="max-w-[277mm] mx-auto space-y-3 print:max-w-none print:space-y-0">
            {/* Print Preview Toolbar */}
            <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg print:hidden">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                <div>
                  <h3 className="text-sm font-black text-slate-900">A4 Registration Register — Print Preview</h3>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {filteredRegistrations.length} candidate(s) · {GROUP_MODE_LABELS[groupBy]} ·{' '}
                    {SORT_FIELD_LABELS[sortBy]}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={groupBy}
                  onChange={(e) => setGroupBy(e.target.value as RegistrationGroupMode)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-700 cursor-pointer outline-none"
                  title="Print grouping"
                >
                  {(['NONE', 'VILLAGE', 'REFERENCE_TEACHER', 'CLASS'] as RegistrationGroupMode[]).map((m) => (
                    <option key={m} value={m}>
                      Group: {GROUP_MODE_LABELS[m]}
                    </option>
                  ))}
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as RegistrationSortField)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-700 cursor-pointer outline-none"
                  title="Print sort order"
                >
                  {(Object.keys(SORT_FIELD_LABELS) as RegistrationSortField[]).map((k) => (
                    <option key={k} value={k}>
                      Sort: {SORT_FIELD_LABELS[k]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handlePrintRegisterSheet}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-xs cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Now
                </button>
                <button
                  type="button"
                  onClick={exportRegisterPDF}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 text-xs font-extrabold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintPreview(false)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Close
                </button>
              </div>
            </div>

            {/* A4 White Paper Sheet */}
            <div id="er-printable-register-sheet" className="bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 sm:p-8 text-slate-900 print:border-0 print:shadow-none print:rounded-none print:p-4">
              {/* Institutional Header */}
              <div className="border-b-2 border-indigo-700 pb-4 mb-3 flex items-center justify-between gap-4">
                <div>
                  <h1 className="text-lg sm:text-xl font-black text-indigo-900 uppercase tracking-tight">
                    {school.schoolName || SCHOOL_NAME}
                  </h1>
                  <p className="text-xs font-semibold text-slate-600">{school.address || school.schoolAddress || ''}</p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-[10px] font-black uppercase">
                    Candidate Register
                  </span>
                  <div className="text-xs font-bold text-slate-700 mt-1">{config.title}</div>
                  <div className="text-[11px] text-slate-500">
                    {config.examDate || ''} {config.examTime ? `· ${config.examTime}` : ''}
                  </div>
                </div>
              </div>

              {/* Applied Filter & Sort Banner */}
              <div className="mb-3 px-3 py-1.5 rounded-xl bg-indigo-50/70 border border-indigo-200 text-[11px] font-bold text-indigo-900">
                <span className="uppercase text-indigo-600 font-black mr-1.5">Active View:</span>
                {filterSummaryText}
              </div>

              {/* Summary Strip */}
              <div className="grid grid-cols-4 gap-3 mb-4 text-center">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-black uppercase text-slate-500">Total Listed</div>
                  <div className="text-base font-black text-slate-900">{filteredRegistrations.length}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-[10px] font-black uppercase text-emerald-700">Verified</div>
                  <div className="text-base font-black text-emerald-800">
                    {filteredRegistrations.filter((r) => r.paymentStatus === 'VERIFIED').length}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-[10px] font-black uppercase text-amber-700">Pending</div>
                  <div className="text-base font-black text-amber-800">
                    {filteredRegistrations.filter((r) => r.paymentStatus === 'PENDING_VERIFICATION').length}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200">
                  <div className="text-[10px] font-black uppercase text-indigo-700">Fee Collection</div>
                  <div className="text-base font-black text-indigo-900">
                    ₹
                    {filteredRegistrations
                      .filter((r) => r.paymentStatus === 'VERIFIED')
                      .reduce((acc, r) => acc + Number(r.feeAmount ?? config.registrationFee ?? 0), 0)
                      .toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Register Table (Supports Flat & Grouped Section Headers) */}
              <table className="w-full text-left border-collapse text-[10.5px] custom-report-table">
                <thead>
                  <tr className="bg-indigo-700 text-white font-black uppercase text-[9.5px]">
                    <th className="!text-white py-2 px-2 border border-indigo-600">S.No</th>
                    <th className="!text-white py-2 px-2 border border-indigo-600">{passLabel} No</th>
                    <th className="!text-white py-2 px-2 border border-indigo-600">Candidate Name</th>
                    <th className="!text-white py-2 px-2 border border-indigo-600">Father Name</th>
                    <th className="!text-white py-2 px-2 border border-indigo-600">Mobile</th>
                    <th className="!text-white py-2 px-2 border border-indigo-600">Class</th>
                    <th className="!text-white py-2 px-2 border border-indigo-600">School / Village</th>
                    <th className="!text-white py-2 px-2 border border-indigo-600">Ref Teacher</th>
                    <th className="!text-white py-2 px-2 border border-indigo-600">Fee &amp; Status</th>
                    <th className="!text-white py-2 px-2 border border-indigo-600 w-20">Signature</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    let rowCounter = 1;
                    return groupedBuckets.map((bucket) => (
                      <React.Fragment key={bucket.groupKey}>
                        {groupBy !== 'NONE' && (
                          <tr className="bg-indigo-50 border border-indigo-200">
                            <td
                              colSpan={10}
                              className="py-2 px-2.5 border border-indigo-200 font-black text-indigo-900 text-[11px]"
                            >
                              {groupBy === 'VILLAGE'
                                ? 'Village / Town'
                                : groupBy === 'REFERENCE_TEACHER'
                                  ? 'Reference Teacher'
                                  : 'Class'}
                              : {bucket.groupLabel} &nbsp;·&nbsp; Total: {bucket.items.length} &nbsp;|&nbsp; Verified:{' '}
                              {bucket.verifiedCount} &nbsp;|&nbsp; Pending: {bucket.pendingCount}
                            </td>
                          </tr>
                        )}
                        {bucket.items.map((r) => (
                          <tr key={r.id} className="odd:bg-white even:bg-slate-50/70">
                            <td className="py-1.5 px-2 border border-slate-200 font-bold text-slate-600">
                              {rowCounter++}
                            </td>
                            <td className="py-1.5 px-2 border border-slate-200 font-mono font-bold text-indigo-900">
                              {r.hallTicketNo}
                            </td>
                            <td className="py-1.5 px-2 border border-slate-200 font-black text-slate-900">
                              {r.studentName}
                            </td>
                            <td className="py-1.5 px-2 border border-slate-200 font-semibold text-slate-700">
                              {r.fatherName}
                            </td>
                            <td className="py-1.5 px-2 border border-slate-200 font-semibold text-slate-700">
                              {r.phone}
                            </td>
                            <td className="py-1.5 px-2 border border-slate-200 font-bold text-slate-800">
                              {r.classStudying}
                            </td>
                            <td className="py-1.5 px-2 border border-slate-200 text-slate-700">
                              {r.schoolName}
                              {r.village ? (
                                <span className="font-bold text-rose-700"> ({r.village})</span>
                              ) : (
                                ''
                              )}
                            </td>
                            <td className="py-1.5 px-2 border border-slate-200 font-bold text-indigo-700">
                              {r.referenceTeacher || '-'}
                            </td>
                            <td className="py-1.5 px-2 border border-slate-200 font-bold">
                              {Number(r.feeAmount ?? 0) <= 0 ? 'FREE' : `₹${r.feeAmount}`} (
                              {r.paymentStatus === 'VERIFIED'
                                ? 'Verified'
                                : r.paymentStatus === 'REJECTED'
                                  ? 'Rejected'
                                  : 'Pending'}
                              )
                            </td>
                            <td className="py-1.5 px-2 border border-slate-200"></td>
                          </tr>
                        ))}
                      </React.Fragment>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {showSignatureModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-[#EFF6FF] border-b border-blue-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PenTool className="w-4 h-4 text-indigo-700" />
                <h3 className="text-sm font-black text-slate-900">Hall Ticket Official Signature</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSignatureModal(false)}
                className="p-1 rounded-lg hover:bg-blue-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col items-center gap-3">
                {signatureUrlInput ? (
                  <div className="w-52 h-20 rounded-xl bg-white border border-indigo-200 p-2 flex items-center justify-center">
                    <img
                      src={resolveFileUrl(signatureUrlInput)}
                      alt="Hall Ticket Signature"
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-52 h-20 rounded-xl bg-white border border-dashed border-slate-300 flex items-center justify-center text-xs font-bold text-slate-400">
                    No Signature Uploaded
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingSig ? 'Uploading...' : 'Choose Signature Image'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadHallTicketSignature(f);
                      }}
                    />
                  </label>

                  {school.principalSignatureUrl && !signatureUrlInput && (
                    <button
                      type="button"
                      onClick={() => setSignatureUrlInput(school.principalSignatureUrl || '')}
                      className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold cursor-pointer"
                    >
                      Use Principal Sign
                    </button>
                  )}

                  {signatureUrlInput && (
                    <button
                      type="button"
                      onClick={() => setSignatureUrlInput('')}
                      className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 text-center">
                  PNG or JPG with clean white/transparent background works best on Hall Ticket PDFs.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                  Authority Title (Below Signature Line)
                </label>
                <input
                  type="text"
                  value={signatureLabelInput}
                  onChange={(e) => setSignatureLabelInput(e.target.value)}
                  placeholder="Exam Convenor"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSignatureModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingSig || uploadingSig}
                  onClick={handleSaveHallTicketSignature}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingSig ? 'Saving...' : 'Save Signature'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showClassPdfModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-[#F5F3FF] border-b border-violet-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileDown className="w-4 h-4 text-violet-700" />
                <h3 className="text-sm font-black text-slate-900">Class-wise PDF</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowClassPdfModal(false)}
                className="p-1 rounded-lg hover:bg-violet-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                  Select Class
                </label>
                <select
                  value={classPdfTarget}
                  onChange={(e) => setClassPdfTarget(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-800 outline-none focus:border-violet-500 cursor-pointer"
                >
                  <option value="ALL">All Classes ({registrations.length})</option>
                  {facets.classes.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label} ({c.count})
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-[10.5px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  PDF Columns
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {['S.No', 'Student Name', 'Class', `${passLabel} No`, 'Mobile Number'].map((col) => (
                    <span
                      key={col}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-bold text-slate-700"
                    >
                      {col}
                    </span>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  {classPdfTarget === 'ALL'
                    ? `All ${registrations.length} candidates will be listed.`
                    : `${
                        facets.classes.find((c) => c.value === classPdfTarget)?.count ?? 0
                      } candidate(s) will be listed for ${classPdfTarget}.`}
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowClassPdfModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={exportClassWisePDF}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Generate PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventRegistrationsPage;
