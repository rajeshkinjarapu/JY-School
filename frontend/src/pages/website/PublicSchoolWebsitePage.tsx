import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  LogIn,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  PlayCircle,
  Printer,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { getPhotoUrl } from '../../utils/photo';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import {
  DEFAULT_FOOTER_CONFIG,
  DEFAULT_HOME_CONFIG,
  DEFAULT_PAGES_CONFIG,
  type WebsiteFooterConfig,
  type WebsiteHomeConfig,
  type WebsitePagesConfig,
} from '../settings/websiteCmsTypes';

interface PublicSchoolProfile {
  schoolId?: string | null;
  schoolCode: string;
  schoolName: string;
  tagline?: string;
  boardType?: string;
  city?: string;
  state?: string;
  logoUrl?: string;
  address?: string;
  phone?: string;
  email?: string;
  customDomain?: string;
  isPrimary?: boolean;
}

interface WebsitePayload {
  schoolProfile?: PublicSchoolProfile;
  settings?: any;
  stats?: any[];
  programs?: any[];
  testimonials?: any[];
  news?: any[];
  navLinks?: any[];
  customPages?: any[];
  media?: any[];
  downloads?: any[];
  toppers?: any[];
  publicExams?: any[];
  admitCardExams?: any[];
  nextUpcomingExam?: { title: string; term: string; dateIso: string; source: string } | null;
  talentTestConfig?: {
    title?: string;
    examDate?: string;
    examTime?: string;
    registrationFee?: number;
    isRegistrationOpen?: boolean;
  } | null;
  faculty?: any[];
  erpCounts?: { studentsCount: number; teachersCount: number; classesCount: number };
  paymentConfig?: {
    schoolName?: string;
    upiId?: string | null;
    qrCodeUrl?: string | null;
    bankName?: string | null;
    bankAccountNumber?: string | null;
    bankIfsc?: string | null;
  } | null;
}

type PortalTab = 'results' | 'hallticket' | 'fees' | 'attendance' | 'admission';

function renderCmsIcon(iconName?: string, cls = 'w-5 h-5') {
  const key = String(iconName || '').toLowerCase();
  if (key.includes('trophy') || key.includes('award')) return <Trophy className={cls} />;
  if (key.includes('book')) return <BookOpen className={cls} />;
  if (key.includes('school') || key.includes('landmark') || key.includes('building')) return <Building2 className={cls} />;
  if (key.includes('users') || key.includes('people')) return <Users className={cls} />;
  if (key.includes('pen') || key.includes('user-plus')) return <UserPlus className={cls} />;
  if (key.includes('flask') || key.includes('dna') || key.includes('atom') || key.includes('robot')) return <Sparkles className={cls} />;
  if (key.includes('heart') || key.includes('shield')) return <ShieldCheck className={cls} />;
  if (key.includes('laptop') || key.includes('tv')) return <Globe className={cls} />;
  return <GraduationCap className={cls} />;
}

const STAT_TONE_CLASSES: Record<string, string> = {
  blue: 'from-blue-600 to-indigo-700',
  indigo: 'from-indigo-600 to-violet-700',
  emerald: 'from-emerald-600 to-teal-700',
  amber: 'from-amber-500 to-orange-600',
  purple: 'from-purple-600 to-fuchsia-700',
  rose: 'from-rose-600 to-pink-700',
};

export const PublicSchoolWebsitePage: React.FC = () => {
  const { schoolCode: paramCode } = useParams<{ schoolCode?: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);
  const [data, setData] = useState<WebsitePayload | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [activeFaqId, setActiveFaqId] = useState<string | null>(null);
  const [mediaFilter, setMediaFilter] = useState<'ALL' | 'PHOTO' | 'VIDEO'>('ALL');
  const [selectedCustomPage, setSelectedCustomPage] = useState<any | null>(null);

  // Student Self-Service Portal states
  const [portalTab, setPortalTab] = useState<PortalTab>('results');
  const [portalBusy, setPortalBusy] = useState(false);

  // Results lookup
  const [resRollNo, setResRollNo] = useState('');
  const [resDob, setResDob] = useState('');
  const [resOutput, setResOutput] = useState<any | null>(null);

  // Hall ticket lookup
  const [htRollNo, setHtRollNo] = useState('');
  const [htDob, setHtDob] = useState('');
  const [htExamId, setHtExamId] = useState('');
  const [htOutput, setHtOutput] = useState<any | null>(null);

  // Fee lookup
  const [feeQuery, setFeeQuery] = useState('');
  const [feeMatches, setFeeMatches] = useState<any[]>([]);
  const [feeDetail, setFeeDetail] = useState<any | null>(null);

  // Attendance lookup
  const [attRollNo, setAttRollNo] = useState('');
  const [attDob, setAttDob] = useState('');
  const [attOutput, setAttOutput] = useState<any | null>(null);

  // Online Admission Apply & Status
  const [admForm, setAdmForm] = useState({
    studentName: '',
    fatherName: '',
    motherName: '',
    phone: '',
    classApplied: 'Class 1',
    gender: 'MALE',
    dob: '',
    address: '',
  });
  const [admSubmitted, setAdmSubmitted] = useState<any | null>(null);
  const [admStatusPhone, setAdmStatusPhone] = useState('');
  const [admStatusList, setAdmStatusList] = useState<any[] | null>(null);

  const normalizedCode = useMemo(() => {
    return (paramCode || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  }, [paramCode]);

  const tenantHeaders = useMemo(() => {
    const headers: Record<string, string> = {};
    if (normalizedCode) {
      headers['X-Tenant-Code'] = normalizedCode;
    }
    if (typeof window !== 'undefined' && window.location.hostname) {
      headers['X-Tenant-Host'] = window.location.hostname;
    }
    return headers;
  }, [normalizedCode]);

  useEffect(() => {
    let mounted = true;
    const loadWebsite = async () => {
      try {
        setLoading(true);
        setNotFoundError(null);

        if (normalizedCode) {
          try {
            await api.get(`/api/saas/tenant-info/${encodeURIComponent(normalizedCode)}`);
          } catch (tenantErr: any) {
            if (!mounted) return;
            const msg = tenantErr?.response?.data?.message || `School website "${normalizedCode}" was not found.`;
            setNotFoundError(msg);
            setLoading(false);
            return;
          }
        }

        const res = await api.get<WebsitePayload>('/api/website/data', {
          headers: tenantHeaders,
          params: normalizedCode ? { schoolCode: normalizedCode } : undefined,
        });
        if (!mounted) return;
        const payload = res.data || null;
        setData(payload);

        const defaultHtExam = payload?.admitCardExams?.[0]?.id || '';
        if (defaultHtExam) setHtExamId(defaultHtExam);

        const profileName = payload?.schoolProfile?.schoolName || 'School Website';
        if (typeof document !== 'undefined') {
          document.title = `${profileName} — Official Website`;
        }
      } catch (err: any) {
        if (!mounted) return;
        setNotFoundError(err?.response?.data?.message || 'Unable to load school website.');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadWebsite();
    return () => {
      mounted = false;
    };
  }, [normalizedCode, tenantHeaders]);

  const schoolProfile: PublicSchoolProfile = useMemo(() => {
    const sp = data?.schoolProfile;
    return {
      schoolId: sp?.schoolId || null,
      schoolCode: sp?.schoolCode || normalizedCode || 'SVJY',
      schoolName: sp?.schoolName || 'School Portal',
      tagline: sp?.tagline || '',
      boardType: sp?.boardType || '',
      city: sp?.city || '',
      state: sp?.state || '',
      logoUrl: sp?.logoUrl || '',
      address: sp?.address || data?.settings?.contactAddress || '',
      phone: sp?.phone || data?.settings?.contactPhone || '',
      email: sp?.email || data?.settings?.contactEmail || '',
      customDomain: sp?.customDomain || '',
      isPrimary: sp?.isPrimary ?? true,
    };
  }, [data, normalizedCode]);

  const isClientTenant = schoolProfile.isPrimary === false;

  const settings = data?.settings || {};
  const homeConfig: WebsiteHomeConfig = useMemo(() => {
    const raw = settings?.homeConfig;
    if (!raw || !Array.isArray(raw.slides) || raw.slides.length === 0) {
      if (isClientTenant) {
        return {
          showSlides: true,
          showDockCards: true,
          slides: [
            {
              id: 'tenant-slide-1',
              titleLine1: 'Welcome to',
              titleHighlight: schoolProfile.schoolName,
              titleLine3: schoolProfile.city ? `${schoolProfile.city}${schoolProfile.state ? `, ${schoolProfile.state}` : ''}` : 'Campus & Digital Portal',
              subtitle: settings?.heroDescription || `${schoolProfile.tagline || schoolProfile.boardType || 'Academic Excellence & Holistic Student Development'}`,
              ctaTopLabel: settings?.admissionsBannerTitle || 'Admissions Open',
              ctaBottomLabel: settings?.admissionsYear || '2026 - 2027',
              ctaRoute: '#student-portal',
              imageUrl: settings?.heroImageUrl || '',
              visible: true,
            },
          ],
          dockCards: DEFAULT_HOME_CONFIG.dockCards,
        };
      }
      return DEFAULT_HOME_CONFIG;
    }
    return {
      ...DEFAULT_HOME_CONFIG,
      ...raw,
    };
  }, [settings, isClientTenant, schoolProfile]);

  const visibleSlides = useMemo(
    () => (homeConfig.slides || []).filter((s) => s.visible !== false),
    [homeConfig.slides]
  );

  useEffect(() => {
    if (visibleSlides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % visibleSlides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [visibleSlides.length]);

  const pagesConfig: WebsitePagesConfig = useMemo(() => {
    const raw = settings?.pagesConfig;
    if (!raw) {
      if (isClientTenant) {
        return {
          ...DEFAULT_PAGES_CONFIG,
          visionText: settings?.visionText || DEFAULT_PAGES_CONFIG.visionText,
          missionText: settings?.missionText || DEFAULT_PAGES_CONFIG.missionText,
          historyHeading: `About ${schoolProfile.schoolName}`,
          historyText: `${schoolProfile.schoolName}${schoolProfile.city ? ` in ${schoolProfile.city}` : ''} is committed to concept-first academics, disciplined mentorship, and transparent parent communication.`,
          faqs: DEFAULT_PAGES_CONFIG.faqs.filter((f) => f.category !== 'TRANSPORT'),
        };
      }
      return DEFAULT_PAGES_CONFIG;
    }
    return { ...DEFAULT_PAGES_CONFIG, ...raw };
  }, [settings, isClientTenant, schoolProfile]);

  const footerConfig: WebsiteFooterConfig = useMemo(() => {
    const raw = settings?.footerConfig;
    if (!raw) {
      if (isClientTenant) {
        return {
          ...DEFAULT_FOOTER_CONFIG,
          tagline: `${schoolProfile.boardType ? `${schoolProfile.boardType} • ` : ''}${schoolProfile.tagline || 'Concept-First Learning & Connected Parent ERP'}`,
          addressText: schoolProfile.address || [schoolProfile.city, schoolProfile.state].filter(Boolean).join(', ') || 'Main Campus',
          phoneText: schoolProfile.phone || '',
          emailText: schoolProfile.email || '',
          copyrightText: `© ${new Date().getFullYear()} ${schoolProfile.schoolName}. All Rights Reserved.`,
          locationBadgeText: [schoolProfile.city, schoolProfile.state].filter(Boolean).join(', ') || schoolProfile.schoolName,
        };
      }
      return DEFAULT_FOOTER_CONFIG;
    }
    return { ...DEFAULT_FOOTER_CONFIG, ...raw };
  }, [settings, isClientTenant, schoolProfile]);

  const erpLoginPath = `/s/${encodeURIComponent(schoolProfile.schoolCode)}`;
  const siteInitials = useMemo(() => {
    const parts = (schoolProfile.schoolName || 'SC').split(' ').filter(Boolean).slice(0, 2);
    return parts.map((w) => w[0]).join('').toUpperCase() || 'SC';
  }, [schoolProfile.schoolName]);

  const tickerDownloads = useMemo(
    () => (data?.downloads || []).filter((d) => d.isActive !== false && d.isTicker !== false),
    [data?.downloads]
  );

  const visibleStats = useMemo(() => {
    if (Array.isArray(data?.stats) && data!.stats.length > 0) return data!.stats;
    const counts = data?.erpCounts || { studentsCount: 0, teachersCount: 0, classesCount: 0 };
    return [
      { id: 'st-1', label: 'Active Students', value: `${counts.studentsCount || 0}+`, color: 'indigo', icon: 'fa-users' },
      { id: 'st-2', label: 'Qualified Faculty', value: `${counts.teachersCount || 0}+`, color: 'emerald', icon: 'fa-user-tie' },
      { id: 'st-3', label: 'Classes & Sections', value: `${counts.classesCount || 0}`, color: 'amber', icon: 'fa-school' },
      { id: 'st-4', label: 'Published Exams', value: `${(data?.publicExams?.length || 0) + (data?.admitCardExams?.length || 0)}`, color: 'purple', icon: 'fa-trophy' },
    ];
  }, [data]);

  const filteredMedia = useMemo(() => {
    const all = data?.media || [];
    if (mediaFilter === 'ALL') return all;
    return all.filter((m) => String(m.mediaType || '').toUpperCase() === mediaFilter);
  }, [data?.media, mediaFilter]);

  const scrollToSection = (sectionId: string, openPortalTab?: PortalTab) => {
    setMobileMenuOpen(false);
    if (openPortalTab) setPortalTab(openPortalTab);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Self-service lookup handlers
  const handleLookupResult = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setPortalBusy(true);
      const res = await api.post(
        '/api/website/public/results',
        { rollNo: resRollNo, dob: resDob },
        { headers: tenantHeaders }
      );
      setResOutput(res.data || null);
      if (!res.data?.examResults?.length) {
        toast('No published results found for this student yet.');
      }
    } catch (err: any) {
      setResOutput(null);
      toast.error(err?.response?.data?.message || 'Unable to find exam results');
    } finally {
      setPortalBusy(false);
    }
  };

  const handleLookupHallTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!htExamId) {
      toast.error('Please select an exam');
      return;
    }
    try {
      setPortalBusy(true);
      const res = await api.post(
        '/api/website/public/hall-ticket',
        { rollNo: htRollNo, dob: htDob, examId: htExamId },
        { headers: tenantHeaders }
      );
      setHtOutput(res.data || null);
    } catch (err: any) {
      setHtOutput(null);
      toast.error(err?.response?.data?.message || 'Unable to fetch hall ticket');
    } finally {
      setPortalBusy(false);
    }
  };

  const handleLookupFee = async (e?: React.FormEvent, selectedStudentId?: string) => {
    if (e) e.preventDefault();
    try {
      setPortalBusy(true);
      const res = await api.post(
        '/api/website/public/fees/lookup',
        selectedStudentId ? { studentId: selectedStudentId } : { query: feeQuery },
        { headers: tenantHeaders }
      );
      const payload = res.data;
      if (payload?.multipleMatches) {
        setFeeMatches(payload.matches || []);
        setFeeDetail(null);
      } else {
        setFeeMatches([]);
        setFeeDetail(payload || null);
      }
    } catch (err: any) {
      setFeeMatches([]);
      setFeeDetail(null);
      toast.error(err?.response?.data?.message || 'Student fee record not found');
    } finally {
      setPortalBusy(false);
    }
  };

  const handleLookupAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setPortalBusy(true);
      const res = await api.post(
        '/api/website/public/attendance',
        { rollNo: attRollNo, dob: attDob },
        { headers: tenantHeaders }
      );
      setAttOutput(res.data || null);
    } catch (err: any) {
      setAttOutput(null);
      toast.error(err?.response?.data?.message || 'Unable to load attendance report');
    } finally {
      setPortalBusy(false);
    }
  };

  const handleSubmitAdmission = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setPortalBusy(true);
      const res = await api.post(
        '/api/admissions/apply',
        { ...admForm, academicYear: settings?.admissionsYear || '2026-2027' },
        { headers: tenantHeaders }
      );
      setAdmSubmitted(res.data || { studentName: admForm.studentName });
      toast.success('Online admission application submitted!');
      setAdmForm({
        studentName: '',
        fatherName: '',
        motherName: '',
        phone: '',
        classApplied: 'Class 1',
        gender: 'MALE',
        dob: '',
        address: '',
      });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to submit application');
    } finally {
      setPortalBusy(false);
    }
  };

  const handleCheckAdmissionStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setPortalBusy(true);
      const res = await api.get('/api/website/public/admission-status', {
        params: { phone: admStatusPhone },
        headers: tenantHeaders,
      });
      setAdmStatusList(res.data || []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Unable to check status');
    } finally {
      setPortalBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-[#F4F7FC]">
        <LoadingSpinner size="lg" />
        <p className="mt-3 text-sm font-bold text-slate-600">Loading school website...</p>
      </div>
    );
  }

  if (notFoundError) {
    return (
      <div className="h-full w-full overflow-y-auto bg-[#F4F7FC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-lg p-8 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <Building2 className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-black text-slate-900">School Website Unavailable</h1>
          <p className="text-sm text-slate-600">{notFoundError}</p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="px-5 py-2.5 rounded-xl bg-[#0E2666] hover:bg-[#0B1F54] text-white text-xs font-extrabold cursor-pointer transition"
            >
              Go to ERP Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeSlide = visibleSlides[slideIdx] || visibleSlides[0];
  const whatsappClean = String(settings?.whatsappNumber || schoolProfile.phone || '').replace(/\D/g, '');
  const whatsappHref = whatsappClean
    ? `https://wa.me/${whatsappClean.length === 10 ? `91${whatsappClean}` : whatsappClean}?text=${encodeURIComponent(
        `Hello ${schoolProfile.schoolName}, I would like to know more about admissions and school details.`
      )}`
    : '';

  return (
    <div className="h-full w-full overflow-y-auto overflow-x-hidden bg-[#F7F9FC] text-slate-800 scroll-smooth">
      {/* Top Announcements & Helpline Strip */}
      <div className="bg-[#081742] text-blue-100 text-[11px] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0 flex-1 overflow-hidden">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F5C542] text-[#08193A] font-black text-[10px] shrink-0">
              <Sparkles className="w-3 h-3" />
              {tickerDownloads.length > 0 ? 'LATEST CIRCULAR' : `CODE: ${schoolProfile.schoolCode}`}
            </span>
            {tickerDownloads.length > 0 ? (
              <div className="flex items-center gap-4 overflow-x-auto no-scrollbar">
                {tickerDownloads.slice(0, 3).map((d: any) => (
                  <a
                    key={d.id}
                    href={getPhotoUrl(d.fileUrl) || d.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-100 hover:text-[#F5C542] font-semibold truncate whitespace-nowrap"
                  >
                    {d.title}
                  </a>
                ))}
              </div>
            ) : (
              <span className="truncate font-medium text-blue-100/90">
                {schoolProfile.tagline || schoolProfile.boardType || 'Welcome to our official campus portal'}
              </span>
            )}
          </div>

          <div className="hidden md:flex items-center gap-4 shrink-0">
            {schoolProfile.phone && (
              <a href={`tel:${schoolProfile.phone}`} className="inline-flex items-center gap-1 hover:text-white">
                <Phone className="w-3 h-3 text-[#F5C542]" />
                <span>{schoolProfile.phone}</span>
              </a>
            )}
            {schoolProfile.email && (
              <a href={`mailto:${schoolProfile.email}`} className="inline-flex items-center gap-1 hover:text-white">
                <Mail className="w-3 h-3 text-[#F5C542]" />
                <span>{schoolProfile.email}</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Main Branded Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => scrollToSection('hero-section')}
            className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
          >
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-[#0E2666] to-[#1D4ED8] border-2 border-[#F5C542] shadow-sm flex items-center justify-center overflow-hidden shrink-0">
              {schoolProfile.logoUrl || !isClientTenant ? (
                <img
                  src={getPhotoUrl(schoolProfile.logoUrl) || '/logo.png'}
                  alt={schoolProfile.schoolName}
                  className="w-full h-full object-contain bg-white p-0.5"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <span className="text-sm font-black text-[#F5C542]">{siteInitials}</span>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-black text-[#0B1F54] leading-tight truncate">
                {schoolProfile.schoolName}
              </div>
              <div className="text-[11px] font-bold text-slate-500 truncate flex items-center gap-1.5 mt-0.5">
                {schoolProfile.boardType && <span className="text-indigo-700">{schoolProfile.boardType}</span>}
                {schoolProfile.boardType && (schoolProfile.city || schoolProfile.state) && <span>•</span>}
                {(schoolProfile.city || schoolProfile.state) && (
                  <span>{[schoolProfile.city, schoolProfile.state].filter(Boolean).join(', ')}</span>
                )}
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 text-xs font-bold text-slate-700">
            <button type="button" onClick={() => scrollToSection('hero-section')} className="px-3 py-2 rounded-xl hover:bg-slate-100 hover:text-[#0E2666] cursor-pointer">
              Home
            </button>
            <button type="button" onClick={() => scrollToSection('about-section')} className="px-3 py-2 rounded-xl hover:bg-slate-100 hover:text-[#0E2666] cursor-pointer">
              About
            </button>
            <button type="button" onClick={() => scrollToSection('programs-section')} className="px-3 py-2 rounded-xl hover:bg-slate-100 hover:text-[#0E2666] cursor-pointer">
              Academics
            </button>
            <button type="button" onClick={() => scrollToSection('student-portal', 'results')} className="px-3 py-2 rounded-xl hover:bg-slate-100 hover:text-[#0E2666] cursor-pointer">
              Results &amp; Hall Tickets
            </button>
            <button type="button" onClick={() => scrollToSection('faculty-section')} className="px-3 py-2 rounded-xl hover:bg-slate-100 hover:text-[#0E2666] cursor-pointer">
              Faculty
            </button>
            <button type="button" onClick={() => scrollToSection('news-section')} className="px-3 py-2 rounded-xl hover:bg-slate-100 hover:text-[#0E2666] cursor-pointer">
              News &amp; Gallery
            </button>
            <button type="button" onClick={() => scrollToSection('contact-section')} className="px-3 py-2 rounded-xl hover:bg-slate-100 hover:text-[#0E2666] cursor-pointer">
              Contact
            </button>
          </nav>

          {/* Header CTA Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('student-portal', 'fees')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-extrabold cursor-pointer transition"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Pay Fees</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('student-portal', 'admission')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#08193A] text-xs font-black shadow-2xs cursor-pointer transition"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Apply Now</span>
            </button>
            <Link
              to={erpLoginPath}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0E2666] to-[#1D4ED8] hover:from-[#0B1F54] hover:to-[#0E2666] text-white text-xs font-extrabold shadow-sm transition"
            >
              <LogIn className="w-3.5 h-3.5 text-[#F5C542]" />
              <span>ERP Login</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Toggle website navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5 shadow-lg">
            {[
              { label: 'Home', id: 'hero-section' },
              { label: 'About & Vision', id: 'about-section' },
              { label: 'Academic Programs', id: 'programs-section' },
              { label: 'Results & Hall Tickets', id: 'student-portal', tab: 'results' as PortalTab },
              { label: 'Pay School Fees', id: 'student-portal', tab: 'fees' as PortalTab },
              { label: 'Online Admission Form', id: 'student-portal', tab: 'admission' as PortalTab },
              { label: 'Faculty Directory', id: 'faculty-section' },
              { label: 'Gallery & News', id: 'news-section' },
              { label: 'Contact & Campus Map', id: 'contact-section' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => scrollToSection(item.id, item.tab)}
                className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer block"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* HERO SHOWCASE */}
      <section
        id="hero-section"
        className="relative overflow-hidden bg-gradient-to-br from-[#07163E] via-[#0E2666] to-[#173D96] text-white"
      >
        <div
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full opacity-25 blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, #F5C542 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full opacity-20 blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, #38BDF8 0%, transparent 70%)' }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5C542] text-[#08193A] text-xs font-black tracking-wide shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
                {activeSlide?.ctaTopLabel || settings?.admissionsBannerTitle || 'ADMISSIONS OPEN'} •{' '}
                {activeSlide?.ctaBottomLabel || settings?.admissionsYear || '2026 - 2027'}
              </span>
              {data?.nextUpcomingExam && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-blue-100 text-xs font-bold">
                  <Calendar className="w-3.5 h-3.5 text-[#F5C542]" />
                  Next Exam: {data.nextUpcomingExam.title}
                </span>
              )}
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.12]">
                {activeSlide ? (
                  <>
                    <span>{activeSlide.titleLine1} </span>
                    <span className="text-[#F5C542]">{activeSlide.titleHighlight} </span>
                    <span>{activeSlide.titleLine3}</span>
                  </>
                ) : (
                  settings?.heroTitle || schoolProfile.schoolName
                )}
              </h1>
              <p className="text-sm sm:text-base text-blue-100/90 max-w-2xl leading-relaxed">
                {activeSlide?.subtitle || settings?.heroDescription || schoolProfile.tagline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => scrollToSection('student-portal', 'admission')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#F5C542] hover:bg-amber-300 text-[#08193A] text-sm font-black shadow-lg shadow-amber-500/20 cursor-pointer transition"
              >
                <UserPlus className="w-4 h-4" />
                <span>Apply Online</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('student-portal', 'results')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/12 hover:bg-white/20 text-white border border-white/20 text-sm font-extrabold cursor-pointer transition"
              >
                <Award className="w-4 h-4 text-[#F5C542]" />
                <span>Results &amp; Hall Tickets</span>
              </button>
              <Link
                to={erpLoginPath}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-extrabold shadow-md transition"
              >
                <LogIn className="w-4 h-4" />
                <span>Parent / Staff Login</span>
              </Link>
            </div>

            {visibleSlides.length > 1 && (
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev - 1 + visibleSlides.length) % visibleSlides.length)}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  aria-label="Previous slide"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {visibleSlides.map((s, idx) => (
                  <button
                    key={s.id || idx}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === slideIdx ? 'w-7 bg-[#F5C542]' : 'w-2 bg-white/35 hover:bg-white/60'
                    }`}
                    aria-label={`Slide ${idx + 1}`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev + 1) % visibleSlides.length)}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  aria-label="Next slide"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Right Hero Highlight Media or Campus Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 p-4 sm:p-5 shadow-2xl space-y-4">
              {(activeSlide?.imageUrl || settings?.heroImageUrl) ? (
                <div className="rounded-2xl overflow-hidden aspect-video bg-[#081742] border border-white/15">
                  <img
                    src={getPhotoUrl(activeSlide?.imageUrl || settings?.heroImageUrl)}
                    alt={schoolProfile.schoolName}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="rounded-2xl bg-gradient-to-br from-white/15 to-white/5 border border-white/15 p-6 text-center space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-white p-1.5 shadow-md flex items-center justify-center">
                    {schoolProfile.logoUrl || !isClientTenant ? (
                      <img
                        src={getPhotoUrl(schoolProfile.logoUrl) || '/logo.png'}
                        alt={schoolProfile.schoolName}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-xl font-black text-[#0E2666]">{siteInitials}</span>
                    )}
                  </div>
                  <div>
                    <div className="text-lg font-black text-white">{schoolProfile.schoolName}</div>
                    <div className="text-xs text-blue-200 mt-0.5">
                      {[schoolProfile.boardType, schoolProfile.city, schoolProfile.state].filter(Boolean).join(' • ') ||
                        'Official Digital Campus'}
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Dock Shortcuts */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { title: 'Exam Results', icon: Trophy, tab: 'results' as PortalTab },
                  { title: 'Hall Tickets', icon: Ticket, tab: 'hallticket' as PortalTab },
                  { title: 'Pay Fees', icon: CreditCard, tab: 'fees' as PortalTab },
                  { title: 'Attendance', icon: Calendar, tab: 'attendance' as PortalTab },
                  { title: 'Apply Online', icon: UserPlus, tab: 'admission' as PortalTab },
                ].map((q) => (
                  <button
                    key={q.title}
                    type="button"
                    onClick={() => scrollToSection('student-portal', q.tab)}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-left transition cursor-pointer group"
                  >
                    <q.icon className="w-4 h-4 text-[#F5C542] mb-1 group-hover:scale-110 transition-transform" />
                    <div className="text-[11px] font-extrabold text-white leading-tight">{q.title}</div>
                  </button>
                ))}
                <Link
                  to={erpLoginPath}
                  className="p-2.5 rounded-xl bg-[#F5C542] hover:bg-amber-300 text-[#08193A] text-left transition group"
                >
                  <LogIn className="w-4 h-4 mb-1 group-hover:scale-110 transition-transform" />
                  <div className="text-[11px] font-black leading-tight">ERP Portal</div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS STRIP */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6 relative z-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {visibleStats.slice(0, 4).map((st: any) => {
            const grad = STAT_TONE_CLASSES[String(st.color || '').toLowerCase()] || STAT_TONE_CLASSES.indigo;
            return (
              <div
                key={st.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-md p-4 flex items-center gap-3.5"
              >
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${grad} text-white flex items-center justify-center shrink-0 shadow-xs`}>
                  {renderCmsIcon(st.icon, 'w-5 h-5')}
                </div>
                <div className="min-w-0">
                  <div className="text-xl sm:text-2xl font-black text-slate-900 leading-none">{st.value}</div>
                  <div className="text-xs font-bold text-slate-500 mt-1 truncate">{st.label}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ABOUT, VISION, MISSION & PRINCIPAL MESSAGE */}
      <section id="about-section" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-extrabold uppercase tracking-wider">
                <Building2 className="w-3.5 h-3.5" />
                About {schoolProfile.schoolName}
              </span>
              <h2 className="text-2xl font-black text-[#0B1F54] mt-3">{pagesConfig.historyHeading}</h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{pagesConfig.historyText}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-1.5">
                <div className="text-xs font-black uppercase tracking-wider text-indigo-800">Our Vision</div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{pagesConfig.visionText}</p>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100 space-y-1.5">
                <div className="text-xs font-black uppercase tracking-wider text-emerald-800">Our Mission</div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{pagesConfig.missionText}</p>
              </div>
            </div>

            {Array.isArray(pagesConfig.pillars) && pagesConfig.pillars.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {pagesConfig.pillars.map((pil) => (
                  <div key={pil.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#0E2666] text-[#F5C542] flex items-center justify-center shrink-0">
                      {renderCmsIcon(pil.icon, 'w-4 h-4')}
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-slate-900">{pil.title}</div>
                      <div className="text-xs text-slate-600 mt-0.5 leading-snug">{pil.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Principal's Message Card */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#0B2B5E] to-[#143D99] text-white rounded-3xl p-6 sm:p-8 shadow-md flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-2xl bg-white/15 border-2 border-[#F5C542] overflow-hidden flex items-center justify-center shrink-0">
                  {settings?.principalPhotoUrl ? (
                    <img
                      src={getPhotoUrl(settings.principalPhotoUrl)}
                      alt={settings?.principalName || 'Principal'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserCheck className="w-7 h-7 text-[#F5C542]" />
                  )}
                </div>
                <div>
                  <span className="text-[11px] font-black uppercase tracking-widest text-[#F5C542]">
                    Principal&apos;s Desk
                  </span>
                  <h3 className="text-lg font-black text-white">{settings?.principalName || 'Principal'}</h3>
                  <p className="text-xs text-blue-200">{schoolProfile.schoolName}</p>
                </div>
              </div>

              <div className="relative p-4 rounded-2xl bg-white/10 border border-white/15 text-sm text-blue-50 leading-relaxed">
                <Quote className="w-5 h-5 text-[#F5C542] mb-1.5 opacity-80" />
                {settings?.principalMessage ||
                  `Welcome to ${schoolProfile.schoolName}. Together with our dedicated faculty and supportive parents, we guide every child toward academic confidence, strong character, and lifelong curiosity.`}
              </div>
            </div>

            {data?.customPages && data.customPages.filter((p: any) => p.isPublished !== false).length > 0 && (
              <div className="space-y-2 pt-2 border-t border-white/15">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-200">
                  Campus Policies &amp; Handbooks
                </div>
                <div className="flex flex-wrap gap-2">
                  {data.customPages
                    .filter((p: any) => p.isPublished !== false)
                    .slice(0, 4)
                    .map((cp: any) => (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => setSelectedCustomPage(cp)}
                        className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-white border border-white/20 cursor-pointer transition"
                      >
                        {cp.title}
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ACADEMIC PROGRAMS & FEE STRUCTURE */}
      <section id="programs-section" className="bg-white border-y border-slate-200/80 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          {Array.isArray(data?.programs) && data!.programs.length > 0 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="text-xs font-black uppercase tracking-widest text-indigo-600">Curriculum &amp; Streams</span>
                  <h2 className="text-2xl font-black text-[#0B1F54] mt-1">Academic &amp; Co-Curricular Programs</h2>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {data!.programs.map((prog: any) => (
                  <div key={prog.id} className="p-5 rounded-2xl bg-[#F8FAFF] border border-slate-200 hover:border-indigo-300 transition space-y-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0E2666] to-indigo-600 text-[#F5C542] flex items-center justify-center shadow-xs">
                      {renderCmsIcon(prog.icon, 'w-5 h-5')}
                    </div>
                    <h3 className="text-base font-black text-slate-900">{prog.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{prog.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fee Structure Cards */}
          {Array.isArray(pagesConfig.feeCards) && pagesConfig.feeCards.filter((f) => f.visible !== false).length > 0 && (
            <div className="space-y-5">
              <div>
                <span className="text-xs font-black uppercase tracking-widest text-emerald-600">Admissions &amp; Fee Wings</span>
                <h2 className="text-2xl font-black text-[#0B1F54] mt-1">Academic Wings &amp; Fee Highlights</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {pagesConfig.feeCards
                  .filter((f) => f.visible !== false)
                  .map((fc) => (
                    <div key={fc.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase">
                          {fc.wingBadge}
                        </span>
                        <h3 className="text-base font-black text-slate-900">{fc.wingTitle}</h3>
                        <p className="text-xs text-slate-600">{fc.description}</p>
                        <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 inline-block">
                          {fc.highlightNote}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          scrollToSection(
                            'student-portal',
                            fc.ctaRoute?.includes('pay-fees') ? 'fees' : 'admission'
                          )
                        }
                        className="w-full py-2.5 rounded-xl bg-[#0E2666] hover:bg-[#0B1F54] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                      >
                        <span>{fc.ctaLabel || 'Apply / Enquire'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* LIVE STUDENT SELF-SERVICE PORTAL */}
      <section id="student-portal" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#0E2666] border border-blue-200 text-xs font-black uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Live Parent &amp; Student Self-Service
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#0B1F54] mt-2">
              Results, Hall Tickets, Fee Lookup &amp; Online Admissions
            </h2>
          </div>

          {data?.talentTestConfig?.isRegistrationOpen && (
            <button
              type="button"
              onClick={() => navigate(`/talent-test?schoolCode=${encodeURIComponent(schoolProfile.schoolCode)}`)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#08193A] text-xs font-black shadow-xs cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              <span>{data.talentTestConfig.title || 'Talent Test'} Registration</span>
            </button>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden">
          <div className="p-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-2">
            {[
              { id: 'results' as PortalTab, label: 'Exam Results', icon: Award },
              { id: 'hallticket' as PortalTab, label: 'Admit Card / Hall Ticket', icon: Ticket },
              { id: 'fees' as PortalTab, label: 'Pay & Check Fees', icon: CreditCard },
              { id: 'attendance' as PortalTab, label: 'Attendance Report', icon: Calendar },
              { id: 'admission' as PortalTab, label: 'Online Admission Apply', icon: UserPlus },
            ].map((t) => {
              const Icon = t.icon;
              const active = portalTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPortalTab(t.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-extrabold cursor-pointer transition ${
                    active
                      ? 'bg-[#0E2666] text-white shadow-sm'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#F5C542]' : 'text-indigo-600'}`} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-7">
            {/* TAB 1: RESULTS */}
            {portalTab === 'results' && (
              <div className="space-y-6">
                <form onSubmit={handleLookupResult} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Student Roll No *</label>
                    <input
                      required
                      type="text"
                      value={resRollNo}
                      onChange={(e) => setResRollNo(e.target.value)}
                      placeholder="Enter Roll Number"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Date of Birth *</label>
                    <input
                      required
                      type="date"
                      value={resDob}
                      onChange={(e) => setResDob(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={portalBusy}
                    className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-[#0E2666] to-indigo-700 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Search className="w-4 h-4 text-[#F5C542]" />
                    <span>{portalBusy ? 'Checking...' : 'View Exam Results'}</span>
                  </button>
                </form>

                {resOutput?.student && (
                  <div className="space-y-4 border-t border-slate-200 pt-5">
                    <div className="p-4 rounded-2xl bg-[#EEF3FF] border border-blue-200 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-base font-black text-[#0B1F54]">{resOutput.student.name}</div>
                        <div className="text-xs font-bold text-slate-600 mt-0.5">
                          Roll No: {resOutput.student.rollNo} • Class: {resOutput.student.className} • Father: {resOutput.student.fatherName || '—'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-blue-200 text-xs font-bold text-[#0E2666] cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print Marksheet</span>
                      </button>
                    </div>

                    {(resOutput.examResults || []).map((ex: any) => (
                      <div key={ex.examId} className="rounded-2xl border border-slate-200 overflow-hidden">
                        <div className="px-4 py-3 bg-[#0B2B5E] text-white flex flex-wrap items-center justify-between gap-2">
                          <div className="font-extrabold text-sm">
                            {ex.examName} ({ex.term})
                          </div>
                          <div className="text-xs font-black text-[#F5C542]">
                            Total: {ex.totalObtained}/{ex.totalMax} ({ex.percentage}%) • Grade {ex.overallGrade}
                          </div>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                              <tr>
                                <th className="px-4 py-2.5 font-extrabold">Subject</th>
                                <th className="px-4 py-2.5 font-extrabold text-right">Marks Obtained</th>
                                <th className="px-4 py-2.5 font-extrabold text-right">Max Marks</th>
                                <th className="px-4 py-2.5 font-extrabold text-center">Grade</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {(ex.subjects || []).map((sub: any, idx: number) => (
                                <tr key={idx}>
                                  <td className="px-4 py-2.5 font-bold text-slate-800">{sub.subjectName}</td>
                                  <td className="px-4 py-2.5 font-bold text-right">{sub.isAbsent ? 'AB' : sub.marksObtained}</td>
                                  <td className="px-4 py-2.5 text-slate-600 text-right">{sub.maxMarks}</td>
                                  <td className="px-4 py-2.5 text-center font-black text-indigo-700">{sub.grade}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: HALL TICKET */}
            {portalTab === 'hallticket' && (
              <div className="space-y-6">
                <form onSubmit={handleLookupHallTicket} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Exam *</label>
                    <select
                      required
                      value={htExamId}
                      onChange={(e) => setHtExamId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold"
                    >
                      <option value="">Select Published Exam</option>
                      {(data?.admitCardExams || []).map((ex: any) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Roll Number *</label>
                    <input
                      required
                      type="text"
                      value={htRollNo}
                      onChange={(e) => setHtRollNo(e.target.value)}
                      placeholder="Student Roll No"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Date of Birth *</label>
                    <input
                      required
                      type="date"
                      value={htDob}
                      onChange={(e) => setHtDob(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={portalBusy}
                    className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-[#0E2666] to-indigo-700 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Ticket className="w-4 h-4 text-[#F5C542]" />
                    <span>{portalBusy ? 'Loading...' : 'Get Hall Ticket'}</span>
                  </button>
                </form>

                {htOutput?.student && (
                  <div className="border-2 border-slate-300 rounded-2xl p-5 bg-white space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                      <div className="flex items-center gap-3">
                        {htOutput.school?.logoUrl && (
                          <img src={getPhotoUrl(htOutput.school.logoUrl)} alt="Logo" className="w-12 h-12 object-contain" />
                        )}
                        <div>
                          <div className="text-base font-black text-[#0B1F54]">{htOutput.school?.schoolName}</div>
                          <div className="text-xs font-bold text-indigo-700">
                            ADMIT CARD • {htOutput.exam?.name} ({htOutput.exam?.term})
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0E2666] text-white text-xs font-bold cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#F5C542]" />
                        <span>Print Admit Card</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="text-slate-500 font-bold block">Student Name</span>
                        <strong className="text-slate-900">{htOutput.student.name}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 font-bold block">Roll Number</span>
                        <strong className="font-mono text-slate-900">{htOutput.student.rollNo}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 font-bold block">Class</span>
                        <strong className="text-slate-900">{htOutput.student.className}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 font-bold block">Father&apos;s Name</span>
                        <strong className="text-slate-900">{htOutput.student.fatherName || '—'}</strong>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left border border-slate-200">
                        <thead className="bg-slate-100">
                          <tr>
                            <th className="px-3 py-2 font-extrabold">Subject</th>
                            <th className="px-3 py-2 font-extrabold">Exam Date</th>
                            <th className="px-3 py-2 font-extrabold">Timing</th>
                            <th className="px-3 py-2 font-extrabold">Room</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {(htOutput.schedule || []).map((row: any, i: number) => (
                            <tr key={i}>
                              <td className="px-3 py-2 font-bold">{row.subject}</td>
                              <td className="px-3 py-2">{new Date(row.date).toLocaleDateString('en-IN')}</td>
                              <td className="px-3 py-2">{row.time}</td>
                              <td className="px-3 py-2">{row.room}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: PAY & CHECK FEES */}
            {portalTab === 'fees' && (
              <div className="space-y-6">
                <form onSubmit={(e) => handleLookupFee(e)} className="flex flex-col sm:flex-row gap-3">
                  <input
                    required
                    type="text"
                    value={feeQuery}
                    onChange={(e) => setFeeQuery(e.target.value)}
                    placeholder="Enter Student Roll No, Mobile Number, or Name..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <button
                    type="submit"
                    disabled={portalBusy}
                    className="py-2.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                    <span>{portalBusy ? 'Searching...' : 'Check Fee Balance'}</span>
                  </button>
                </form>

                {feeMatches.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {feeMatches.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleLookupFee(undefined, m.id)}
                        className="p-3.5 rounded-2xl border border-slate-200 hover:border-indigo-400 text-left bg-slate-50 cursor-pointer flex items-center justify-between"
                      >
                        <div>
                          <div className="font-extrabold text-sm text-slate-900">{m.name}</div>
                          <div className="text-xs text-slate-600">
                            Roll: {m.rollNo} • {m.className}
                          </div>
                        </div>
                        <span className="text-xs font-black text-indigo-700">Select →</span>
                      </button>
                    ))}
                  </div>
                )}

                {feeDetail?.student && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 border-t border-slate-200 pt-5">
                    <div className="lg:col-span-8 space-y-3">
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="font-black text-slate-900">{feeDetail.student.name}</div>
                          <div className="text-xs text-slate-600">
                            Roll: {feeDetail.student.rollNo} • {feeDetail.student.className}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[11px] font-bold uppercase text-slate-500">Balance Due</div>
                          <div className="text-lg font-black text-rose-600">
                            ₹{Number(feeDetail.summary?.totalBalance || 0).toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>

                      <div className="overflow-x-auto rounded-2xl border border-slate-200">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-50 border-b border-slate-200">
                            <tr>
                              <th className="px-3.5 py-2.5 font-extrabold">Fee Item</th>
                              <th className="px-3.5 py-2.5 font-extrabold text-right">Fee</th>
                              <th className="px-3.5 py-2.5 font-extrabold text-right">Paid</th>
                              <th className="px-3.5 py-2.5 font-extrabold text-right">Due</th>
                              <th className="px-3.5 py-2.5 font-extrabold text-center">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(feeDetail.feeItems || []).map((fi: any) => (
                              <tr key={fi.id}>
                                <td className="px-3.5 py-2.5 font-bold">{fi.name}</td>
                                <td className="px-3.5 py-2.5 text-right">₹{Number(fi.effectiveAmount || 0).toLocaleString('en-IN')}</td>
                                <td className="px-3.5 py-2.5 text-right text-emerald-700 font-bold">₹{Number(fi.paidAmount || 0).toLocaleString('en-IN')}</td>
                                <td className="px-3.5 py-2.5 text-right text-rose-600 font-bold">₹{Number(fi.amountDue || 0).toLocaleString('en-IN')}</td>
                                <td className="px-3.5 py-2.5 text-center font-bold">{fi.status}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="lg:col-span-4 p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3 text-xs">
                      <div className="font-black text-emerald-900 uppercase tracking-wider">School Payment Details</div>
                      {feeDetail.paymentConfig?.qrCodeUrl && (
                        <img
                          src={getPhotoUrl(feeDetail.paymentConfig.qrCodeUrl)}
                          alt="School UPI QR"
                          className="w-40 h-40 mx-auto object-contain bg-white p-2 rounded-xl border border-emerald-200"
                        />
                      )}
                      {feeDetail.paymentConfig?.upiId && (
                        <div>
                          <span className="text-emerald-800 font-bold block">UPI ID:</span>
                          <span className="font-mono font-black text-slate-900">{feeDetail.paymentConfig.upiId}</span>
                        </div>
                      )}
                      {feeDetail.paymentConfig?.bankName && (
                        <div>
                          <span className="text-emerald-800 font-bold block">Bank Transfer:</span>
                          <div className="text-slate-800 font-semibold">
                            {feeDetail.paymentConfig.bankName} • A/C: {feeDetail.paymentConfig.bankAccountNumber} • IFSC: {feeDetail.paymentConfig.bankIfsc}
                          </div>
                        </div>
                      )}
                      <Link
                        to={erpLoginPath}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold flex items-center justify-center gap-1.5"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Login to Student Portal for Receipts</span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: ATTENDANCE */}
            {portalTab === 'attendance' && (
              <div className="space-y-5">
                <form onSubmit={handleLookupAttendance} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Student Roll No *</label>
                    <input
                      required
                      type="text"
                      value={attRollNo}
                      onChange={(e) => setAttRollNo(e.target.value)}
                      placeholder="Enter Roll Number"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Date of Birth *</label>
                    <input
                      required
                      type="date"
                      value={attDob}
                      onChange={(e) => setAttDob(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={portalBusy}
                    className="py-2.5 px-5 rounded-xl bg-[#0E2666] text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-[#F5C542]" />
                    <span>{portalBusy ? 'Loading...' : 'View Attendance'}</span>
                  </button>
                </form>

                {attOutput?.student && (
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-black text-slate-900">{attOutput.student.name}</div>
                        <div className="text-xs text-slate-600">
                          Roll: {attOutput.student.rollNo} • {attOutput.student.className}
                        </div>
                      </div>
                      <div className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-black">
                        Attendance: {attOutput.summary?.attendancePercentage ?? attOutput.summary?.percentage ?? 0}%
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: ONLINE ADMISSION APPLY & STATUS */}
            {portalTab === 'admission' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-black text-[#0B1F54]">Online Admission Application Form</h3>
                    <button
                      type="button"
                      onClick={() => navigate(`/apply?schoolCode=${encodeURIComponent(schoolProfile.schoolCode)}`)}
                      className="text-xs font-bold text-indigo-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open Full Application Form</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>

                  {admSubmitted ? (
                    <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                      <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                      <h4 className="text-lg font-black text-emerald-900">Application Received!</h4>
                      <p className="text-xs text-emerald-800">
                        Thank you for applying for <strong>{admSubmitted.studentName}</strong> at {schoolProfile.schoolName}. Our admissions office will contact you shortly.
                      </p>
                      <button
                        type="button"
                        onClick={() => setAdmSubmitted(null)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Submit Another Application
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitAdmission} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <input
                        required
                        type="text"
                        placeholder="Student Full Name *"
                        value={admForm.studentName}
                        onChange={(e) => setAdmForm({ ...admForm, studentName: e.target.value })}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                      />
                      <select
                        value={admForm.classApplied}
                        onChange={(e) => setAdmForm({ ...admForm, classApplied: e.target.value })}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold"
                      >
                        {['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'].map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <input
                        required
                        type="text"
                        placeholder="Father / Guardian Name *"
                        value={admForm.fatherName}
                        onChange={(e) => setAdmForm({ ...admForm, fatherName: e.target.value })}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                      />
                      <input
                        required
                        type="tel"
                        placeholder="Parent Mobile Number *"
                        value={admForm.phone}
                        onChange={(e) => setAdmForm({ ...admForm, phone: e.target.value })}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                      />
                      <input
                        type="date"
                        value={admForm.dob}
                        onChange={(e) => setAdmForm({ ...admForm, dob: e.target.value })}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                      />
                      <select
                        value={admForm.gender}
                        onChange={(e) => setAdmForm({ ...admForm, gender: e.target.value })}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold"
                      >
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Village / Town / Address"
                        value={admForm.address}
                        onChange={(e) => setAdmForm({ ...admForm, address: e.target.value })}
                        className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                      />
                      <button
                        type="submit"
                        disabled={portalBusy}
                        className="sm:col-span-2 py-3 rounded-xl bg-gradient-to-r from-[#0E2666] to-indigo-700 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4 text-[#F5C542]" />
                        <span>{portalBusy ? 'Submitting...' : 'Submit Online Application'}</span>
                      </button>
                    </form>
                  )}
                </div>

                {/* Track Existing Application Status */}
                <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  <h3 className="text-sm font-black text-slate-900">Track Admission Status</h3>
                  <form onSubmit={handleCheckAdmissionStatus} className="flex gap-2">
                    <input
                      required
                      type="tel"
                      placeholder="Registered Mobile No"
                      value={admStatusPhone}
                      onChange={(e) => setAdmStatusPhone(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#0E2666] text-white text-xs font-extrabold cursor-pointer"
                    >
                      Check
                    </button>
                  </form>
                  {admStatusList && (
                    <div className="space-y-2">
                      {admStatusList.length === 0 ? (
                        <p className="text-xs text-slate-500">No applications found for this mobile number.</p>
                      ) : (
                        admStatusList.map((item) => (
                          <div key={item.id} className="p-3 rounded-xl bg-white border border-slate-200 text-xs flex items-center justify-between">
                            <div>
                              <div className="font-bold text-slate-900">{item.studentName}</div>
                              <div className="text-slate-500">{item.classApplied || 'General'}</div>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-black">
                              {item.status}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* TOPPERS HALL OF FAME & FACULTY */}
      <section id="faculty-section" className="bg-white border-y border-slate-200/80 py-12 space-y-12">
        {Array.isArray(data?.toppers) && data!.toppers.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-amber-600">Pride of Campus</span>
              <h2 className="text-2xl font-black text-[#0B1F54] mt-1">Academic Toppers &amp; Achievers</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {data!.toppers.map((tp: any) => (
                <div key={tp.id} className="rounded-2xl border border-amber-200 bg-gradient-to-b from-amber-50/60 to-white p-4 text-center space-y-2.5 shadow-2xs">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-white border-2 border-amber-300 overflow-hidden flex items-center justify-center">
                    {tp.photoUrl ? (
                      <img src={getPhotoUrl(tp.photoUrl)} alt={tp.studentName} className="w-full h-full object-cover" />
                    ) : (
                      <Trophy className="w-7 h-7 text-amber-500" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-black text-slate-900 truncate">{tp.studentName}</div>
                    <div className="text-[11px] font-bold text-slate-500">{tp.className} • {tp.examTitle}</div>
                    <div className="mt-1 inline-block px-2.5 py-0.5 rounded-full bg-amber-400 text-[#08193A] text-xs font-black">
                      {tp.scoreOrRank}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {Array.isArray(data?.faculty) && data!.faculty.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="text-xs font-black uppercase tracking-widest text-indigo-600">Dedicated Mentors</span>
                <h2 className="text-2xl font-black text-[#0B1F54] mt-1">Our Faculty Team</h2>
              </div>
              <span className="text-xs font-bold text-slate-500">{data!.faculty.length} Educators</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {data!.faculty.slice(0, 12).map((f: any) => (
                <div key={f.id} className="p-4 rounded-2xl border border-slate-200 bg-[#FAFBFD] flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-indigo-100 text-[#0E2666] overflow-hidden flex items-center justify-center font-black shrink-0">
                    {f.photoUrl ? (
                      <img src={getPhotoUrl(f.photoUrl)} alt={f.name} className="w-full h-full object-cover" />
                    ) : (
                      String(f.name || 'T').slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black text-slate-900 truncate">{f.name}</div>
                    <div className="text-[11px] font-semibold text-indigo-700 truncate">
                      {f.subjects?.slice(0, 2).join(', ') || f.specialization || f.qualification || 'Faculty'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* NEWS, GALLERY, TESTIMONIALS & FAQS */}
      <section id="news-section" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        {/* Media Gallery */}
        {Array.isArray(data?.media) && data!.media.length > 0 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-black uppercase tracking-widest text-sky-600">Campus Moments</span>
                <h2 className="text-2xl font-black text-[#0B1F54] mt-1">Photo &amp; Video Gallery</h2>
              </div>
              <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 gap-1">
                {(['ALL', 'PHOTO', 'VIDEO'] as const).map((mf) => (
                  <button
                    key={mf}
                    type="button"
                    onClick={() => setMediaFilter(mf)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      mediaFilter === mf ? 'bg-[#0E2666] text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {mf}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredMedia.slice(0, 8).map((m: any) => (
                <a
                  key={m.id}
                  href={getPhotoUrl(m.url) || m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xs hover:shadow-md transition block"
                >
                  <div className="aspect-video bg-slate-100 relative overflow-hidden flex items-center justify-center">
                    {m.thumbnailUrl || m.mediaType === 'PHOTO' ? (
                      <img
                        src={getPhotoUrl(m.thumbnailUrl || m.url)}
                        alt={m.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <PlayCircle className="w-10 h-10 text-indigo-600" />
                    )}
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-bold">
                      {m.category || m.mediaType}
                    </span>
                  </div>
                  <div className="p-3">
                    <div className="text-xs font-extrabold text-slate-900 truncate">{m.title}</div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* News & Downloads */}
        {((data?.news && data.news.length > 0) || (data?.downloads && data.downloads.length > 0)) && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-2xl font-black text-[#0B1F54]">Campus News &amp; Events</h2>
              <div className="space-y-3">
                {(data?.news || []).slice(0, 6).map((n: any) => (
                  <div key={n.id} className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-extrabold">
                        {n.tag || 'News'}
                      </span>
                      <span className="text-slate-500 font-semibold">
                        {n.date ? new Date(n.date).toLocaleDateString('en-IN') : ''}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-slate-900">{n.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{n.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-2xl font-black text-[#0B1F54]">Circulars &amp; Downloads</h2>
              <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
                {(data?.downloads || []).length === 0 ? (
                  <div className="p-6 text-xs text-slate-500 text-center">No circulars uploaded yet.</div>
                ) : (
                  (data?.downloads || []).slice(0, 8).map((dl: any) => (
                    <a
                      key={dl.id}
                      href={getPhotoUrl(dl.fileUrl) || dl.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-slate-900 truncate">{dl.title}</div>
                          <div className="text-[11px] text-slate-500">{dl.category}</div>
                        </div>
                      </div>
                      <Download className="w-4 h-4 text-slate-400 shrink-0" />
                    </a>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Testimonials */}
        {Array.isArray(data?.testimonials) && data!.testimonials.length > 0 && (
          <div className="space-y-5">
            <h2 className="text-2xl font-black text-[#0B1F54]">Parent &amp; Student Testimonials</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {data!.testimonials.slice(0, 6).map((tm: any) => (
                <div key={tm.id} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: tm.rating || 5 }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 italic leading-relaxed">&ldquo;{tm.text}&rdquo;</p>
                  <div>
                    <div className="text-xs font-black text-slate-900">{tm.name}</div>
                    <div className="text-[11px] text-slate-500">{tm.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FAQs */}
        {Array.isArray(pagesConfig.faqs) && pagesConfig.faqs.filter((f) => f.visible !== false).length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-black text-[#0B1F54]">Frequently Asked Questions</h2>
            <div className="space-y-2.5">
              {pagesConfig.faqs
                .filter((f) => f.visible !== false)
                .map((faq) => {
                  const open = activeFaqId === faq.id;
                  return (
                    <div key={faq.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setActiveFaqId(open ? null : faq.id)}
                        className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <span className="text-xs sm:text-sm font-extrabold text-slate-900">{faq.question}</span>
                        <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                      </button>
                      {open && (
                        <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 border-t border-slate-100 pt-3">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </section>

      {/* CONTACT & GOOGLE MAP */}
      <section id="contact-section" className="bg-white border-t border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 space-y-4">
            <span className="text-xs font-black uppercase tracking-widest text-indigo-600">Visit Campus</span>
            <h2 className="text-2xl font-black text-[#0B1F54]">Contact {schoolProfile.schoolName}</h2>

            <div className="space-y-3 text-sm">
              {footerConfig.addressText && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm text-slate-700 font-semibold">{footerConfig.addressText}</span>
                </div>
              )}
              {(footerConfig.phoneText || schoolProfile.phone) && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <Phone className="w-5 h-5 text-emerald-600 shrink-0" />
                  <a href={`tel:${footerConfig.phoneText || schoolProfile.phone}`} className="text-xs sm:text-sm text-slate-800 font-bold">
                    {footerConfig.phoneText || schoolProfile.phone}
                  </a>
                </div>
              )}
              {(footerConfig.emailText || schoolProfile.email) && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <Mail className="w-5 h-5 text-blue-600 shrink-0" />
                  <a href={`mailto:${footerConfig.emailText || schoolProfile.email}`} className="text-xs sm:text-sm text-slate-800 font-bold">
                    {footerConfig.emailText || schoolProfile.email}
                  </a>
                </div>
              )}
              {footerConfig.officeHoursText && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                  <span className="text-xs sm:text-sm text-slate-700 font-semibold">{footerConfig.officeHoursText}</span>
                </div>
              )}
            </div>

            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{footerConfig.whatsAppLabel || 'Chat on WhatsApp Helpdesk'}</span>
              </a>
            )}
          </div>

          <div className="lg:col-span-7">
            {settings?.googleMapEmbedUrl ? (
              <iframe
                src={settings.googleMapEmbedUrl}
                title="Campus Google Map"
                className="w-full h-72 lg:h-full min-h-[280px] rounded-3xl border border-slate-200 shadow-xs"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-72 lg:h-full min-h-[280px] rounded-3xl bg-gradient-to-br from-[#0E2666] to-[#1D4ED8] text-white p-8 flex flex-col items-center justify-center text-center space-y-3">
                <MapPin className="w-10 h-10 text-[#F5C542]" />
                <div className="text-lg font-black">{schoolProfile.schoolName}</div>
                <div className="text-xs text-blue-100 max-w-md">{footerConfig.addressText}</div>
                <Link
                  to={erpLoginPath}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5C542] text-[#08193A] text-xs font-black"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Access School ERP Portal</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* BRANDED FOOTER */}
      <footer className="bg-[#081742] text-blue-100 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="space-y-1 text-center sm:text-left">
            <div className="font-black text-white text-sm">{schoolProfile.schoolName}</div>
            <div className="text-blue-200/80">
              {footerConfig.copyrightText || `© ${new Date().getFullYear()} ${schoolProfile.schoolName}. All Rights Reserved.`}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to={erpLoginPath} className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold">
              ERP Login ({schoolProfile.schoolCode})
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('student-portal', 'admission')}
              className="px-3.5 py-1.5 rounded-xl bg-[#F5C542] text-[#08193A] font-black cursor-pointer"
            >
              Admissions Open
            </button>
          </div>
        </div>
      </footer>

      {/* Custom CMS Page Reader Modal */}
      {selectedCustomPage && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="px-6 py-4 bg-[#0B2B5E] text-white flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase text-[#F5C542]">{selectedCustomPage.category}</div>
                <h3 className="text-lg font-black">{selectedCustomPage.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomPage(null)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {selectedCustomPage.subtitle && (
                <p className="font-bold text-[#0B1F54]">{selectedCustomPage.subtitle}</p>
              )}
              <div>{selectedCustomPage.content}</div>
            </div>
          </div>
        </div>
      )}

      {/* Floating WhatsApp Helpdesk */}
      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-5 right-5 z-40 w-12 h-12 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg flex items-center justify-center transition-transform hover:scale-110"
          title="WhatsApp School Helpdesk"
        >
          <MessageCircle className="w-6 h-6" />
        </a>
      )}
    </div>
  );
};

export default PublicSchoolWebsitePage;
