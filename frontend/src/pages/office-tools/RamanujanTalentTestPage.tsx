import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Calendar,
  Camera,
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
  Pencil,
  Phone,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { CreateEventModal } from './CreateEventModal';
import { EventStudioSettingsTab } from './EventStudioSettingsTab';
import {
  downloadHallTicketsPDF,
  type SchoolBrandingInfo,
  type TalentTestConfigData,
  type TalentTestRegistrationData,
} from './talentTestPdf';

const DEFAULT_CLASS_OPTIONS = [
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
];

const THEME_BAR_GRADIENT: Record<string, string> = {
  'royal-indigo': 'from-[#4F46E5] via-[#7C3AED] to-[#10B981]',
  'emerald-teal': 'from-[#059669] via-[#0D9488] to-[#0EA5E9]',
  'amber-gold': 'from-[#D97706] via-[#F59E0B] to-[#4F46E5]',
  'rose-crimson': 'from-[#E11D48] via-[#F43F5E] to-[#7C3AED]',
  'violet-plum': 'from-[#7C3AED] via-[#5B21B6] to-[#4F46E5]',
};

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
  if (typeof window !== 'undefined' && window.location.protocol === 'https:') {
    return `/${url.replace(/^\//, '')}`;
  }
  const base = (api.defaults.baseURL || 'http://66.116.252.191:19998').replace(/\/$/, '');
  return `${base}/${url.replace(/^\//, '')}`;
};

const compressWalkInPhoto = async (
  file: File
): Promise<{ file: File; previewUrl: string; sizeKB: number } | null> => {
  try {
    const srcUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = srcUrl;
    });
    URL.revokeObjectURL(srcUrl);

    const maxW = 480;
    const maxH = 600;
    const ratio = Math.min(1, maxW / (img.naturalWidth || maxW), maxH / (img.naturalHeight || maxH));
    const w = Math.max(1, Math.round((img.naturalWidth || maxW) * ratio));
    const h = Math.max(1, Math.round((img.naturalHeight || maxH) * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    let q = 0.85;
    let blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', q));
    while (blob && blob.size > 85 * 1024 && q > 0.45) {
      q -= 0.1;
      blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', q));
    }
    if (!blob) return null;
    const cleanName = (file.name || 'student-photo.jpg').replace(/\.[^.]+$/, '') + '.jpg';
    const outFile = new File([blob], cleanName, { type: 'image/jpeg' });
    return {
      file: outFile,
      previewUrl: canvas.toDataURL('image/jpeg', q),
      sizeKB: Math.max(1, Math.round(outFile.size / 1024)),
    };
  } catch {
    return null;
  }
};

type AdminTab = 'REGISTRATIONS' | 'MARKS' | 'SETTINGS';

export const RamanujanTalentTestPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('MARKS');

  // Multi-Event State
  const [events, setEvents] = useState<TalentTestConfigData[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('1');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Selected Event Data
  const [registrations, setRegistrations] = useState<TalentTestRegistrationData[]>([]);
  const [config, setConfig] = useState<TalentTestConfigData>({});
  const [school, setSchool] = useState<SchoolBrandingInfo>({});
  const [referenceTeachers, setReferenceTeachers] = useState<
    Array<{ id: string; employeeId?: string; name: string; specialization?: string }>
  >([]);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');

  // Modals
  const [previewScreenshot, setPreviewScreenshot] = useState<TalentTestRegistrationData | null>(null);
  const [previewStudentPhoto, setPreviewStudentPhoto] = useState<TalentTestRegistrationData | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [publishingLink, setPublishingLink] = useState(false);

  // Walk-in registration state (No Room / Seat!)
  const [walkInForm, setWalkInForm] = useState({
    studentName: '',
    fatherName: '',
    phone: '',
    schoolName: '',
    classStudying: 'Class 6',
    medium: 'English',
    village: '',
    referenceTeacher: '',
    dob: '',
    paymentMethod: 'CASH',
    utrNumber: '',
  });
  const navigate = useNavigate();
  const [walkInPhotoUrl, setWalkInPhotoUrl] = useState<string>('');
  const [walkInPhotoPreview, setWalkInPhotoPreview] = useState<string>('');
  const [uploadingWalkInPhoto, setUploadingWalkInPhoto] = useState(false);
  const [walkInCustomFields, setWalkInCustomFields] = useState<Record<string, string>>({});
  const [savingWalkIn, setSavingWalkIn] = useState(false);

  // Marks & Ranks Draft
  const [marksDraft, setMarksDraft] = useState<Record<string, string>>({});
  const [maxMarksInput, setMaxMarksInput] = useState<string>('100');
  const [savingMarks, setSavingMarks] = useState(false);

  // Settings Studio State
  const [settingsForm, setSettingsForm] = useState<TalentTestConfigData>({});
  const [savingConfig, setSavingConfig] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState<string | null>(null);

  const classOptions = useMemo(() => {
    const cfgList =
      config.classOptions && config.classOptions.length > 0
        ? config.classOptions
        : DEFAULT_CLASS_OPTIONS;
    const set = new Set<string>(cfgList);
    registrations.forEach((r) => {
      if (r.classStudying) set.add(r.classStudying);
    });
    return Array.from(set);
  }, [config.classOptions, registrations]);

  const publicUrl = useMemo(() => {
    if (config.fullPublicUrl) return config.fullPublicUrl;
    const rawBase = (config.publicWebsiteUrl || 'https://jyschool.vercel.app').trim();
    const withProtocol = /^https?:\/\//i.test(rawBase) ? rawBase : `https://${rawBase}`;
    const cleanBase = withProtocol.replace(/\/+$/, '');
    const slug = config.slug || 'srinivasa-ramanujan-talent-test';
    return slug === 'srinivasa-ramanujan-talent-test'
      ? `${cleanBase}/#/srinivasa-ramanujan-talent-test`
      : `${cleanBase}/#/events/${slug}`;
  }, [config.fullPublicUrl, config.publicWebsiteUrl, config.slug]);

  const qrShareImageUrl = useMemo(
    () =>
      `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(
        publicUrl
      )}`,
    [publicUrl]
  );

  const loadEventsList = async (preferredId?: string) => {
    try {
      const res: any = await api.get('/api/talent-test/events');
      const list: TalentTestConfigData[] = res.data?.events || [];
      setEvents(list);
      if (res.data?.school) setSchool(res.data.school);
      const targetId =
        preferredId && list.some((e) => e.id === preferredId)
          ? preferredId
          : list.some((e) => e.id === selectedEventId)
            ? selectedEventId
            : list[0]?.id || '1';
      return targetId;
    } catch {
      return preferredId || selectedEventId || '1';
    }
  };

  const fetchEventData = async (eventIdToLoad: string) => {
    try {
      setLoading(true);
      const res: any = await api.get(
        `/api/talent-test/events/${encodeURIComponent(eventIdToLoad)}/registrations`
      );
      const payload = res.data || {};
      const list: TalentTestRegistrationData[] = payload.registrations || [];
      setRegistrations(list);
      const loadedCfg = payload.event || payload.config;
      if (loadedCfg) {
        setConfig(loadedCfg);
        setSettingsForm(loadedCfg);
        const firstClass = loadedCfg.classOptions?.[0] || 'Class 6';
        setWalkInForm((prev) => ({
          ...prev,
          classStudying: loadedCfg.classOptions?.includes(prev.classStudying)
            ? prev.classStudying
            : firstClass,
          schoolName: prev.schoolName || loadedCfg.formConfig?.defaultSchoolName || '',
        }));
      }
      if (payload.school) setSchool(payload.school);
      if (Array.isArray(payload.referenceTeachers)) {
        setReferenceTeachers(payload.referenceTeachers);
      }

      const initialDraft: Record<string, string> = {};
      list.forEach((r) => {
        initialDraft[r.id] =
          r.marksObtained !== null && r.marksObtained !== undefined
            ? String(r.marksObtained)
            : '';
      });
      setMarksDraft(initialDraft);
      setClassFilter('ALL');
      setPaymentStatusFilter('ALL');
      setSearchTerm('');
    } catch {
      toast.error('Failed to load event registrations');
    } finally {
      setLoading(false);
    }
  };

  const refreshAll = async (overrideEventId?: string) => {
    const resolvedId = await loadEventsList(overrideEventId);
    if (resolvedId !== selectedEventId) {
      setSelectedEventId(resolvedId);
    }
    await fetchEventData(resolvedId);
  };

  useEffect(() => {
    refreshAll('1');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectEvent = async (eventId: string) => {
    setSelectedEventId(eventId);
    await fetchEventData(eventId);
  };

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
          (r.village || '').toLowerCase().includes(term) ||
          (r.referenceTeacher || '').toLowerCase().includes(term);
        if (!hit) return false;
      }
      return true;
    });
  }, [registrations, searchTerm, classFilter, paymentStatusFilter]);

  const stats = useMemo(() => {
    const total = registrations.length;
    const verified = registrations.filter((r) => r.paymentStatus === 'VERIFIED').length;
    const pending = registrations.filter((r) => r.paymentStatus === 'PENDING_VERIFICATION').length;
    const rejected = registrations.filter((r) => r.paymentStatus === 'REJECTED').length;
    const websiteCount = registrations.filter((r) => r.registeredSource === 'WEBSITE').length;
    const deskCount = total - websiteCount;
    const marksEntered = registrations.filter(
      (r) => r.marksObtained !== null && r.marksObtained !== undefined
    ).length;
    const totalFeesCollected = registrations
      .filter((r) => r.paymentStatus !== 'REJECTED')
      .reduce((s, r) => s + (Number(r.feeAmount) || 0), 0);

    return {
      total,
      verified,
      pending,
      rejected,
      websiteCount,
      deskCount,
      marksEntered,
      totalFeesCollected,
    };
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
      await api.post(`/api/talent-test/events/${selectedEventId}/publish-website-link`, {
        publicUrl,
      });
      toast.success(`Published "${config.title}" to Website Menu & Ticker!`);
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
          ? `Verified! ${reg.studentName} can now download Hall Ticket ${reg.hallTicketNo}`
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
      loadEventsList(selectedEventId);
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
      loadEventsList(selectedEventId);
    } catch {
      toast.error('Failed to delete registration');
    }
  };

  const handleWalkInPhotoChange = async (file?: File) => {
    if (!file) return;
    setUploadingWalkInPhoto(true);
    try {
      const compressed = await compressWalkInPhoto(file);
      const fileToSend = compressed?.file || file;
      if (compressed?.previewUrl) {
        setWalkInPhotoPreview(compressed.previewUrl);
      }
      const fd = new FormData();
      fd.append('file', fileToSend);
      const res: any = await api.post('/api/uploads/share', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.url || res.data?.data?.url;
      if (url) {
        setWalkInPhotoUrl(url);
        toast.success(
          compressed
            ? `Photo compressed (${compressed.sizeKB}KB) & ready!`
            : 'Student photo uploaded!'
        );
      }
    } catch {
      toast.error('Failed to upload student photo');
    } finally {
      setUploadingWalkInPhoto(false);
    }
  };

  const handleCreateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !walkInForm.studentName.trim() ||
      !walkInForm.fatherName.trim() ||
      !walkInForm.phone.trim() ||
      !walkInForm.schoolName.trim() ||
      !walkInForm.village.trim()
    ) {
      toast.error('Fill all required student fields including Village / Town');
      return;
    }

    setSavingWalkIn(true);
    try {
      const res: any = await api.post(
        `/api/talent-test/events/${selectedEventId}/registrations`,
        {
          ...walkInForm,
          photoUrl: walkInPhotoUrl || null,
          paymentMethod: config.isFreeEvent ? 'FREE' : walkInForm.paymentMethod,
          customFields: walkInCustomFields,
        }
      );
      const created = res.data;
      if (created) {
        setRegistrations((prev) => [created, ...prev]);
        toast.success(`Registered! ${passLabel} No: ${created.hallTicketNo}`);
        setShowWalkInModal(false);
        setWalkInForm({
          studentName: '',
          fatherName: '',
          phone: '',
          schoolName: config.formConfig?.defaultSchoolName || '',
          classStudying: config.classOptions?.[0] || 'Class 6',
          medium: 'English',
          village: '',
          referenceTeacher: '',
          dob: '',
          paymentMethod: config.isFreeEvent ? 'FREE' : 'CASH',
          utrNumber: '',
        });
        setWalkInPhotoUrl('');
        setWalkInPhotoPreview('');
        setWalkInCustomFields({});
        loadEventsList(selectedEventId);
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

      const res: any = await api.post(`/api/talent-test/events/${selectedEventId}/bulk-marks`, {
        entries,
        maxMarks: Number(maxMarksInput) || 100,
      });

      if (Array.isArray(res.data)) {
        setRegistrations(res.data);
      } else {
        await fetchEventData(selectedEventId);
      }
      toast.success('Marks saved and Class Ranks updated!', { id: toastId });
    } catch {
      toast.error('Failed to save marks', { id: toastId });
    } finally {
      setSavingMarks(false);
    }
  };

  const handleConfigAssetUpload = async (
    file: File,
    field: 'qrCodeUrl' | 'posterUrl' | 'heroImageUrl'
  ) => {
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
      toast.success('Image uploaded! Click Save Event Studio Configuration to apply.', {
        id: toastId,
      });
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
      const res: any = await api.put(`/api/talent-test/events/${selectedEventId}`, settingsForm);
      if (res.data) {
        setConfig(res.data);
        setSettingsForm(res.data);
      }
      await loadEventsList(selectedEventId);
      toast.success('Event configuration saved & synced to Website!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save settings');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleDeleteCurrentEvent = async () => {
    if (selectedEventId === '1') return;
    if (!confirm(`Delete event "${config.title}"?`)) return;
    try {
      const force = registrations.length > 0 ? '?force=true' : '';
      if (registrations.length > 0) {
        if (
          !confirm(
            `WARNING: "${config.title}" has ${registrations.length} registrations. Permanently delete everything?`
          )
        ) {
          return;
        }
      }
      await api.delete(`/api/talent-test/events/${selectedEventId}${force}`);
      toast.success('Event deleted');
      await refreshAll('1');
      setActiveTab('REGISTRATIONS');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete event');
    }
  };

  const exportExcel = async (includeMarks = false) => {
    if (filteredRegistrations.length === 0) {
      toast.error('No records to export');
      return;
    }
    try {
      const XLSX = await import('xlsx');
      const customDefs = config.formConfig?.customFields || [];

      const headers = includeMarks
        ? [
          'Rank',
          `${passLabel} No`,
          'Student Name',
          'Father Name',
          'Mobile',
          'Class / Category',
          'School Name',
          'Marks Obtained',
          'Max Marks',
        ]
        : [
          'S.No',
          `${passLabel} No`,
          'Student Name',
          'Father Name',
          'Mobile',
          'Date of Birth',
          'Class / Category',
          'Medium',
          'School Name',
          'Village',
          'Reference Teacher',
          ...customDefs.map((d) => d.label),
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
            r.dob || '-',
            r.classStudying,
            r.medium || 'English',
            r.schoolName,
            r.village || '-',
            r.referenceTeacher || '-',
            ...customDefs.map((d) => r.customFields?.[d.key] ?? '-'),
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
      const fileSlug = (config.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');
      XLSX.writeFile(
        wb,
        includeMarks ? `${fileSlug}_Merit_List.xlsx` : `${fileSlug}_Registrations.xlsx`
      );
      toast.success('Excel exported!');
    } catch {
      toast.error('Failed to export Excel');
    }
  };

  const exportRegisterPDF = async () => {
    if (filteredRegistrations.length === 0) {
      toast.error('No records to print');
      return;
    }
    const jspdfModule: any = await import('jspdf');
    const jsPDF = jspdfModule.jsPDF || jspdfModule.default || jspdfModule;
    const autoTableModule: any = await import('jspdf-autotable');
    const autoTable = autoTableModule.default || autoTableModule;

    const doc = new jsPDF('l', 'mm', 'a4');
    doc.setFontSize(15);
    doc.setTextColor(12, 46, 122);
    doc.setFont('helvetica', 'bold');
    doc.text(config.title || 'EVENT REGISTRATION REGISTER', 148.5, 13, { align: 'center' });
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `CANDIDATE ATTENDANCE & VERIFICATION REGISTER (${filteredRegistrations.length} Candidates)`,
      148.5,
      19,
      { align: 'center' }
    );

    autoTable(doc, {
      head: [
        [
          'S.No',
          `${passLabel} No`,
          'Candidate Name',
          'Father Name',
          'Mobile',
          'Class',
          'School Name',
          'Village',
          'Fee / Status',
          'Signature',
        ],
      ],
      body: filteredRegistrations.map((r, i) => [
        i + 1,
        r.hallTicketNo,
        r.studentName,
        r.fatherName,
        r.phone,
        r.classStudying,
        r.schoolName,
        r.village || '-',
        `${Number(r.feeAmount ?? 0) <= 0 ? 'FREE' : `Rs.${r.feeAmount}`} (${
          r.paymentStatus === 'VERIFIED' ? 'Verified' : 'Pending'
        })`,
        '',
      ]),
      startY: 25,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255], fontStyle: 'bold' },
    });

    const fileSlug = (config.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');
    doc.save(`${fileSlug}_Registration_Register.pdf`);
    toast.success('Registration Register PDF downloaded!');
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
    doc.text(config.title || 'EVENT MERIT LIST', 105, 14, { align: 'center' });
    doc.setFontSize(10.5);
    doc.setTextColor(30, 41, 59);
    doc.text('OFFICIAL MERIT RANK LIST', 105, 21, { align: 'center' });

    autoTable(doc, {
      head: [['Rank', `${passLabel} No`, 'Candidate Name', 'Class', 'School Name', 'Marks']],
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

    const fileSlug = (config.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');
    doc.save(`${fileSlug}_Merit_List.pdf`);
    toast.success('Merit List PDF downloaded!');
  };

  const passLabel = toTitleCase(config.passTitle, 'Hall Ticket');
  const customFieldDefs = config.formConfig?.customFields || [];
  const topBarGradient =
    THEME_BAR_GRADIENT[config.themeAccent || 'royal-indigo'] || THEME_BAR_GRADIENT['royal-indigo'];

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Events & Talent Test Studio"
        icon={<Award className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-black shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Test / Event
            </button>
            <button
              type="button"
              onClick={() => refreshAll(selectedEventId)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold transition-all cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="max-w-[1600px] mx-auto p-4 md:p-5 space-y-4">
        {/* ══ ZONE 1: SINGLE COLORFUL EVENT HERO CARD (Event Selector + Overview + Share Bar) ══ */}
        <div className="relative overflow-hidden bg-white rounded-3xl border border-indigo-100/90 shadow-[0_12px_32px_-12px_rgba(79,70,229,0.14)]">
          <div className={`h-1.5 w-full bg-gradient-to-r ${topBarGradient}`} />

          {/* Top Bar inside Hero: Event Switcher Pills + Quick Customize */}
          <div className="px-4 py-2.5 bg-gradient-to-r from-[#EEF2FF]/70 via-[#F8FAFF] to-[#ECFDF5]/60 border-b border-indigo-100/70 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 overflow-x-auto max-w-full">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-indigo-700 pr-2 border-r border-indigo-200 shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Events ({events.length})
              </span>
              {events.map((ev) => {
                const isSelected = ev.id === selectedEventId;
                const isOpen = ev.isRegistrationOpen !== false;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => handleSelectEvent(ev.id || '1')}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white border-transparent shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-800'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isOpen
                          ? isSelected
                            ? 'bg-emerald-300'
                            : 'bg-emerald-500'
                          : isSelected
                            ? 'bg-amber-300'
                            : 'bg-amber-500'
                      }`}
                    />
                    <span>{ev.title}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-black tabular-nums ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                      }`}
                    >
                      {ev.registrationCount ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('SETTINGS')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-extrabold whitespace-nowrap cursor-pointer shrink-0 shadow-2xs transition"
            >
              <Pencil className="w-3 h-3" />
              Edit Event &amp; Form
            </button>
          </div>

          {/* Hero Main Row: Event Summary Left + Public Registration Link & Actions Right */}
          <div className="p-4 md:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              {config.heroImageUrl && (
                <div className="hidden sm:block w-14 h-16 rounded-2xl overflow-hidden border-2 border-indigo-200 bg-[#FFFBEB] shadow-xs shrink-0">
                  <img
                    src={resolveFileUrl(config.heroImageUrl)}
                    alt={config.title || 'Event'}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              )}

              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                    {config.title || 'Srinivasa Ramanujan Talent Test'}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-black border ${
                      config.isRegistrationOpen !== false
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        config.isRegistrationOpen !== false ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    {config.isRegistrationOpen !== false ? 'REGISTRATIONS OPEN' : 'CLOSED'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-black uppercase">
                    Serial: {config.hallTicketPrefix || 'SRMT'}-XXXX
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-sky-50 text-sky-800 border border-sky-200/80">
                    <Calendar className="w-3.5 h-3.5 text-sky-600" />
                    {config.examDate || 'To Be Announced'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-violet-50 text-violet-800 border border-violet-200/80">
                    <Clock className="w-3.5 h-3.5 text-violet-600" />
                    {config.examTime || '10:00 AM - 12:00 PM'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border ${
                      config.isFreeEvent || Number(config.registrationFee || 0) <= 0
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-900 border-amber-200'
                    }`}
                  >
                    {config.isFreeEvent || Number(config.registrationFee || 0) <= 0
                      ? 'Fee: FREE ENTRY'
                      : `Fee: ₹${config.registrationFee}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Share Link & Action Strip */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-1.5 bg-indigo-50/60 border border-indigo-200/80 rounded-2xl p-1.5 pl-3">
                <Globe className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="text-[11.5px] font-mono font-bold text-slate-700 truncate max-w-[200px] sm:max-w-[240px]">
                  {publicUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyPublicLink}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-black cursor-pointer transition shadow-2xs shrink-0"
                >
                  {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  {copiedLink ? 'Copied' : 'Copy'}
                </button>
                <a
                  href={publicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black transition shadow-2xs shrink-0"
                >
                  <ExternalLink className="w-3 h-3" />
                  Open
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePublishToWebsite}
                  disabled={publishingLink}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] hover:opacity-95 text-white text-[11.5px] font-extrabold shadow-xs transition cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {publishingLink ? 'Publishing...' : 'Publish to Website'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11.5px] font-extrabold cursor-pointer transition"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  QR
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `${config.title || 'School Event'}\nRegister Online: ${publicUrl}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11.5px] font-extrabold shadow-xs transition"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* ══ ZONE 2: 4 VIBRANT TAP-TO-FILTER KPI CARDS ══ */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* KPI 1: Total Registered */}
          <button
            type="button"
            onClick={() =>
              navigate(
                `/office-tools/ramanujan-talent-test/registrations?eventId=${encodeURIComponent(
                  selectedEventId
                )}&filter=ALL`
              )
            }
            className="text-left p-4 rounded-2xl bg-gradient-to-br from-white via-[#F5F7FF] to-[#E0E7FF]/70 border border-indigo-200/80 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10.5px] font-black uppercase tracking-wider text-indigo-700">
                  Total Registered
                </span>
                <div className="text-2xl font-black text-slate-900 mt-1 tabular-nums">{stats.total}</div>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="text-[11px] font-bold text-indigo-700 mt-2">
              {stats.websiteCount} Online Web · {stats.deskCount} Office Desk · View All →
            </div>
          </button>

          {/* KPI 2: Pending Payment Check */}
          <button
            type="button"
            onClick={() =>
              navigate(
                `/office-tools/ramanujan-talent-test/registrations?eventId=${encodeURIComponent(
                  selectedEventId
                )}&filter=PENDING_VERIFICATION`
              )
            }
            className={`text-left p-4 rounded-2xl bg-gradient-to-br from-white via-[#FFFBEB] to-[#FEF3C7]/80 border shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer group ${
              stats.pending > 0 ? 'border-amber-400 ring-2 ring-amber-200/70' : 'border-amber-200/80'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-800">
                  Pending Payment Check
                </span>
                <div className="text-2xl font-black text-amber-900 mt-1 tabular-nums">{stats.pending}</div>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition">
                <Eye className="w-5 h-5" />
              </div>
            </div>
            <div className="text-[11px] font-bold text-amber-800 mt-2">
              {stats.pending > 0
                ? 'Tap to verify & unlock Hall Tickets →'
                : 'All payments verified & clear ✓'}
            </div>
          </button>

          {/* KPI 3: Verified & Fee Collection */}
          <button
            type="button"
            onClick={() =>
              navigate(
                `/office-tools/ramanujan-talent-test/registrations?eventId=${encodeURIComponent(
                  selectedEventId
                )}&filter=VERIFIED`
              )
            }
            className="text-left p-4 rounded-2xl bg-gradient-to-br from-white via-[#ECFDF5] to-[#D1FAE5]/70 border border-emerald-200/90 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10.5px] font-black uppercase tracking-wider text-emerald-800">
                  Verified &amp; Collection
                </span>
                <div className="text-2xl font-black text-emerald-900 mt-1 tabular-nums">
                  {config.isFreeEvent || Number(config.registrationFee || 0) <= 0
                    ? `${stats.verified} Verified`
                    : `₹${stats.totalFeesCollected.toLocaleString('en-IN')}`}
                </div>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
            <div className="text-[11px] font-bold text-emerald-800 mt-2">
              {stats.verified} Hall Tickets unlocked for download
            </div>
          </button>

          {/* KPI 4: Marks & Merit Ranks */}
          <button
            type="button"
            onClick={() => setActiveTab('MARKS')}
            className="text-left p-4 rounded-2xl bg-gradient-to-br from-white via-[#F5F3FF] to-[#E0F2FE]/80 border border-sky-200/90 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10.5px] font-black uppercase tracking-wider text-sky-800">
                  Marks &amp; Merit List
                </span>
                <div className="text-2xl font-black text-slate-900 mt-1 tabular-nums">{stats.marksEntered}</div>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition">
                <Award className="w-5 h-5" />
              </div>
            </div>
            <div className="text-[11px] font-bold text-sky-800 mt-2">
              Out of {stats.total} candidates · Open Marks →
            </div>
          </button>
        </div>

        {/* ══ ZONE 3: UNIFIED COLORFUL WORKSPACE CARD ══ */}
        {activeTab !== 'SETTINGS' ? (
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-[0_14px_34px_-10px_rgba(79,70,229,0.10)] overflow-hidden">
            {/* Unified Header: Tabs on Left + Action Buttons on Right */}
            <div className="px-4 py-3.5 bg-gradient-to-r from-[#EEF2FF]/60 via-white to-[#ECFDF5]/50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
              {/* Step Tabs */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/office-tools/ramanujan-talent-test/registrations?eventId=${encodeURIComponent(
                        selectedEventId
                      )}&filter=ALL`
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer border bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>1. Student Registrations</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700">
                    {registrations.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('MARKS')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer border ${
                    activeTab === 'MARKS'
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white border-transparent shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-violet-50'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>2. Marks &amp; Merit Ranks</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      activeTab === 'MARKS' ? 'bg-white/20 text-white' : 'bg-violet-50 text-violet-700'
                    }`}
                  >
                    {stats.marksEntered}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('SETTINGS')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer border bg-white text-slate-700 border-slate-200 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-200"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>3. Event &amp; Form Studio</span>
                </button>
              </div>

              {/* Action Buttons for Registrations */}
              {activeTab === 'REGISTRATIONS' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowWalkInModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] hover:opacity-95 text-white text-xs font-black shadow-xs transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Walk-In Student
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
                    <Printer className="w-3.5 h-3.5" />
                    Register PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportExcel(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold transition cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Excel
                  </button>
                </div>
              )}

              {/* Action Buttons for Marks */}
              {activeTab === 'MARKS' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveMarksAndRanks}
                    disabled={savingMarks}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white text-xs font-black shadow-xs cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {savingMarks ? 'Saving...' : 'Save Marks & Compute Ranks'}
                  </button>
                  <button
                    type="button"
                    onClick={exportMeritListPDF}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Merit PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportExcel(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Merit Excel
                  </button>
                </div>
              )}
            </div>

            {/* Unified Search & Filter Strip */}
            <div className="px-4 py-3 bg-[#FAF9FF] border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
                <div className="relative flex-1 min-w-[220px] max-w-md">
                  <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={`Search ${passLabel} No, student, father, mobile, village, or school...`}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400 shadow-2xs"
                  />
                </div>

                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer outline-none focus:border-indigo-400 shadow-2xs"
                >
                  <option value="ALL">All Classes ({registrations.length})</option>
                  {classOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                {activeTab === 'MARKS' && (
                  <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
                    <span className="text-[11px] font-black text-slate-500">Max Marks:</span>
                    <input
                      type="number"
                      value={maxMarksInput}
                      onChange={(e) => setMaxMarksInput(e.target.value)}
                      className="w-16 text-xs font-black text-indigo-700 outline-none"
                    />
                  </div>
                )}
              </div>

              {activeTab === 'REGISTRATIONS' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    {
                      key: 'ALL',
                      label: 'All',
                      count: stats.total,
                      activeCls: 'bg-indigo-600 text-white border-indigo-600',
                    },
                    {
                      key: 'PENDING_VERIFICATION',
                      label: 'Pending',
                      count: stats.pending,
                      activeCls: 'bg-amber-500 text-white border-amber-500',
                    },
                    {
                      key: 'VERIFIED',
                      label: 'Verified',
                      count: stats.verified,
                      activeCls: 'bg-emerald-600 text-white border-emerald-600',
                    },
                    {
                      key: 'REJECTED',
                      label: 'Rejected',
                      count: stats.rejected,
                      activeCls: 'bg-rose-600 text-white border-rose-600',
                    },
                  ].map((f) => {
                    const active = paymentStatusFilter === f.key;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setPaymentStatusFilter(f.key)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer ${
                          active
                            ? `${f.activeCls} shadow-xs`
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span>{f.label}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-black tabular-nums ${
                            active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {f.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── CONTENT A: REGISTRATIONS TABLE (WITH STUDENT PHOTO & NO ROOM/SEAT) ── */}
            {activeTab === 'REGISTRATIONS' && (
              <>
                {loading ? (
                  <div className="p-16 text-center space-y-2">
                    <RefreshCw className="w-7 h-7 text-indigo-500 animate-spin mx-auto" />
                    <p className="text-xs font-bold text-slate-500">Loading registrations...</p>
                  </div>
                ) : filteredRegistrations.length === 0 ? (
                  <div className="p-16 text-center space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto">
                      <Users className="w-7 h-7" />
                    </div>
                    <h4 className="text-sm font-black text-slate-800">No Matching Registrations Yet</h4>
                    <p className="text-xs font-medium text-slate-500 max-w-md mx-auto">
                      Share your public registration link or add a student manually using the &ldquo;+ Add Walk-In Student&rdquo; button.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="custom-report-table w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#7C3AED] text-white text-[11px] font-black uppercase tracking-wider">
                          <th className="!text-white px-4 py-3.5 text-center w-12">#</th>
                          <th className="!text-white px-4 py-3.5">{passLabel} No &amp; Source</th>
                          <th className="!text-white px-4 py-3.5">Candidate Photo &amp; Identity</th>
                          <th className="!text-white px-4 py-3.5">Class, School &amp; Town</th>
                          <th className="!text-white px-4 py-3.5">Payment &amp; Verification</th>
                          <th className="!text-white px-4 py-3.5 text-right">Hall Ticket &amp; Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {filteredRegistrations.map((reg, idx) => {
                          const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
                          const isVerified = reg.paymentStatus === 'VERIFIED';
                          const isRejected = reg.paymentStatus === 'REJECTED';
                          return (
                            <tr
                              key={reg.id}
                              className={`transition-colors ${
                                !isVerified && !isRejected
                                  ? 'bg-amber-50/25 hover:bg-amber-50/60'
                                  : 'hover:bg-indigo-50/40'
                              }`}
                            >
                              <td className="px-4 py-3.5 text-center font-bold text-slate-400 border-r border-slate-100">
                                {idx + 1}
                              </td>

                              <td className="px-4 py-3.5 border-r border-slate-100 whitespace-nowrap">
                                <div className="inline-flex items-center px-2.5 py-1 rounded-xl bg-indigo-50 border border-indigo-200 font-mono font-black text-indigo-800 text-[12px]">
                                  {reg.hallTicketNo}
                                </div>
                                <div className="flex items-center gap-1.5 mt-1.5">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                      reg.registeredSource === 'WEBSITE'
                                        ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                                    }`}
                                  >
                                    {reg.registeredSource === 'WEBSITE' ? 'Web Form' : 'Office Desk'}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-semibold">
                                    {reg.createdAt
                                      ? new Date(reg.createdAt).toLocaleDateString('en-IN', {
                                          day: '2-digit',
                                          month: 'short',
                                        })
                                      : ''}
                                  </span>
                                </div>
                              </td>

                              <td className="px-4 py-3.5 border-r border-slate-100">
                                <div className="flex items-center gap-3">
                                  {reg.photoUrl ? (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewStudentPhoto(reg)}
                                      className="w-11 h-12 rounded-xl overflow-hidden border-2 border-indigo-200 shadow-2xs shrink-0 cursor-pointer hover:scale-105 transition bg-slate-50"
                                      title="Click to enlarge student photo"
                                    >
                                      <img
                                        src={resolveFileUrl(reg.photoUrl)}
                                        alt={reg.studentName}
                                        className="w-full h-full object-cover"
                                      />
                                    </button>
                                  ) : (
                                    <div
                                      className={`w-11 h-12 rounded-xl bg-gradient-to-br ${tone} text-white font-black flex items-center justify-center shrink-0 text-sm shadow-2xs`}
                                    >
                                      {reg.studentName.slice(0, 2).toUpperCase()}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="font-black text-slate-900 text-[13px] truncate">
                                      {reg.studentName}
                                    </div>
                                    <div className="text-[11px] font-semibold text-slate-500">
                                      Father: <span className="text-slate-700">{reg.fatherName}</span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 mt-1">
                                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700">
                                        <Phone className="w-3 h-3" />
                                        {reg.phone}
                                      </span>
                                      {reg.dob && (
                                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                                          DOB: {reg.dob}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              <td className="px-4 py-3.5 border-r border-slate-100">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-black">
                                    {reg.classStudying}
                                  </span>
                                  {reg.medium && (
                                    <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold">
                                      {reg.medium}
                                    </span>
                                  )}
                                </div>
                                <div className="font-bold text-slate-800 mt-1 text-[11.5px]">
                                  {reg.schoolName}
                                </div>
                                {reg.village && (
                                  <div className="text-[10.5px] text-rose-700 font-semibold flex items-center gap-1 mt-0.5">
                                    <MapPin className="w-3 h-3 text-rose-500" />
                                    {reg.village}
                                  </div>
                                )}
                                {reg.referenceTeacher && (
                                  <div className="text-[10.5px] text-indigo-700 font-bold mt-0.5">
                                    Ref: {reg.referenceTeacher}
                                  </div>
                                )}
                                {reg.customFields && Object.keys(reg.customFields).length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {Object.entries(reg.customFields).map(([k, v]) => {
                                      if (v === null || v === undefined || String(v).trim() === '') return null;
                                      const label = customFieldDefs.find((d) => d.key === k)?.label || k;
                                      return (
                                        <span
                                          key={k}
                                          className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-800 border border-violet-200/70 text-[10px] font-bold"
                                        >
                                          {label}: {String(v)}
                                        </span>
                                      );
                                    })}
                                  </div>
                                )}
                              </td>

                              <td className="px-4 py-3.5 border-r border-slate-100 space-y-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-black text-slate-900 text-xs">
                                    {Number(reg.feeAmount ?? 0) <= 0 ? 'FREE' : `₹${reg.feeAmount}`}
                                  </span>
                                  <span className="text-[10.5px] font-bold text-slate-500">
                                    ({reg.paymentMethod})
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                                      isVerified
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : isRejected
                                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                                          : 'bg-amber-100 text-amber-900 border-amber-300'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        isVerified
                                          ? 'bg-emerald-500'
                                          : isRejected
                                            ? 'bg-rose-500'
                                            : 'bg-amber-600'
                                      }`}
                                    />
                                    {isVerified
                                      ? 'Verified · Unlocked'
                                      : isRejected
                                        ? 'Rejected'
                                        : 'Pending Check'}
                                  </span>
                                </div>

                                {reg.utrNumber && (
                                  <div className="text-[10px] font-mono font-semibold text-slate-600 bg-slate-50 inline-block px-2 py-0.5 rounded border border-slate-200">
                                    UTR: {reg.utrNumber}
                                  </div>
                                )}

                                <div className="flex flex-wrap items-center gap-1.5">
                                  {reg.paymentScreenshotUrl && (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewScreenshot(reg)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 text-[10.5px] font-extrabold cursor-pointer transition"
                                    >
                                      <Eye className="w-3 h-3" />
                                      View Proof
                                    </button>
                                  )}
                                  {!isVerified && (
                                    <button
                                      type="button"
                                      onClick={() => handleVerifyPayment(reg, 'VERIFIED')}
                                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white text-[10.5px] font-black cursor-pointer shadow-xs transition"
                                    >
                                      <Check className="w-3 h-3" />
                                      Verify &amp; Unlock
                                    </button>
                                  )}
                                </div>
                              </td>

                              <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => downloadHallTicketsPDF([reg], config, school)}
                                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white border border-indigo-200 text-[11px] font-black transition-all cursor-pointer"
                                    title={`Download ${passLabel} PDF`}
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    PDF
                                  </button>
                                  <a
                                    href={`https://wa.me/${
                                      reg.phone.replace(/\D/g, '').length === 10
                                        ? `91${reg.phone.replace(/\D/g, '')}`
                                        : reg.phone.replace(/\D/g, '')
                                    }?text=${encodeURIComponent(
                                      `Dear Parent, *${reg.studentName}* is registered for *${
                                        config.title || 'School Event'
                                      }*.\n${passLabel} No: *${reg.hallTicketNo}*\nDate: ${
                                        config.examDate || '-'
                                      }\nDownload ${passLabel}: ${publicUrl}`
                                    )}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 transition-all"
                                    title="Send Confirmation on WhatsApp"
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
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {/* ── CONTENT B: MARKS ENTRY & MERIT RANKS ── */}
            {activeTab === 'MARKS' && (
              <div className="overflow-x-auto">
                <table className="custom-report-table w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#EC4899] text-white text-[11px] font-black uppercase tracking-wider">
                      <th className="!text-white px-4 py-3.5 text-center w-20">Rank</th>
                      <th className="!text-white px-4 py-3.5">{passLabel} No</th>
                      <th className="!text-white px-4 py-3.5">Candidate &amp; School</th>
                      <th className="!text-white px-4 py-3.5">Class</th>
                      <th className="!text-white px-4 py-3.5">Marks Obtained</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredRegistrations.map((reg) => (
                      <tr key={reg.id} className="hover:bg-violet-50/35">
                        <td className="px-4 py-3.5 text-center border-r border-slate-100">
                          {reg.rank ? (
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black ${
                                reg.rank === 1
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                  : reg.rank === 2
                                    ? 'bg-sky-100 text-sky-800 border border-sky-200'
                                    : reg.rank === 3
                                      ? 'bg-orange-100 text-orange-800 border border-orange-200'
                                      : 'bg-indigo-50 text-indigo-700'
                              }`}
                            >
                              #{reg.rank}
                            </span>
                          ) : (
                            <span className="text-slate-300 font-bold">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono font-bold text-[#5B21B6] border-r border-slate-100">
                          {reg.hallTicketNo}
                        </td>
                        <td className="px-4 py-3.5 border-r border-slate-100">
                          <div className="flex items-center gap-2.5">
                            {reg.photoUrl && (
                              <img
                                src={resolveFileUrl(reg.photoUrl)}
                                alt={reg.studentName}
                                className="w-8 h-9 rounded-lg object-cover border border-violet-200 shrink-0"
                              />
                            )}
                            <div>
                              <div className="font-extrabold text-slate-900">{reg.studentName}</div>
                              <div className="text-[11px] text-slate-500">{reg.schoolName}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-bold text-slate-700 border-r border-slate-100">
                          {reg.classStudying}
                        </td>
                        <td className="px-4 py-3.5">
                          <input
                            type="number"
                            step="0.5"
                            value={marksDraft[reg.id] ?? ''}
                            onChange={(e) =>
                              setMarksDraft((prev) => ({ ...prev, [reg.id]: e.target.value }))
                            }
                            placeholder={`Out of ${maxMarksInput}`}
                            className="w-32 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 focus:bg-white focus:border-indigo-500 outline-none"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* ── CONTENT C: EVENT STUDIO SETTINGS ── */
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex items-center justify-between gap-2 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-black text-slate-800">
                <Settings className="w-4 h-4 text-indigo-600" />
                <span>Event Studio, Custom Form &amp; Public Link Settings</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('REGISTRATIONS')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-black cursor-pointer"
              >
                ← Back to Registrations ({registrations.length})
              </button>
            </div>
            <EventStudioSettingsTab
              settingsForm={settingsForm}
              setSettingsForm={setSettingsForm}
              savingConfig={savingConfig}
              uploadingAsset={uploadingAsset}
              onUploadAsset={handleConfigAssetUpload}
              onSaveSettings={handleSaveSettings}
              onDeleteEvent={handleDeleteCurrentEvent}
              resolveFileUrl={resolveFileUrl}
            />
          </div>
        )}
      </div>

      {/* ── MODAL 1: CREATE NEW EVENT / TEST ── */}
      {showCreateModal && (
        <CreateEventModal
          existingEvents={events}
          defaultWebsiteUrl={config.publicWebsiteUrl || 'https://jyschool.vercel.app'}
          onClose={() => setShowCreateModal(false)}
          onCreated={async (created) => {
            setShowCreateModal(false);
            if (created.id) {
              await refreshAll(created.id);
              setActiveTab('SETTINGS');
            }
          }}
        />
      )}

      {/* ── MODAL 2: PAYMENT SCREENSHOT REVIEW ── */}
      {previewScreenshot && (
        <div className="fixed inset-0 z-50 bg-slate-600/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-[#FAF9FF]">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Payment Proof — {previewScreenshot.hallTicketNo}
                </h3>
                <p className="text-xs font-semibold text-slate-500">
                  {previewScreenshot.studentName} · ₹{previewScreenshot.feeAmount} (
                  {previewScreenshot.paymentMethod})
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
                Verify Payment &amp; Unlock Hall Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2B: STUDENT PHOTO LIGHTBOX PREVIEW ── */}
      {previewStudentPhoto && (
        <div className="fixed inset-0 z-50 bg-slate-600/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-sm w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-[#FAF9FF]">
              <div>
                <h3 className="text-sm font-black text-slate-900">{previewStudentPhoto.studentName}</h3>
                <p className="text-xs font-mono font-bold text-indigo-700">
                  {previewStudentPhoto.hallTicketNo} · {previewStudentPhoto.classStudying}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewStudentPhoto(null)}
                className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 bg-slate-50 flex items-center justify-center">
              <img
                src={resolveFileUrl(previewStudentPhoto.photoUrl)}
                alt={previewStudentPhoto.studentName}
                className="max-h-72 rounded-2xl border-2 border-indigo-200 bg-white shadow-sm object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 3: REGISTRATION QR CODE ── */}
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
              Print this QR code on pamphlets &amp; banners for <strong>{config.title}</strong>.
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

      {/* ── MODAL 4: WALK-IN CANDIDATE ENTRY (With Photo Upload & NO Room/Seat) ── */}
      {showWalkInModal && (
        <div className="fixed inset-0 z-50 bg-slate-600/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-indigo-100 flex items-center justify-between bg-[#FAF9FF] shrink-0">
              <h3 className="text-base font-black text-slate-900">Add Walk-in / Office Registration</h3>
              <button
                type="button"
                onClick={() => setShowWalkInModal(false)}
                className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateWalkIn} className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Student Photo Upload inside Walk-In Modal */}
              <div className="p-3 rounded-2xl bg-indigo-50/60 border border-dashed border-indigo-200 flex items-center gap-3.5">
                <div className="w-14 h-16 rounded-xl bg-white border border-indigo-200 overflow-hidden flex items-center justify-center shrink-0">
                  {walkInPhotoPreview || walkInPhotoUrl ? (
                    <img
                      src={walkInPhotoPreview || resolveFileUrl(walkInPhotoUrl)}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Camera className="w-5 h-5 text-indigo-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="text-xs font-black text-slate-800">Student Photo (Optional)</div>
                  <p className="text-[10.5px] font-medium text-slate-500">
                    Auto-compressed cleanly &amp; printed on the candidate&apos;s Hall Ticket.
                  </p>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black cursor-pointer">
                    <Camera className="w-3 h-3" />
                    {uploadingWalkInPhoto ? 'Compressing...' : 'Upload Student Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleWalkInPhotoChange(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>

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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Class Studying *</label>
                  <select
                    value={walkInForm.classStudying}
                    onChange={(e) => setWalkInForm((p) => ({ ...p, classStudying: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    {classOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Medium</label>
                  <select
                    value={walkInForm.medium}
                    onChange={(e) => setWalkInForm((p) => ({ ...p, medium: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="English">English</option>
                    <option value="Telugu">Telugu</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Village / Town *</label>
                  <input
                    type="text"
                    required
                    value={walkInForm.village}
                    onChange={(e) => setWalkInForm((p) => ({ ...p, village: e.target.value }))}
                    placeholder="Enter Village / Town name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={walkInForm.dob}
                    onChange={(e) => setWalkInForm((p) => ({ ...p, dob: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Reference Teacher (Teacher Database)
                  </label>
                  <select
                    value={walkInForm.referenceTeacher}
                    onChange={(e) =>
                      setWalkInForm((p) => ({ ...p, referenceTeacher: e.target.value }))
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                  >
                    <option value="">-- Select Reference Teacher (Optional) --</option>
                    {referenceTeachers.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name}
                        {t.specialization ? ` (${t.specialization})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                {!config.isFreeEvent && (
                  <div className="sm:col-span-2">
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
                )}

                {customFieldDefs.map((cf) => (
                  <div key={cf.key} className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {cf.label} {cf.required ? '*' : ''}
                    </label>
                    {cf.type === 'SELECT' ? (
                      <select
                        required={cf.required}
                        value={walkInCustomFields[cf.key] || ''}
                        onChange={(e) =>
                          setWalkInCustomFields((p) => ({ ...p, [cf.key]: e.target.value }))
                        }
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                      >
                        <option value="">Select {cf.label}</option>
                        {(cf.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={cf.type === 'NUMBER' ? 'number' : 'text'}
                        required={cf.required}
                        placeholder={cf.placeholder || ''}
                        value={walkInCustomFields[cf.key] || ''}
                        onChange={(e) =>
                          setWalkInCustomFields((p) => ({ ...p, [cf.key]: e.target.value }))
                        }
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                      />
                    )}
                  </div>
                ))}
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
                  disabled={savingWalkIn || uploadingWalkInPhoto}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {savingWalkIn ? 'Registering...' : `Register & Generate ${passLabel}`}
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
