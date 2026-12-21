import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpDown,
  Award,
  BarChart2,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Globe,
  GraduationCap,
  Hourglass,
  Layers,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  Trophy,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { getPhotoUrl } from '../../utils/photo';
import { getSchoolBranding, SCHOOL_NAME } from '../../config/branding';
import { PageHeader } from '../../components/UI/PageHeader';
import { CreateEventModal } from './CreateEventModal';
import { EventStudioSettingsTab } from './EventStudioSettingsTab';
import {
  downloadHallTicketsPDF,
  type SchoolBrandingInfo,
  type TalentTestConfigData,
  type TalentTestRegistrationData,
} from './talentTestPdf';
import { PaymentProofLightboxModal } from './PaymentProofLightboxModal';
import {
  buildActiveFilterSummary,
  buildClassWiseMeritRows,
  buildRegistrationFacets,
  downloadEmptyMarksSheetPDF,
  exportStructuredRegisterPDF,
  filterAndSortRegistrations,
  GROUP_MODE_LABELS,
  groupRegistrationsByMode,
  printStructuredRegisterA4,
  SORT_FIELD_LABELS,
  type RegistrationGroupMode,
  type RegistrationSortField,
} from './talentTestFilterSort';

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

type AdminTab = 'OVERVIEW' | 'REGISTRATIONS' | 'MARKS' | 'MERIT_LIST' | 'SETTINGS';

// Talent Test paper pattern: two subjects, each 50 marks → 100 total.
const SUBJECT_MARKS = [
  { key: 'maths' as const, label: 'Maths', short: 'MAT', max: 50 },
  { key: 'science' as const, label: 'Science', short: 'SCI', max: 50 },
];
const TOTAL_MAX_MARKS = SUBJECT_MARKS.reduce((sum, s) => sum + s.max, 0);

type MarksDraftEntry = { maths: string; science: string };

const parseDraftNumber = (value: string, max: number): number | null => {
  const raw = String(value ?? '').trim();
  if (raw === '') return null;
  const parsed = Number(raw);
  if (Number.isNaN(parsed)) return null;
  return Math.max(0, Math.min(max, parsed));
};

const subjectMax = (key: 'maths' | 'science'): number =>
  SUBJECT_MARKS.find((s) => s.key === key)?.max ?? 0;

const draftTotal = (entry?: MarksDraftEntry): number | null => {
  if (!entry) return null;
  const maths = parseDraftNumber(entry.maths, subjectMax('maths'));
  const science = parseDraftNumber(entry.science, subjectMax('science'));
  if (maths === null && science === null) return null;
  return Number(maths || 0) + Number(science || 0);
};

export const RamanujanTalentTestPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialEventIdFromQuery = searchParams.get('eventId') || '1';
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('OVERVIEW');

  // Multi-Event State
  const [events, setEvents] = useState<TalentTestConfigData[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(initialEventIdFromQuery);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Selected Event Data
  const [registrations, setRegistrations] = useState<TalentTestRegistrationData[]>([]);
  const [config, setConfig] = useState<TalentTestConfigData>({});
  const [school, setSchool] = useState<SchoolBrandingInfo>({});
  const [referenceTeachers, setReferenceTeachers] = useState<
    Array<{ id: string; employeeId?: string; name: string; specialization?: string }>
  >([]);

  // Filters, Sorting & Grouping
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [villageFilter, setVillageFilter] = useState('ALL');
  const [teacherFilter, setTeacherFilter] = useState('ALL');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<RegistrationSortField>('HALL_TICKET');
  const [groupBy, setGroupBy] = useState<RegistrationGroupMode>('NONE');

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

  // Marks & Ranks Draft — subject-wise (Maths /50 + Science /50 = Total /100)
  const [marksDraft, setMarksDraft] = useState<Record<string, MarksDraftEntry>>({});
  const [savingMarks, setSavingMarks] = useState(false);
  const [uploadingMarksExcel, setUploadingMarksExcel] = useState(false);
  // null → class picker; otherwise the class group key whose marks are being entered.
  const [selectedMarksClass, setSelectedMarksClass] = useState<string | null>(null);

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
    const rawBase = (
      config.publicWebsiteUrl ||
      (typeof window !== 'undefined' ? window.location.origin : 'https://jyschool.vercel.app')
    ).trim();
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

      const initialDraft: Record<string, MarksDraftEntry> = {};
      list.forEach((r) => {
        initialDraft[r.id] = {
          maths:
            r.mathsMarks !== null && r.mathsMarks !== undefined ? String(r.mathsMarks) : '',
          science:
            r.scienceMarks !== null && r.scienceMarks !== undefined
              ? String(r.scienceMarks)
              : '',
        };
      });
      setMarksDraft(initialDraft);
      setSelectedMarksClass(null);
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
    refreshAll(initialEventIdFromQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectEvent = async (eventId: string) => {
    setSelectedEventId(eventId);
    await fetchEventData(eventId);
  };

  const facets = useMemo(
    () => buildRegistrationFacets(registrations, config.classOptions || []),
    [registrations, config.classOptions]
  );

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

  const groupedBuckets = useMemo(
    () => groupRegistrationsByMode(filteredRegistrations, groupBy, Number(config.registrationFee || 0)),
    [filteredRegistrations, groupBy, config.registrationFee]
  );

  // Merit list is always class-wise (each class keeps its own rank 1..n).
  const meritBuckets = useMemo(
    () => buildClassWiseMeritRows(filteredRegistrations),
    [filteredRegistrations]
  );

  const meritCount = useMemo(
    () => meritBuckets.reduce((acc, bucket) => acc + bucket.items.length, 0),
    [meritBuckets]
  );

  // Marks entry is always class-wise (independent of the report filters/grouping).
  const marksClassBuckets = useMemo(() => {
    const buckets = groupRegistrationsByMode(registrations, 'CLASS', Number(config.registrationFee || 0));
    return buckets.map((bucket) => ({
      ...bucket,
      items: [...bucket.items].sort((a, b) =>
        String(a.hallTicketNo || '').localeCompare(String(b.hallTicketNo || ''), undefined, {
          numeric: true,
        })
      ),
    }));
  }, [registrations, config.registrationFee]);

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
    sortBy !== 'HALL_TICKET' ||
    groupBy !== 'NONE';

  const resetAllFilters = () => {
    setSearchTerm('');
    setClassFilter('ALL');
    setVillageFilter('ALL');
    setTeacherFilter('ALL');
    setPaymentStatusFilter('ALL');
    setSortBy('HALL_TICKET');
    setGroupBy('NONE');
  };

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
      const entries = registrations.map((r) => {
        const draft = marksDraft[r.id] || { maths: '', science: '' };
        return {
          id: r.id,
          mathsMarks: parseDraftNumber(draft.maths, subjectMax('maths')),
          scienceMarks: parseDraftNumber(draft.science, subjectMax('science')),
        };
      });

      const res: any = await api.post(`/api/talent-test/events/${selectedEventId}/bulk-marks`, {
        entries,
        maxMarks: TOTAL_MAX_MARKS,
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

  const updateMarksDraft = (regId: string, subject: 'maths' | 'science', value: string) => {
    setMarksDraft((prev) => {
      const current = prev[regId] || { maths: '', science: '' };
      const sanitized = value.replace(/[^0-9.]/g, '');
      return { ...prev, [regId]: { ...current, [subject]: sanitized } };
    });
  };

  // Downloads a pre-filled Excel sheet for the currently selected class only
  // (Hall Ticket No + Candidate Name + Class + Maths + Science).
  const handleDownloadMarksTemplate = async () => {
    const classBucket = marksClassBuckets.find((b) => b.groupKey === selectedMarksClass);
    if (!classBucket) {
      toast.error('Select a class first');
      return;
    }
    try {
      const XLSX = await import('xlsx');
      const headers = [
        `${passLabel} No`,
        'Candidate Name',
        'Class',
        `Maths (Max ${subjectMax('maths')})`,
        `Science (Max ${subjectMax('science')})`,
      ];
      const rows = classBucket.items.map((r) => {
        const entry = marksDraft[r.id];
        return [
          r.hallTicketNo,
          r.studentName,
          r.classStudying,
          entry?.maths ?? '',
          entry?.science ?? '',
        ];
      });
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      ws['!cols'] = [{ wch: 16 }, { wch: 28 }, { wch: 12 }, { wch: 16 }, { wch: 18 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Marks Entry');
      const fileSlug = (config.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');
      const classSlug = classBucket.groupLabel.replace(/[^a-z0-9-_]/gi, '');
      XLSX.writeFile(wb, `${fileSlug}_${classSlug}_Marks_Template.xlsx`);
      toast.success(`${classBucket.groupLabel} marks template downloaded! Fill it and upload.`);
    } catch {
      toast.error('Failed to download template');
    }
  };

  // Downloads a blank (empty) printable marks sheet for the selected class so
  // marks can be filled in by hand.
  const handleDownloadEmptyMarksPDF = async () => {
    const classBucket = marksClassBuckets.find((b) => b.groupKey === selectedMarksClass);
    if (!classBucket) {
      toast.error('Select a class first');
      return;
    }
    try {
      await downloadEmptyMarksSheetPDF({
        registrations: classBucket.items,
        config,
        passLabel,
        classLabel: classBucket.groupLabel,
        subjectLabels: SUBJECT_MARKS.map((s) => s.short),
        totalLabel: 'TOTAL',
      });
      toast.success(`${classBucket.groupLabel} blank marks sheet downloaded!`);
    } catch {
      toast.error('Failed to download blank marks sheet');
    }
  };

  // Reads an uploaded Excel sheet and merges Maths/Science marks into the draft,
  // matching each row to a candidate by Hall Ticket No.
  const handleMarksExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingMarksExcel(true);
    try {
      const XLSX = await import('xlsx');
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      if (!sheet) throw new Error('The file has no sheets');
      const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      if (rows.length === 0) throw new Error('No data rows found in the file');

      const byHall = new Map<string, TalentTestRegistrationData>();
      registrations.forEach((r) =>
        byHall.set(String(r.hallTicketNo || '').trim().toUpperCase(), r)
      );

      const normalizeHeader = (k: string) => k.toLowerCase().replace(/[^a-z]/g, '');
      const nextDraft: Record<string, MarksDraftEntry> = { ...marksDraft };
      const unmatched: string[] = [];
      let updated = 0;

      rows.forEach((row) => {
        const keys = Object.keys(row);
        const pickKey = (needles: string[]) =>
          keys.find((k) => needles.some((n) => normalizeHeader(k).includes(n)));
        const hallKey = pickKey(['hallticket', 'hall']);
        const mathsKey = pickKey(['maths', 'math']);
        const scienceKey = pickKey(['science', 'sci']);

        const hall = hallKey ? String(row[hallKey] ?? '').trim().toUpperCase() : '';
        if (!hall) return;
        const reg = byHall.get(hall);
        if (!reg) {
          unmatched.push(hall);
          return;
        }

        const current = nextDraft[reg.id] || { maths: '', science: '' };
        const readSubject = (key: string | undefined, subject: 'maths' | 'science') => {
          const raw = key ? String(row[key] ?? '').trim() : '';
          if (raw === '') return current[subject];
          const parsed = parseDraftNumber(raw, subjectMax(subject));
          return parsed === null ? current[subject] : String(parsed);
        };

        nextDraft[reg.id] = {
          maths: readSubject(mathsKey, 'maths'),
          science: readSubject(scienceKey, 'science'),
        };
        updated += 1;
      });

      if (updated === 0) {
        toast.error('No matching hall ticket numbers found in the file');
      } else {
        setMarksDraft(nextDraft);
        toast.success(
          `Imported marks for ${updated} candidate(s).${
            unmatched.length ? ` ${unmatched.length} row(s) skipped (hall ticket not found).` : ''
          } Click Save Marks to apply.`
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to read the Excel file');
    } finally {
      setUploadingMarksExcel(false);
    }
  };

  const handleConfigAssetUpload = async (
    file: File,
    field: 'qrCodeUrl' | 'posterUrl' | 'heroImageUrl' | 'convenorSignatureUrl'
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
      if (field === 'convenorSignatureUrl') {
        setSettingsForm((prev) => ({
          ...prev,
          formConfig: {
            ...(prev.formConfig || {}),
            convenorSignatureUrl: url,
          },
        }));
      } else {
        setSettingsForm((prev) => ({ ...prev, [field]: url }));
      }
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

      const orderedRegistrations = includeMarks
        ? meritBuckets.flatMap((bucket) => bucket.items)
        : filteredRegistrations;

      const rows = orderedRegistrations.map((r, i) =>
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
    await exportStructuredRegisterPDF({
      registrations: filteredRegistrations,
      config,
      passLabel,
      groupBy,
      filterSummary: filterSummaryText,
    });
    toast.success('Registration Register PDF downloaded!');
  };

  const exportMeritListPDF = async () => {
    const rankedBuckets = meritBuckets;
    const totalRanked = meritCount;

    if (totalRanked === 0) {
      toast.error('Enter marks first to export Merit List PDF');
      return;
    }

    const jspdfModule: any = await import('jspdf');
    const jsPDF = jspdfModule.jsPDF || jspdfModule.default || jspdfModule;
    const autoTableModule: any = await import('jspdf-autotable');
    const autoTable = autoTableModule.default || autoTableModule;

    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const centerX = pageWidth / 2;
    const classLabel = classFilter === 'ALL' ? '' : classFilter;

    doc.setFontSize(14);
    doc.setTextColor(30, 27, 75);
    doc.setFont('helvetica', 'bold');
    doc.text((school.schoolName || SCHOOL_NAME).toUpperCase(), centerX, 13, {
      align: 'center',
      maxWidth: pageWidth - 24,
    });

    const schoolAddr = school.schoolAddress || school.address || '';
    if (schoolAddr) {
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(schoolAddr, centerX, 18, { align: 'center', maxWidth: pageWidth - 24 });
    }

    doc.setDrawColor(67, 56, 202);
    doc.setLineWidth(0.5);
    doc.line(12, 22, pageWidth - 12, 22);

    doc.setFontSize(11.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text('OFFICIAL MERIT RANK LIST', centerX, 28.5, { align: 'center', maxWidth: pageWidth - 24 });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(67, 56, 202);
    doc.text(
      `${classLabel ? `${classLabel} — ` : ''}${(config.title || 'EVENT').toUpperCase()} (${totalRanked} Candidates · ${rankedBuckets.length} ${rankedBuckets.length === 1 ? 'Class' : 'Classes'})`,
      centerX,
      34,
      { align: 'center', maxWidth: pageWidth - 24 }
    );

    const body: any[] = [];
    rankedBuckets.forEach((bucket) => {
      const avgMarks = bucket.items.length
        ? bucket.items.reduce((acc, r) => acc + Number(r.marksObtained || 0), 0) / bucket.items.length
        : 0;
      body.push([
        {
          content: `${bucket.groupLabel.toUpperCase()} — ${bucket.items.length} Candidates · Avg ${avgMarks.toFixed(1)}`,
          colSpan: 6,
          styles: {
            fillColor: [30, 27, 75],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 8.5,
            halign: 'left',
            cellPadding: 2,
          },
        },
      ]);
      bucket.items.forEach((r) => {
        body.push([
          r.rank ? `#${r.rank}` : '-',
          r.hallTicketNo,
          r.studentName,
          r.classStudying,
          r.schoolName,
          `${r.marksObtained}/${r.maxMarks || 100}`,
        ]);
      });
    });

    autoTable(doc, {
      head: [['Rank', `${passLabel} No`, 'Candidate Name', 'Class', 'School Name', 'Marks']],
      body,
      startY: 38,
      theme: 'grid',
      margin: { left: 12, right: 12, top: 12, bottom: 16 },
      styles: {
        fontSize: 8.5,
        cellPadding: 2.2,
        overflow: 'linebreak',
        valign: 'middle',
        lineColor: [226, 232, 240],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [67, 56, 202],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        halign: 'center',
        fontSize: 8.5,
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 15, halign: 'center', fontStyle: 'bold', textColor: [100, 116, 139] },
        1: { cellWidth: 31, font: 'courier', fontStyle: 'bold', textColor: [30, 27, 75] },
        2: { cellWidth: 51, fontStyle: 'bold', textColor: [15, 23, 42] },
        3: { cellWidth: 20, halign: 'center', fontStyle: 'bold' },
        4: { cellWidth: 45, textColor: [71, 85, 105] },
        5: { cellWidth: 24, halign: 'center', fontStyle: 'bold', textColor: [4, 120, 87] },
      },
      didDrawPage: (data: any) => {
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(148, 163, 184);
        doc.text(`Generated on ${new Date().toLocaleDateString('en-IN')}`, 12, pageHeight - 6);
        doc.text(`Page ${data.pageNumber} of ${doc.getNumberOfPages()}`, pageWidth - 12, pageHeight - 6, {
          align: 'right',
        });
      },
    });

    const fileSlug = (config.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');
    const classSlug = classLabel ? `_${classLabel.replace(/[^a-z0-9-_]+/gi, '_')}` : '_AllClasses';
    doc.save(`${fileSlug}_Merit_List${classSlug}.pdf`);
    toast.success('Merit List PDF downloaded!');
  };

  const passLabel = toTitleCase(config.passTitle, 'Hall Ticket');
  const customFieldDefs = config.formConfig?.customFields || [];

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

      <div className="p-4 sm:p-6 space-y-4">
        {/* Optional Compact Multi-Event Switcher (Only when multiple events exist) */}
        {events.length > 1 && (
          <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-2.5 flex items-center gap-2 overflow-x-auto shadow-2xs">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 pr-2 border-r border-slate-200 shrink-0">
              Events ({events.length})
            </span>
            {events.map((ev) => {
              const isSelected = ev.id === selectedEventId;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => handleSelectEvent(ev.id || '1')}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-[#0B63CE] text-white border-[#0B63CE] shadow-2xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-[#0B63CE]'
                  }`}
                >
                  <span>{ev.title}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black tabular-nums ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                    }`}
                  >
                    {ev.registrationCount ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* ══ OVERVIEW DASHBOARD (100% Exact Screenshot Match Layout) ══ */}
        {activeTab === 'OVERVIEW' && (
          <div className="space-y-4">
            {/* 1. Top 4 Pastel Summary KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Registered */}
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/office-tools/ramanujan-talent-test/registrations?eventId=${encodeURIComponent(
                      selectedEventId
                    )}&filter=ALL`
                  )
                }
                className="text-left px-5 py-4 rounded-2xl bg-[#EAF3FF] border border-[#CFE2FF] shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-white/75 border border-blue-200/70 flex items-center justify-center shrink-0">
                  <Users className="w-7 h-7 text-[#0B63CE]" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#1E3A8A]">Total Registered</div>
                  <div className="text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums leading-tight mt-0.5">
                    {stats.total}
                  </div>
                </div>
              </button>

              {/* Verified */}
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/office-tools/ramanujan-talent-test/registrations?eventId=${encodeURIComponent(
                      selectedEventId
                    )}&filter=VERIFIED`
                  )
                }
                className="text-left px-5 py-4 rounded-2xl bg-[#FEF6DC] border border-[#FDE68A] shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-white/75 border border-amber-200/80 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-7 h-7 text-[#D97706]" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#78350F]">Verified</div>
                  <div className="text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums leading-tight mt-0.5">
                    {stats.verified}
                  </div>
                </div>
              </button>

              {/* Pending Payment */}
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/office-tools/ramanujan-talent-test/registrations?eventId=${encodeURIComponent(
                      selectedEventId
                    )}&filter=PENDING_VERIFICATION`
                  )
                }
                className="text-left px-5 py-4 rounded-2xl bg-[#FEECEF] border border-[#FECDD3] shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-white/75 border border-rose-200/80 flex items-center justify-center shrink-0">
                  <Hourglass className="w-7 h-7 text-[#E11D48]" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#881337]">Pending Payment</div>
                  <div className="text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums leading-tight mt-0.5">
                    {stats.pending}
                  </div>
                </div>
              </button>

              {/* Merit List */}
              <button
                type="button"
                onClick={() => setActiveTab('MERIT_LIST')}
                className="text-left px-5 py-4 rounded-2xl bg-[#E7F9EE] border border-[#BBF7D0] shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-white/75 border border-emerald-200/80 flex items-center justify-center shrink-0">
                  <Trophy className="w-7 h-7 text-[#059669]" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#064E3B]">Merit List</div>
                  <div className="text-2xl sm:text-3xl font-black text-[#0F172A] leading-tight mt-0.5">
                    {stats.marksEntered > 0 ? 'Ready' : 'Pending'}
                  </div>
                </div>
              </button>
            </div>

            {/* 2. Event Hero Showcase Card */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 min-w-0 flex-1">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border border-indigo-100 bg-indigo-50 shrink-0 shadow-xs">
                  <img
                    src={resolveFileUrl(
                      config.heroImageUrl || config.posterUrl || 'ramanujan-tribute.svg'
                    )}
                    alt={config.title || 'Srinivasa Ramanujan Talent Test'}
                    className="w-full h-full object-cover object-top"
                  />
                </div>

                <div className="space-y-2.5 min-w-0 flex-1">
                  <h2 className="text-lg sm:text-[22px] font-black text-[#0F172A] tracking-tight leading-snug">
                    {config.title || 'Srinivasa Ramanujan Talent Test'}
                  </h2>

                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                        config.isRegistrationOpen !== false
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {config.isRegistrationOpen !== false
                        ? 'Registrations Open'
                        : 'Registrations Closed'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs font-bold text-[#1E293B]">
                      <Calendar className="w-3.5 h-3.5 text-[#0B63CE]" />
                      {config.examDate || 'To Be Announced'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs font-bold text-[#1E293B]">
                      <Clock className="w-3.5 h-3.5 text-[#0B63CE]" />
                      {config.examTime || '10:00 AM - 12:00 PM'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs font-bold text-[#1E293B]">
                      <MapPin className="w-3.5 h-3.5 text-[#0B63CE]" />
                      {config.venue || school.schoolName || getSchoolBranding().schoolName}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                <span className="px-3.5 py-1.5 rounded-xl bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] text-xs sm:text-sm font-black whitespace-nowrap">
                  {config.isFreeEvent || Number(config.registrationFee || 0) <= 0
                    ? 'Fee: Free'
                    : `Fee: ₹${config.registrationFee}`}
                </span>
                <div className="flex flex-wrap items-center sm:justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('SETTINGS')}
                    className="px-5 py-2.5 rounded-xl bg-[#0B63CE] hover:bg-[#0952AD] text-white text-xs sm:text-sm font-black shadow-xs transition cursor-pointer whitespace-nowrap"
                  >
                    View / Manage
                  </button>
                </div>
              </div>
            </div>

            {/* 3. Horizontal Action Navigation Strip */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowWalkInModal(true)}
                className="py-4 px-3 flex flex-col items-center justify-center gap-2 hover:bg-indigo-50/70 transition cursor-pointer group"
              >
                <Plus className="w-6 h-6 text-indigo-600 group-hover:scale-110 transition-transform" />
                <span className="text-xs sm:text-sm font-bold text-indigo-900">New Registration</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/office-tools/ramanujan-talent-test/enroll?eventId=${encodeURIComponent(
                      selectedEventId
                    )}&from=studio`
                  )
                }
                className="py-4 px-3 flex flex-col items-center justify-center gap-2 hover:bg-emerald-50/70 transition cursor-pointer group"
              >
                <GraduationCap className="w-6 h-6 text-emerald-600 group-hover:scale-110 transition-transform" />
                <span className="text-xs sm:text-sm font-bold text-[#1E293B]">Enroll School Students</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/office-tools/ramanujan-talent-test/registrations?eventId=${encodeURIComponent(
                      selectedEventId
                    )}&filter=ALL`
                  )
                }
                className="py-4 px-3 flex flex-col items-center justify-center gap-2 hover:bg-blue-50/50 transition cursor-pointer group"
              >
                <Users className="w-6 h-6 text-[#0B63CE] group-hover:scale-110 transition-transform" />
                <span className="text-xs sm:text-sm font-bold text-[#1E293B]">Registrations</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/office-tools/ramanujan-talent-test/hall-tickets?eventId=${encodeURIComponent(
                      selectedEventId
                    )}`
                  )
                }
                className="py-4 px-3 flex flex-col items-center justify-center gap-2 hover:bg-violet-50/70 transition cursor-pointer group"
              >
                <Ticket className="w-6 h-6 text-violet-600 group-hover:scale-110 transition-transform" />
                <span className="text-xs sm:text-sm font-bold text-[#1E293B]">Hall Tickets</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedMarksClass(null);
                  setActiveTab('MARKS');
                }}
                className="py-4 px-3 flex flex-col items-center justify-center gap-2 hover:bg-blue-50/50 transition cursor-pointer group"
              >
                <Pencil className="w-6 h-6 text-[#0B63CE] group-hover:scale-110 transition-transform" />
                <span className="text-xs sm:text-sm font-bold text-[#1E293B]">Enter Marks</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('MERIT_LIST')}
                className="py-4 px-3 flex flex-col items-center justify-center gap-2 hover:bg-blue-50/50 transition cursor-pointer group"
              >
                <ClipboardList className="w-6 h-6 text-[#0B63CE] group-hover:scale-110 transition-transform" />
                <span className="text-xs sm:text-sm font-bold text-[#1E293B]">Merit List</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('REGISTRATIONS')}
                className="col-span-2 sm:col-span-1 py-4 px-3 flex flex-col items-center justify-center gap-2 hover:bg-blue-50/50 transition cursor-pointer group"
              >
                <BarChart2 className="w-6 h-6 text-[#0B63CE] group-hover:scale-110 transition-transform" />
                <span className="text-xs sm:text-sm font-bold text-[#1E293B]">Reports</span>
              </button>
            </div>

          </div>
        )}

        {/* ══ SUB-WORKSPACES: REPORTS / VILLAGE-TEACHER PRINT / MARKS / MERIT LIST ══ */}
        {activeTab === 'MERIT_LIST' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('OVERVIEW')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-extrabold cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Overview
                </button>
                <h3 className="text-base font-black text-slate-900">
                  Official Merit Rank List — {config.title}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 shadow-2xs">
                  <GraduationCap className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-700 cursor-pointer outline-none"
                    title="Filter merit list by class"
                  >
                    <option value="ALL">All Classes ({meritBuckets.length})</option>
                    {facets.classes.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label} ({c.count})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('MARKS')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Marks
                </button>
                <button
                  type="button"
                  onClick={exportMeritListPDF}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0B63CE] hover:bg-[#0952AD] text-white text-xs font-black cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Merit PDF
                </button>
                <button
                  type="button"
                  onClick={() => exportExcel(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Merit Excel
                </button>
              </div>
            </div>

            {(() => {
              if (meritCount === 0) {
                return (
                  <div className="p-14 text-center space-y-3">
                    <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
                    <p className="text-sm font-black text-slate-800">Merit List Not Computed Yet</p>
                    <p className="text-xs text-slate-500">Enter candidate marks first to generate class-wise merit ranks.</p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('MARKS')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B63CE] text-white text-xs font-black cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Go to Enter Marks
                    </button>
                  </div>
                );
              }
              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
                        <th className="py-3 px-4 text-center w-20 text-[#1E293B]">Rank</th>
                        <th className="py-3 px-4 text-[#1E293B]">{passLabel} No</th>
                        <th className="py-3 px-4 text-[#1E293B]">Candidate Name</th>
                        <th className="py-3 px-4 text-[#1E293B]">Class</th>
                        <th className="py-3 px-4 text-[#1E293B]">School &amp; Village</th>
                        <th className="py-3 px-4 text-right text-[#1E293B]">Marks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {meritBuckets.map((bucket) => {
                        const bucketAvg = bucket.items.length
                          ? bucket.items.reduce((acc, r) => acc + Number(r.marksObtained || 0), 0) /
                            bucket.items.length
                          : 0;
                        return (
                          <React.Fragment key={bucket.groupKey}>
                            <tr className="bg-[#1E1B4B]">
                              <td colSpan={6} className="py-2.5 px-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[11px] font-black uppercase tracking-wider text-white">
                                    {bucket.groupLabel} — {bucket.items.length} Candidates
                                  </span>
                                  <span className="text-[11px] font-bold text-indigo-200">
                                    Class Average: {bucketAvg.toFixed(1)}
                                  </span>
                                </div>
                              </td>
                            </tr>
                            {bucket.items.map((reg) => (
                              <tr key={reg.id} className="hover:bg-slate-50">
                                <td className="py-3 px-4 text-center font-black">
                                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 text-xs">
                                    #{reg.rank || '-'}
                                  </span>
                                </td>
                                <td className="py-3 px-4 font-mono font-bold text-[#0B63CE]">{reg.hallTicketNo}</td>
                                <td className="py-3 px-4 font-black text-slate-900">{reg.studentName}</td>
                                <td className="py-3 px-4 font-bold text-slate-700">{reg.classStudying}</td>
                                <td className="py-3 px-4 text-slate-600">
                                  {reg.schoolName}
                                  {reg.village ? ` · ${reg.village}` : ''}
                                </td>
                                <td className="py-3 px-4 text-right font-black text-emerald-700">
                                  {reg.marksObtained} / {reg.maxMarks || 100}
                                </td>
                              </tr>
                            ))}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        )}

        {activeTab === 'REGISTRATIONS' && (
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-[0_14px_34px_-10px_rgba(79,70,229,0.10)] overflow-hidden">
            {/* Unified Header: Back + Tabs on Left + Action Buttons on Right */}
            <div className="px-4 py-3.5 bg-gradient-to-r from-[#EEF2FF]/60 via-white to-[#ECFDF5]/50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
              {/* Step Tabs */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('OVERVIEW')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-extrabold bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 cursor-pointer transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Overview
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('REGISTRATIONS')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer border ${
                    activeTab === 'REGISTRATIONS'
                      ? 'bg-[#0B63CE] text-white border-[#0B63CE] shadow-sm'
                      : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
                  }`}
                >
                  <BarChart2 className="w-3.5 h-3.5" />
                  <span>Reports &amp; Grouped Print</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      activeTab === 'REGISTRATIONS'
                        ? 'bg-white/20 text-white'
                        : 'bg-indigo-50 text-indigo-700'
                    }`}
                  >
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
                  <span>Marks &amp; Merit Ranks</span>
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
                  <span>Manage Event &amp; Share</span>
                </button>
              </div>

              {/* Action Buttons for Registrations */}
              {activeTab === 'REGISTRATIONS' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/office-tools/ramanujan-talent-test/enroll?eventId=${encodeURIComponent(
                          selectedEventId
                        )}&from=studio`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition cursor-pointer"
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    Enroll School Students
                  </button>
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
                    onClick={() => {
                      if (filteredRegistrations.length === 0) {
                        toast.error('No records to print');
                        return;
                      }
                      printStructuredRegisterA4({
                        registrations: filteredRegistrations,
                        config,
                        school,
                        passLabel,
                        groupBy,
                        filterSummary: filterSummaryText,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-black transition cursor-pointer shadow-2xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print A4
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
                    onClick={() => exportExcel(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold transition cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Excel
                  </button>
                </div>
              )}
            </div>

            {/* Unified Search, Village, Reference Teacher, Sort & Group Strip */}
            <div className="px-4 py-3.5 bg-[#FAF9FF] border-b border-slate-200/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
                  <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={`Search ${passLabel} No, student, father, mobile, village, or teacher...`}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400 shadow-2xs"
                    />
                  </div>

                  {/* Village / Town Filter */}
                  <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 shadow-2xs">
                    <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <select
                      value={villageFilter}
                      onChange={(e) => setVillageFilter(e.target.value)}
                      className="bg-transparent text-xs font-bold text-slate-700 cursor-pointer outline-none max-w-[165px]"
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
                      className="bg-transparent text-xs font-bold text-slate-700 cursor-pointer outline-none max-w-[180px]"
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

              {activeTab === 'REGISTRATIONS' && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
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
                  <div className="text-xs font-bold text-slate-500">
                    Showing <span className="font-black text-slate-900">{filteredRegistrations.length}</span> of{' '}
                    <span className="font-black text-slate-900">{registrations.length}</span> candidates
                  </div>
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
                        <table className="custom-report-table w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#7C3AED] text-white text-[11px] font-black uppercase tracking-wider">
                              <th className="!text-white px-4 py-3.5 text-center w-12">#</th>
                              <th className="!text-white px-4 py-3.5">{passLabel} No &amp; Source</th>
                              <th className="!text-white px-4 py-3.5">Candidate Identity</th>
                              <th className="!text-white px-4 py-3.5">Class, School &amp; Town</th>
                              <th className="!text-white px-4 py-3.5">Payment &amp; Verification</th>
                              <th className="!text-white px-4 py-3.5 text-right">Hall Ticket &amp; Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs">
                            {bucket.items.map((reg, idx) => {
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
                    ))}
                  </div>
                )}
              </>
            )}

          </div>
        )}

        {/* ── MARKS ENTRY (CLASS-WISE SUBJECT ENTRY) ── */}
        {activeTab === 'MARKS' && (
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-[0_14px_34px_-10px_rgba(124,58,237,0.12)] overflow-hidden">
            {/* Header: Back + title + actions */}
            <div className="px-4 py-3.5 bg-gradient-to-r from-[#F5F3FF]/70 via-white to-[#FDF2F8]/60 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('OVERVIEW')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-extrabold bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 cursor-pointer transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Overview
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadMarksTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-extrabold cursor-pointer transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Excel Template
                </button>
                <button
                  type="button"
                  onClick={handleDownloadEmptyMarksPDF}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold cursor-pointer transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Blank PDF
                </button>
                <label
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-extrabold transition ${
                    uploadingMarksExcel ? 'opacity-60 cursor-wait' : 'cursor-pointer'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  {uploadingMarksExcel ? 'Reading Excel...' : 'Upload Excel'}
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    disabled={uploadingMarksExcel}
                    onChange={handleMarksExcelUpload}
                  />
                </label>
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
            </div>

            {loading ? (
              <div className="p-16 text-center space-y-2">
                <RefreshCw className="w-7 h-7 text-violet-500 animate-spin mx-auto" />
                <p className="text-xs font-bold text-slate-500">Loading candidates...</p>
              </div>
            ) : registrations.length === 0 ? (
              <div className="p-16 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-violet-50 text-violet-500 flex items-center justify-center mx-auto">
                  <Pencil className="w-7 h-7" />
                </div>
                <h4 className="text-sm font-black text-slate-800">No Candidates Yet</h4>
                <p className="text-xs font-medium text-slate-500 max-w-md mx-auto">
                  Add or enroll students first, then enter their Maths and Science marks here.
                </p>
              </div>
            ) : selectedMarksClass === null ? (
              /* Class picker — visible immediately when the page opens */
              <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {marksClassBuckets.map((bucket) => {
                  const filled = bucket.items.filter(
                    (r) => draftTotal(marksDraft[r.id]) !== null
                  ).length;
                  return (
                    <button
                      key={bucket.groupKey}
                      type="button"
                      onClick={() => setSelectedMarksClass(bucket.groupKey)}
                      className="text-left p-4 rounded-2xl border border-slate-200 bg-white hover:border-violet-300 hover:bg-violet-50/40 transition cursor-pointer group shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-white flex items-center justify-center shadow-xs">
                          <GraduationCap className="w-5 h-5" />
                        </span>
                        <Eye className="w-4 h-4 text-slate-300 group-hover:text-violet-500 transition" />
                      </div>
                      <div className="mt-2.5 text-sm font-black text-slate-900">{bucket.groupLabel}</div>
                      <div className="text-[11px] font-bold text-slate-500">
                        {bucket.items.length} Candidate{bucket.items.length !== 1 ? 's' : ''}
                      </div>
                      <span className="inline-flex mt-2 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-extrabold">
                        Marks Filled: {filled}/{bucket.items.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              (() => {
                const bucket = marksClassBuckets.find((b) => b.groupKey === selectedMarksClass);
                if (!bucket) return null;
                const filled = bucket.items.filter(
                  (r) => draftTotal(marksDraft[r.id]) !== null
                ).length;
                return (
                  <div>
                    <div className="px-4 py-3 bg-gradient-to-r from-violet-50 via-slate-50 to-pink-50/60 border-y border-violet-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedMarksClass(null)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-extrabold cursor-pointer transition"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          Classes
                        </button>
                        <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-white flex items-center justify-center shadow-xs">
                          <GraduationCap className="w-4 h-4" />
                        </span>
                        <h4 className="text-sm font-black text-slate-900">{bucket.groupLabel}</h4>
                        <span className="px-2.5 py-0.5 rounded-full bg-white border border-violet-200 text-violet-800 text-[11px] font-black">
                          {bucket.items.length} Candidate{bucket.items.length !== 1 ? 's' : ''}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-extrabold">
                          Marks Filled: {filled}/{bucket.items.length}
                        </span>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[1040px]">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-500">
                            <th className="px-4 py-3 w-32">{passLabel} No</th>
                            <th className="px-4 py-3">Candidate Name</th>
                            <th className="px-4 py-3 w-48">Father Name</th>
                            <th className="px-4 py-3 text-center w-24">Class</th>
                            <th className="px-4 py-3 text-center w-32">Maths /{subjectMax('maths')}</th>
                            <th className="px-4 py-3 text-center w-32">Science /{subjectMax('science')}</th>
                            <th className="px-4 py-3 text-center w-32">Total /{TOTAL_MAX_MARKS}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {bucket.items.map((reg) => {
                            const entry = marksDraft[reg.id] || { maths: '', science: '' };
                            const total = draftTotal(entry);
                            return (
                              <tr key={reg.id} className="hover:bg-violet-50/35">
                                <td className="px-4 py-3 font-mono font-bold text-[#5B21B6]">
                                  {reg.hallTicketNo}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-2.5">
                                    {reg.photoUrl && (
                                      <img
                                        src={resolveFileUrl(reg.photoUrl)}
                                        alt={reg.studentName}
                                        className="w-8 h-9 rounded-lg object-cover border border-violet-200 shrink-0"
                                      />
                                    )}
                                    <span className="font-extrabold text-slate-900">{reg.studentName}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 font-bold text-slate-700">{reg.fatherName || '-'}</td>
                                <td className="px-4 py-3 text-center font-bold text-slate-700">{reg.classStudying}</td>
                                <td className="px-4 py-3 text-center">
                                  <input
                                    type="number"
                                    min={0}
                                    max={subjectMax('maths')}
                                    step="0.5"
                                    value={entry.maths}
                                    placeholder="0"
                                    onChange={(e) => updateMarksDraft(reg.id, 'maths', e.target.value)}
                                    className="w-24 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 text-center focus:bg-white focus:border-violet-500 outline-none"
                                  />
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <input
                                    type="number"
                                    min={0}
                                    max={subjectMax('science')}
                                    step="0.5"
                                    value={entry.science}
                                    placeholder="0"
                                    onChange={(e) => updateMarksDraft(reg.id, 'science', e.target.value)}
                                    className="w-24 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 text-center focus:bg-white focus:border-violet-500 outline-none"
                                  />
                                </td>
                                <td className="px-4 py-3 text-center">
                                  {total === null ? (
                                    <span className="text-slate-300 font-bold">—</span>
                                  ) : (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black tabular-nums">
                                      {total} / {TOTAL_MAX_MARKS}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}

        {activeTab === 'SETTINGS' && (
          /* ── CONTENT C: EVENT MANAGEMENT & SHARE STUDIO ── */
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('OVERVIEW')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Overview
                </button>
                <span className="text-xs sm:text-sm font-black text-slate-900">
                  Manage Event &amp; Public Link
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 bg-indigo-50/70 border border-indigo-200 rounded-xl px-2.5 py-1">
                  <Globe className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span className="text-[11px] font-mono font-bold text-slate-700 truncate max-w-[190px]">
                    {publicUrl}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPublicLink}
                    className="px-2 py-1 rounded-lg bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10.5px] font-black cursor-pointer"
                  >
                    {copiedLink ? 'Copied' : 'Copy'}
                  </button>
                  <a
                    href={publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-black"
                  >
                    Open
                  </a>
                </div>
                <button
                  type="button"
                  onClick={handlePublishToWebsite}
                  disabled={publishingLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {publishingLink ? 'Publishing...' : 'Publish to Website'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
              </div>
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
              schoolPrincipalSignatureUrl={school.principalSignatureUrl}
            />
          </div>
        )}
      </div>

      {/* ── MODAL 1: CREATE NEW EVENT / TEST ── */}
      {showCreateModal && (
        <CreateEventModal
          existingEvents={events}
          defaultWebsiteUrl={config.publicWebsiteUrl || (typeof window !== 'undefined' ? window.location.origin : '')}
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

      {/* ── MODAL 2: FULL-SCREEN PAYMENT SCREENSHOT REVIEW ── */}
      <PaymentProofLightboxModal
        registration={previewScreenshot}
        proofUrl={
          previewScreenshot
            ? resolveFileUrl(
                previewScreenshot.paymentScreenshotUrl ||
                  (previewScreenshot as any).paymentProofUrl
              )
            : ''
        }
        passLabel={passLabel}
        onClose={() => setPreviewScreenshot(null)}
        onVerify={(reg, status) => handleVerifyPayment(reg, status)}
      />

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
