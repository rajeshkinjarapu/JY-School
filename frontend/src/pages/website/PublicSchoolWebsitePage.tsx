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
import { setDocumentFavicon } from '../../config/branding';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import {
  DEFAULT_FOOTER_CONFIG,
  DEFAULT_HEADER_CONFIG,
  DEFAULT_HOME_CONFIG,
  DEFAULT_PAGES_CONFIG,
  DEFAULT_THEME_CONFIG,
  type WebsiteFooterConfig,
  type WebsiteHeaderConfig,
  type WebsiteHomeConfig,
  type WebsitePagesConfig,
  type WebsiteThemeConfig,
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
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [lightboxMedia, setLightboxMedia] = useState<any | null>(null);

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
          setDocumentFavicon(
            payload?.schoolProfile?.logoUrl ? getPhotoUrl(payload.schoolProfile.logoUrl) : '/logo.png'
          );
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
              titleLine1: 'Shape a',
              titleHighlight: 'Brighter Future',
              titleLine3: 'for Your Child',
              subtitle: settings?.heroDescription || 'Academic Excellence with Values & Discipline',
              ctaTopLabel: settings?.admissionsBannerTitle || 'Admissions Open',
              ctaBottomLabel: settings?.admissionsYear || '2026 - 2027',
              ctaRoute: '#student-portal',
              imageUrl: settings?.heroImageUrl || '/default-school-hero.jpg',
              visible: true,
            },
            {
              id: 'tenant-slide-2',
              titleLine1: 'Welcome to',
              titleHighlight: schoolProfile.schoolName,
              titleLine3: schoolProfile.city ? `${schoolProfile.city}${schoolProfile.state ? `, ${schoolProfile.state}` : ''}` : 'Campus & Digital Portal',
              subtitle: schoolProfile.tagline || schoolProfile.boardType || 'Concept-First Learning & Holistic Student Development',
              ctaTopLabel: 'Student & Parent Portal',
              ctaBottomLabel: 'Results • Fees • Admissions',
              ctaRoute: '#student-portal',
              imageUrl: settings?.heroImageUrl || '/default-school-hero.jpg',
              visible: true,
            },
          ],
          dockCards: DEFAULT_HOME_CONFIG.dockCards,
        };
      }
      return {
        ...DEFAULT_HOME_CONFIG,
        slides: (DEFAULT_HOME_CONFIG.slides || []).map((s) => ({
          ...s,
          imageUrl: s.imageUrl || '/default-school-hero.jpg',
        })),
      };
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
  const applyPath = `/apply?schoolCode=${encodeURIComponent(schoolProfile.schoolCode)}`;

  const headerConfig: WebsiteHeaderConfig = useMemo(() => {
    const raw = settings?.headerConfig;
    const cityState = [schoolProfile.city, schoolProfile.state].filter(Boolean).join(', ');
    if (!raw) {
      if (isClientTenant) {
        return {
          ...DEFAULT_HEADER_CONFIG,
          schoolSuperTitle: '',
          schoolMainTitle: schoolProfile.schoolName,
          schoolSubTitle: cityState || `CODE: ${schoolProfile.schoolCode}`,
          taglineTitle: schoolProfile.boardType || 'School Portal',
          taglineSubtitle: schoolProfile.tagline || 'Connected School ERP',
          loginUrl: erpLoginPath,
          payFeesRoute: '#student-portal',
          applyNowRoute: applyPath,
        };
      }
      return DEFAULT_HEADER_CONFIG;
    }
    return {
      ...DEFAULT_HEADER_CONFIG,
      ...raw,
      navItems: Array.isArray(raw.navItems) && raw.navItems.length > 0 ? raw.navItems : DEFAULT_HEADER_CONFIG.navItems,
    };
  }, [settings, isClientTenant, schoolProfile, erpLoginPath, applyPath]);

  const themeConfig: WebsiteThemeConfig = useMemo(() => {
    const raw = settings?.themeConfig;
    if (!raw) {
      return {
        ...DEFAULT_THEME_CONFIG,
        whatsAppGreeting: `Hello ${schoolProfile.schoolName}, I would like to know more about admissions and school details.`,
      };
    }
    return { ...DEFAULT_THEME_CONFIG, ...raw };
  }, [settings, schoolProfile.schoolName]);

  const siteInitials = useMemo(() => {
    const parts = (schoolProfile.schoolName || 'SC').split(' ').filter(Boolean).slice(0, 2);
    return parts.map((w) => w[0]).join('').toUpperCase() || 'SC';
  }, [schoolProfile.schoolName]);

  const handleSmartRoute = (rawRoute?: string, openTab?: PortalTab) => {
    setMobileMenuOpen(false);
    setOpenDropdownId(null);
    const route = String(rawRoute || '').trim();
    if (!route) return;

    // External URL
    if (/^https?:\/\//i.test(route)) {
      window.open(route, '_blank', 'noopener,noreferrer');
      return;
    }

    // Custom CMS page modal (#page/<slug>)
    if (route.startsWith('#page/')) {
      const slug = route.replace('#page/', '').trim().toLowerCase();
      const found = (data?.customPages || []).find(
        (p: any) => String(p.slug || '').toLowerCase() === slug
      );
      if (found) {
        setSelectedCustomPage(found);
        return;
      }
      toast.error('This custom page is not published yet.');
      return;
    }

    // Normalize common CMS anchor routes to real section IDs
    const lower = route.toLowerCase();
    if (openTab) setPortalTab(openTab);
    if (lower === '/' || lower === '#home' || lower === '#hero-section' || lower.includes('home')) {
      scrollToSection('hero-section');
      return;
    }
    if (lower === '#apply' || lower.startsWith('/apply') || lower.includes('admission')) {
      navigate(applyPath);
      return;
    }
    if (lower.startsWith('/login') || lower.startsWith('/s/')) {
      navigate(erpLoginPath);
      return;
    }
    if (lower === '#about' || lower.includes('about') || lower.includes('vision') || lower.includes('mission') || lower.includes('history') || lower.includes('principal')) {
      scrollToSection('about-section');
      return;
    }
    if (lower.includes('fee')) {
      scrollToSection('student-portal', 'fees');
      return;
    }
    if (lower.includes('result') || lower.includes('topper')) {
      scrollToSection('toppers-section');
      return;
    }
    if (lower.includes('hall-ticket') || lower.includes('hallticket') || lower.includes('admit')) {
      scrollToSection('student-portal', 'hallticket');
      return;
    }
    if (lower.includes('attendance')) {
      scrollToSection('student-portal', 'attendance');
      return;
    }
    if (lower.includes('portal')) {
      scrollToSection('student-portal', 'results');
      return;
    }
    if (lower.includes('program') || lower.includes('academic') || lower.includes('curriculum') || lower.includes('infra')) {
      scrollToSection('programs-section');
      return;
    }
    if (lower.includes('gallery') || lower.includes('media') || lower.includes('circular') || lower.includes('download')) {
      scrollToSection('gallery-section');
      return;
    }
    if (lower.includes('news') || lower.includes('event') || lower.includes('review') || lower.includes('life')) {
      scrollToSection('news-section');
      return;
    }
    if (lower.includes('faq')) {
      scrollToSection('faqs-section');
      return;
    }
    if (lower.includes('contact') || lower.includes('map')) {
      scrollToSection('contact-section');
      return;
    }
    if (route.startsWith('#')) {
      const targetId = route.slice(1);
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      scrollToSection('contact-section');
      return;
    }
    if (route.startsWith('/')) {
      navigate(route);
    }
  };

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
  const rawWhatsapp =
    settings?.whatsappNumber ||
    (String(schoolProfile.schoolCode || '').toUpperCase() === 'DEMO' ? '9502924437' : schoolProfile.phone) ||
    '9502924437';
  const whatsappClean = String(rawWhatsapp).replace(/\D/g, '') || '9502924437';
  const whatsappMessage =
    themeConfig.whatsAppGreeting ||
    `Hello ${schoolProfile.schoolName}, I would like to know more about admissions and school details.`;
  const whatsappHref = whatsappClean
    ? `https://wa.me/${whatsappClean.length === 10 ? `91${whatsappClean}` : whatsappClean}?text=${encodeURIComponent(whatsappMessage)}`
    : '';

  const visibleHeaderItems = (headerConfig.navItems || []).filter((n) => n.visible !== false);
  const extraHeaderLinks = (data?.navLinks || []).filter((l: any) => l.group === 'HEADER' || l.group === 'ACADEMICS');
  const extraFooterLinks = (data?.navLinks || []).filter((l: any) => l.group === 'FOOTER');
  const visibleDockCards = (homeConfig.dockCards || []).filter((c) => c.visible !== false).slice(0, 6);
  const visibleFeeCards = (pagesConfig.feeCards || []).filter((f) => f.visible !== false);
  const visibleFaqs = (pagesConfig.faqs || []).filter((f) => f.visible !== false);
  const visibleFooterCols = (footerConfig.columns || []).filter((c) => c.visible !== false);
  const programs = data?.programs || [];
  const toppers = data?.toppers || [];
  const newsList = data?.news || [];
  const testimonials = data?.testimonials || [];
  const downloads = data?.downloads || [];
  const customPages = data?.customPages || [];

  const DOCK_ACCENTS: Record<string, { iconBg: string; cardBg: string }> = {
    sky: { iconBg: 'bg-sky-50 text-sky-600', cardBg: 'bg-white border-slate-200/90 hover:border-sky-300' },
    indigo: { iconBg: 'bg-indigo-50 text-indigo-600', cardBg: 'bg-white border-slate-200/90 hover:border-indigo-300' },
    violet: { iconBg: 'bg-violet-50 text-violet-600', cardBg: 'bg-white border-slate-200/90 hover:border-violet-300' },
    emerald: { iconBg: 'bg-emerald-50 text-emerald-600', cardBg: 'bg-white border-slate-200/90 hover:border-emerald-300' },
    amber: { iconBg: 'bg-amber-50 text-amber-600', cardBg: 'bg-white border-slate-200/90 hover:border-amber-300' },
    purple: { iconBg: 'bg-purple-50 text-purple-600', cardBg: 'bg-white border-slate-200/90 hover:border-purple-300' },
    rose: { iconBg: 'bg-rose-100 text-rose-600', cardBg: 'bg-rose-50/80 border-rose-200 hover:border-rose-300' },
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F7F9FC] text-slate-800 scroll-smooth flex flex-col">
      {/* 1. Top White Brand & Quick Actions Bar (CMS Connected) */}
      <header className="bg-white border-b border-slate-200/90 relative z-40 shrink-0">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Circular Logo + Dynamic School Title */}
          <button
            type="button"
            onClick={() => scrollToSection('hero-section')}
            className="flex items-center gap-3 min-w-0 text-left cursor-pointer shrink-0"
          >
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#0E2666] to-[#1D4ED8] border-2 border-[#F5C542] shadow-sm flex items-center justify-center overflow-hidden shrink-0">
              {schoolProfile.logoUrl || !isClientTenant ? (
                <img
                  src={getPhotoUrl(schoolProfile.logoUrl) || '/logo.png'}
                  alt={schoolProfile.schoolName}
                  className="w-full h-full object-cover bg-white"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <span className="text-sm font-black text-[#F5C542]">{siteInitials}</span>
              )}
            </div>
            <div className="min-w-0">
              {headerConfig.schoolSuperTitle && (
                <div className="text-[10px] font-black text-[#0E2666] uppercase tracking-widest leading-none mb-0.5">
                  {headerConfig.schoolSuperTitle}
                </div>
              )}
              <div className="text-lg sm:text-xl lg:text-2xl font-black text-[#B91C1C] leading-tight uppercase tracking-tight truncate">
                {headerConfig.schoolMainTitle || schoolProfile.schoolName}
              </div>
              <div className="text-xs font-extrabold text-[#0B1F54] uppercase tracking-wider mt-0.5 truncate">
                {headerConfig.schoolSubTitle ||
                  [schoolProfile.city, schoolProfile.state].filter(Boolean).join(', ') ||
                  `CODE: ${schoolProfile.schoolCode}`}
              </div>
            </div>
          </button>

          {/* Optional Tagline Pill (CMS Controlled) */}
          {headerConfig.showTaglinePill && headerConfig.taglineTitle && (
            <div className="hidden xl:flex flex-col items-center px-4 py-1.5 rounded-2xl bg-indigo-50/80 border border-indigo-200/70 text-center">
              <span className="text-[11px] font-black text-[#0E2666] uppercase tracking-wide">
                {headerConfig.taglineTitle}
              </span>
              {headerConfig.taglineSubtitle && (
                <span className="text-[10px] font-bold text-slate-600">{headerConfig.taglineSubtitle}</span>
              )}
            </div>
          )}

          {/* Right: Dynamic Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {String(schoolProfile.schoolCode || '').toUpperCase() === 'DEMO' && (
              <Link
                to="/pricing"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F5C542] hover:bg-amber-300 text-[#08193A] text-xs font-black shadow-sm transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Plans &amp; Pricing</span>
              </Link>
            )}
            {headerConfig.showPayFeesBtn && (
              <button
                type="button"
                onClick={() => handleSmartRoute(headerConfig.payFeesRoute || '#student-portal', 'fees')}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm cursor-pointer transition"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>{headerConfig.payFeesLabel || 'Pay Fees'}</span>
              </button>
            )}
            {headerConfig.showApplyNowBtn && (
              <button
                type="button"
                onClick={() => handleSmartRoute(headerConfig.applyNowRoute || applyPath)}
                className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-[#08193A] text-xs font-black shadow-sm cursor-pointer transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{headerConfig.applyNowLabel || 'Apply Now'}</span>
              </button>
            )}
            {headerConfig.showLoginBtn !== false && (
              <Link
                to={erpLoginPath}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#0E2666] hover:bg-[#081742] text-white text-xs sm:text-sm font-extrabold shadow-sm transition"
              >
                <LogIn className="w-4 h-4 text-[#F5C542]" />
                <span>{headerConfig.loginLabel || 'Login'}</span>
              </Link>
            )}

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
      </header>

      {/* 2. Sticky Dark Navy Navigation Bar (CMS Controlled) */}
      {headerConfig.showNavbarRow !== false && (
        <nav className="sticky top-0 z-30 shrink-0 bg-gradient-to-r from-[#071B4B] via-[#0B2A6B] to-[#0E3380] text-white shadow-md border-b border-white/10">
          <div className="w-full px-4 sm:px-6 lg:px-8 hidden lg:flex flex-wrap items-center justify-between gap-1 py-2 text-[13px] font-bold">
            <div className="flex flex-wrap items-center gap-1">
              {visibleHeaderItems.map((item, idx) => {
                const children = (item.children || []).filter((c) => c.visible !== false);
                const hasDropdown = children.length > 0;
                return (
                  <div
                    key={item.id || idx}
                    className="relative"
                    onMouseEnter={() => hasDropdown && setOpenDropdownId(item.id)}
                    onMouseLeave={() => hasDropdown && setOpenDropdownId(null)}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        hasDropdown
                          ? setOpenDropdownId(openDropdownId === item.id ? null : item.id)
                          : handleSmartRoute(item.route)
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer transition ${
                        idx === 0
                          ? 'bg-[#F5C542] text-[#08193A] font-black shadow-xs'
                          : 'text-blue-100 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span>{item.label}</span>
                      {hasDropdown && <ChevronDown className="w-3.5 h-3.5 opacity-80" />}
                    </button>
                    {hasDropdown && openDropdownId === item.id && (
                      <div className="absolute left-0 top-full pt-1.5 z-50 min-w-[220px]">
                        <div className="bg-white text-slate-800 rounded-2xl shadow-xl border border-slate-200 p-2 space-y-0.5">
                          {item.dropdownTitle && (
                            <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                              {item.dropdownTitle}
                            </div>
                          )}
                          {children.map((ch) => (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => handleSmartRoute(ch.route)}
                              className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-indigo-50 hover:text-[#0E2666] flex items-center justify-between gap-2 cursor-pointer transition"
                            >
                              <span>{ch.label}</span>
                              {ch.badgeText && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black">
                                  {ch.badgeText}
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {extraHeaderLinks.map((nl: any) => (
                <button
                  key={nl.id}
                  type="button"
                  onClick={() => handleSmartRoute(nl.url)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-blue-100 hover:bg-white/10 hover:text-white cursor-pointer transition"
                >
                  <span>{nl.label}</span>
                  {nl.badgeText && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black">
                      {nl.badgeText}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('student-portal', 'results')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold cursor-pointer transition"
            >
              <Award className="w-3.5 h-3.5 text-[#F5C542]" />
              <span>Results &amp; Portal</span>
            </button>
          </div>

          {/* Mobile Drawer Menu */}
          {mobileMenuOpen && (
            <div className="lg:hidden bg-[#081742] border-t border-white/10 px-4 py-3 space-y-1 shadow-lg max-h-[70vh] overflow-y-auto">
              {visibleHeaderItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSmartRoute(item.route)}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-blue-100 hover:bg-white/10 hover:text-white cursor-pointer block"
                >
                  {item.label}
                </button>
              ))}
              {extraHeaderLinks.map((nl: any) => (
                <button
                  key={nl.id}
                  type="button"
                  onClick={() => handleSmartRoute(nl.url)}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-amber-200 hover:bg-white/10 cursor-pointer block"
                >
                  {nl.label}
                </button>
              ))}
            </div>
          )}
        </nav>
      )}

      {/* 3. Full-Width Campus Hero Carousel (CMS Controlled) */}
      {homeConfig.showSlides !== false && (
        <section
          id="hero-section"
          className="relative overflow-hidden bg-[#061844] text-white min-h-[420px] sm:min-h-[500px] lg:min-h-[540px] flex items-center"
        >
          <img
            src={getPhotoUrl(activeSlide?.imageUrl || settings?.heroImageUrl) || '/default-school-hero.jpg'}
            alt={schoolProfile.schoolName}
            className="absolute inset-0 w-full h-full object-cover object-center"
            onError={(e) => {
              if (!e.currentTarget.src.endsWith('/default-school-hero.jpg')) {
                e.currentTarget.src = '/default-school-hero.jpg';
              }
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, rgba(6,24,68,0.96) 0%, rgba(7,28,80,0.90) 40%, rgba(10,36,99,0.55) 65%, rgba(10,36,99,0.12) 100%)',
            }}
          />
          <div className="hidden lg:flex absolute top-5 right-10 z-10 px-4 py-1.5 rounded-xl bg-[#B91C1C]/92 border border-white/30 text-white text-xs font-black tracking-wider uppercase shadow-lg">
            {schoolProfile.schoolName}
          </div>

          {visibleSlides.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setSlideIdx((prev) => (prev - 1 + visibleSlides.length) % visibleSlides.length)}
                className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/35 hover:bg-black/55 border border-white/25 text-white items-center justify-center cursor-pointer transition"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((prev) => (prev + 1) % visibleSlides.length)}
                className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/35 hover:bg-black/55 border border-white/25 text-white items-center justify-center cursor-pointer transition"
                aria-label="Next slide"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div className="relative z-10 w-full px-6 sm:px-10 lg:px-14 py-14 sm:py-16">
            <div className="max-w-2xl space-y-5">
              <div className="border-l-4 border-[#F5C542] pl-5 space-y-1">
                <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.06] drop-shadow-sm">
                  {activeSlide ? (
                    <>
                      <span className="block text-white">{activeSlide.titleLine1}</span>
                      <span className="block text-[#F5C542]">{activeSlide.titleHighlight}</span>
                      <span className="block text-white">{activeSlide.titleLine3}</span>
                    </>
                  ) : (
                    <span className="text-white">{settings?.heroTitle || schoolProfile.schoolName}</span>
                  )}
                </h1>
                <svg width="240" height="10" viewBox="0 0 240 10" className="pt-1" fill="none">
                  <path d="M2 7 Q 120 1 238 7" stroke="#F5C542" strokeWidth="3.5" strokeLinecap="round" />
                </svg>
              </div>

              <p className="flex items-center gap-2 text-sm sm:text-base font-bold text-blue-50/95">
                <GraduationCap className="w-5 h-5 text-[#F5C542] shrink-0" />
                <span>{activeSlide?.subtitle || settings?.heroDescription || 'Academic Excellence with Values & Discipline'}</span>
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {activeSlide?.ctaTopLabel && (
                  <button
                    type="button"
                    onClick={() => handleSmartRoute(activeSlide.ctaRoute || applyPath)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F5C542] hover:bg-amber-300 text-[#08193A] text-xs sm:text-sm font-black shadow-lg cursor-pointer transition"
                  >
                    <span>
                      {activeSlide.ctaTopLabel}
                      {activeSlide.ctaBottomLabel ? ` • ${activeSlide.ctaBottomLabel}` : ''}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
                {settings?.heroVideoUrl && (
                  <a
                    href={settings.heroVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs sm:text-sm font-extrabold backdrop-blur-xs transition"
                  >
                    <PlayCircle className="w-4 h-4 text-[#F5C542]" />
                    <span>Campus Tour Video</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {visibleSlides.length > 1 && (
            <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
              {visibleSlides.map((s, idx) => (
                <button
                  key={s.id || idx}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    idx === slideIdx ? 'w-7 bg-[#F5C542]' : 'w-2.5 bg-white/60 hover:bg-white'
                  }`}
                  aria-label={`Slide ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 4. Overlapping 6 Shortcut Dock Cards (CMS Controlled) */}
      {homeConfig.showDockCards !== false && visibleDockCards.length > 0 && (
        <section className="w-full px-4 sm:px-6 lg:px-8 -mt-8 pb-6 relative z-20 shrink-0">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {visibleDockCards.map((card) => {
              const tone = DOCK_ACCENTS[card.accent || 'sky'] || DOCK_ACCENTS.sky;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleSmartRoute(card.route)}
                  className={`rounded-2xl border shadow-md hover:shadow-lg px-4 py-4 flex flex-col items-center justify-center gap-2.5 text-center transition-all hover:-translate-y-0.5 cursor-pointer ${
                    card.highlighted ? 'bg-rose-50/90 border-rose-300 ring-1 ring-rose-200' : tone.cardBg
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tone.iconBg}`}>
                    {renderCmsIcon(card.icon, 'w-5 h-5')}
                  </div>
                  <div className="text-xs font-extrabold text-slate-800 leading-tight">{card.title}</div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. Circulars / Announcements Live Ticker */}
      {(tickerDownloads.length > 0 || newsList.length > 0) && (
        <div className="w-full bg-gradient-to-r from-[#0E2666] via-indigo-800 to-[#0E2666] text-white py-2.5 px-4 sm:px-6 lg:px-8 flex items-center gap-3 overflow-hidden">
          <span className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5C542] text-[#08193A] text-[10px] font-black uppercase tracking-wider">
            <Sparkles className="w-3 h-3" /> Latest
          </span>
          <div className="flex items-center gap-6 overflow-x-auto scrollbar-none text-xs font-bold whitespace-nowrap">
            {tickerDownloads.map((d: any) => (
              <a
                key={d.id}
                href={getPhotoUrl(d.fileUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-blue-50 hover:text-[#F5C542] transition"
              >
                <FileText className="w-3.5 h-3.5 text-[#F5C542]" />
                <span>{d.title}</span>
              </a>
            ))}
            {newsList.slice(0, 4).map((n: any) => (
              <button
                key={n.id}
                type="button"
                onClick={() => scrollToSection('news-section')}
                className="inline-flex items-center gap-1.5 text-blue-100 hover:text-[#F5C542] cursor-pointer transition"
              >
                <Calendar className="w-3.5 h-3.5 text-amber-300" />
                <span>{n.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 6. Key Campus Stats Strip */}
      {visibleStats.length > 0 && (
        <section className="w-full px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleStats.slice(0, 4).map((st: any, i: number) => {
              const grad = STAT_TONE_CLASSES[st.color] || ['from-blue-600 to-indigo-700', 'from-emerald-600 to-teal-700', 'from-amber-500 to-orange-600', 'from-purple-600 to-fuchsia-700'][i % 4];
              return (
                <div
                  key={st.id || i}
                  className={`rounded-2xl bg-gradient-to-br ${grad} p-5 text-white shadow-md flex items-center gap-4`}
                >
                  <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    {renderCmsIcon(st.icon, 'w-6 h-6 text-white')}
                  </div>
                  <div className="min-w-0">
                    <div className="text-2xl sm:text-3xl font-black leading-none">{st.value}</div>
                    <div className="text-xs font-bold text-white/85 mt-1 truncate">{st.label}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 7. About Us, Vision, Mission, Pillars & Principal's Desk */}
      <section id="about-section" className="w-full px-4 sm:px-6 lg:px-8 py-12 bg-white border-y border-slate-200/80">
        <div className="w-full space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-black uppercase tracking-wider">
                <Building2 className="w-3.5 h-3.5" /> About Our Institution
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {pagesConfig.historyHeading || `About ${schoolProfile.schoolName}`}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                {pagesConfig.historyText}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-5 space-y-2">
                  <div className="text-xs font-black uppercase tracking-wider text-sky-700 flex items-center gap-1.5">
                    <Globe className="w-4 h-4" /> Our Vision
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{pagesConfig.visionText || settings?.visionText}</p>
                </div>
                <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-5 space-y-2">
                  <div className="text-xs font-black uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> Our Mission
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{pagesConfig.missionText || settings?.missionText}</p>
                </div>
              </div>
            </div>

            {/* Principal's Message Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-gradient-to-br from-[#0E2666] via-[#0B1F54] to-[#1E3A8A] p-6 sm:p-7 text-white shadow-xl space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-white/15 border-2 border-[#F5C542] overflow-hidden flex items-center justify-center shrink-0">
                    {settings?.principalPhotoUrl ? (
                      <img src={getPhotoUrl(settings.principalPhotoUrl)} alt={settings?.principalName || 'Principal'} className="w-full h-full object-cover" />
                    ) : (
                      <GraduationCap className="w-8 h-8 text-[#F5C542]" />
                    )}
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-[#F5C542]">Principal&apos;s Desk</div>
                    <h3 className="text-lg font-black">{settings?.principalName || 'Principal'}</h3>
                    <p className="text-xs text-blue-200">{schoolProfile.schoolName}</p>
                  </div>
                </div>
                <div className="relative pl-5 border-l-2 border-[#F5C542]/70">
                  <Quote className="w-4 h-4 text-[#F5C542] mb-1" />
                  <p className="text-sm text-blue-50/95 leading-relaxed whitespace-pre-line">
                    {settings?.principalMessage ||
                      `Welcome to ${schoolProfile.schoolName}. Our commitment is to nurture confident learners with strong academic fundamentals, ethical values, and personalized mentorship.`}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Core Pillars */}
          {Array.isArray(pagesConfig.pillars) && pagesConfig.pillars.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {pagesConfig.pillars.map((p: any, idx: number) => (
                <div key={p.id || idx} className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                    {renderCmsIcon(p.icon, 'w-5 h-5')}
                  </div>
                  <h4 className="font-black text-slate-900 text-sm">{p.title}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{p.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 8. Academic Programs & Fee Structure */}
      {(programs.length > 0 || visibleFeeCards.length > 0) && (
        <section id="programs-section" className="w-full px-4 sm:px-6 lg:px-8 py-12 space-y-10">
          {programs.length > 0 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-black uppercase tracking-wider">
                    <BookOpen className="w-3.5 h-3.5" /> Academics &amp; Wings
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">Our Academic Programs</h2>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {programs.map((prog: any) => (
                  <div
                    key={prog.id}
                    className="rounded-2xl bg-white border border-slate-200/90 shadow-sm hover:shadow-md p-6 space-y-3 transition"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                      {renderCmsIcon(prog.icon, 'w-6 h-6')}
                    </div>
                    <h3 className="text-base font-black text-slate-900">{prog.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{prog.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {visibleFeeCards.length > 0 && (
            <div className="space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-black uppercase tracking-wider">
                  <CreditCard className="w-3.5 h-3.5" /> Transparent Fee Structure
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">Fee Wings &amp; Admissions</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {visibleFeeCards.map((fc: any) => (
                  <div key={fc.id} className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase">
                        {fc.wingBadge}
                      </span>
                      <h3 className="text-base font-black text-slate-900">{fc.wingTitle}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{fc.description}</p>
                      {fc.highlightNote && (
                        <p className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                          {fc.highlightNote}
                        </p>
                      )}
                    </div>
                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      <div className="text-lg font-black text-[#0E2666]">{fc.annualFeeText}</div>
                      <button
                        type="button"
                        onClick={() => handleSmartRoute(fc.ctaRoute || applyPath)}
                        className="w-full py-2.5 rounded-xl bg-[#0E2666] hover:bg-[#081742] text-white text-xs font-extrabold cursor-pointer transition"
                      >
                        {fc.ctaLabel || 'Apply / Enquire'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 9. Student & Parent Self-Service Portal */}
      <section id="student-portal" className="w-full px-4 sm:px-6 lg:px-8 py-12 bg-gradient-to-br from-slate-900 via-[#0E2666] to-indigo-950 text-white">
        <div className="w-full space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[#F5C542] text-[11px] font-black uppercase tracking-wider">
                <Search className="w-3.5 h-3.5" /> Self-Service Desk
              </span>
              <h2 className="text-2xl sm:text-3xl font-black mt-2">Student &amp; Parent Online Portal</h2>
              <p className="text-sm text-blue-200 mt-1">Verify published exam results, hall tickets, fee dues, attendance &amp; admission status.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'results' as PortalTab, label: 'Exam Results', icon: Award },
                { id: 'hallticket' as PortalTab, label: 'Hall Tickets', icon: Ticket },
                { id: 'fees' as PortalTab, label: 'Fee Lookup', icon: CreditCard },
                { id: 'attendance' as PortalTab, label: 'Attendance', icon: UserCheck },
                { id: 'admission' as PortalTab, label: 'Admission Status', icon: UserPlus },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPortalTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                    portalTab === t.id
                      ? 'bg-[#F5C542] text-[#08193A] shadow-md'
                      : 'bg-white/10 text-white hover:bg-white/20 border border-white/15'
                  }`}
                >
                  <t.icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white text-slate-800 rounded-3xl p-5 sm:p-7 shadow-2xl">
            {portalTab === 'results' && (
              <div className="space-y-4">
                <form onSubmit={handleLookupResult} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Student Roll No / Adm No</label>
                    <input type="text" required value={resRollNo} onChange={(e) => setResRollNo(e.target.value)} placeholder="e.g. 2026-001" className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Date of Birth</label>
                    <input type="date" required value={resDob} onChange={(e) => setResDob(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold" />
                  </div>
                  <button type="submit" disabled={portalBusy} className="py-2.5 px-5 rounded-xl bg-[#0E2666] hover:bg-[#081742] text-white text-sm font-black cursor-pointer">
                    {portalBusy ? 'Searching...' : 'View Results'}
                  </button>
                </form>
                {resOutput?.examResults?.length > 0 && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2 text-sm">
                    <div className="font-black text-slate-900">{resOutput.student?.name} — {resOutput.student?.className}</div>
                    {resOutput.examResults.map((er: any, idx: number) => (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200">
                        <span className="font-bold">{er.examName}</span>
                        <span className="font-black text-emerald-700">{er.totalObtained}/{er.totalMax} ({er.percentage}%)</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {portalTab === 'hallticket' && (
              <div className="space-y-4">
                <form onSubmit={handleLookupHallTicket} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Examination</label>
                    <select value={htExamId} onChange={(e) => setHtExamId(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold">
                      {(data?.admitCardExams || []).length === 0 && <option value="">No exams open</option>}
                      {(data?.admitCardExams || []).map((ex: any) => (
                        <option key={ex.id} value={ex.id}>{ex.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Roll No</label>
                    <input type="text" required value={htRollNo} onChange={(e) => setHtRollNo(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Date of Birth</label>
                    <input type="date" required value={htDob} onChange={(e) => setHtDob(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold" />
                  </div>
                  <button type="submit" disabled={portalBusy} className="py-2.5 px-5 rounded-xl bg-[#0E2666] hover:bg-[#081742] text-white text-sm font-black cursor-pointer">
                    {portalBusy ? 'Fetching...' : 'Get Hall Ticket'}
                  </button>
                </form>
                {htOutput && (
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-black text-slate-900">{htOutput.student?.name}</div>
                      <div className="text-xs text-slate-600">Exam: {htOutput.exam?.name}</div>
                    </div>
                    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black cursor-pointer">
                      <Printer className="w-3.5 h-3.5" /> Print
                    </button>
                  </div>
                )}
              </div>
            )}

            {portalTab === 'fees' && (
              <div className="space-y-4">
                <form onSubmit={(e) => handleLookupFee(e)} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Student Name, Roll No, or Parent Phone</label>
                    <input type="text" required value={feeQuery} onChange={(e) => setFeeQuery(e.target.value)} placeholder="Search student fee balance..." className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold" />
                  </div>
                  <button type="submit" disabled={portalBusy} className="py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black cursor-pointer">
                    {portalBusy ? 'Checking...' : 'Check Fee Dues'}
                  </button>
                </form>
                {feeMatches.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {feeMatches.map((m: any) => (
                      <button key={m.id} type="button" onClick={() => handleLookupFee(undefined, m.id)} className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-indigo-50 border border-slate-200 text-xs font-bold cursor-pointer">
                        {m.name} ({m.className})
                      </button>
                    ))}
                  </div>
                )}
                {feeDetail && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div>
                      <div className="font-black text-slate-900">{feeDetail.student?.name}</div>
                      <div className="text-xs text-slate-600">Class: {feeDetail.student?.className}</div>
                    </div>
                    <div className="font-black text-emerald-700">
                      Pending Due: ₹{feeDetail.summary?.pendingAmount ?? feeDetail.pendingAmount ?? 0}
                    </div>
                  </div>
                )}
              </div>
            )}

            {portalTab === 'attendance' && (
              <div className="space-y-4">
                <form onSubmit={handleLookupAttendance} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Roll No / Adm No</label>
                    <input type="text" required value={attRollNo} onChange={(e) => setAttRollNo(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Date of Birth</label>
                    <input type="date" required value={attDob} onChange={(e) => setAttDob(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold" />
                  </div>
                  <button type="submit" disabled={portalBusy} className="py-2.5 px-5 rounded-xl bg-[#0E2666] hover:bg-[#081742] text-white text-sm font-black cursor-pointer">
                    {portalBusy ? 'Loading...' : 'Check Attendance'}
                  </button>
                </form>
                {attOutput && (
                  <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 text-sm font-bold text-slate-800">
                    {attOutput.student?.name} — Attendance: {attOutput.summary?.percentage ?? attOutput.percentage ?? 0}%
                  </div>
                )}
              </div>
            )}

            {portalTab === 'admission' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <form onSubmit={handleSubmitAdmission} className="space-y-3">
                  <h3 className="text-sm font-black text-slate-900">Quick Online Enquiry</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input type="text" required placeholder="Student Name" value={admForm.studentName} onChange={(e) => setAdmForm({ ...admForm, studentName: e.target.value })} className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" />
                    <input type="text" required placeholder="Father Name" value={admForm.fatherName} onChange={(e) => setAdmForm({ ...admForm, fatherName: e.target.value })} className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" />
                    <input type="tel" required placeholder="Mobile Number" value={admForm.phone} onChange={(e) => setAdmForm({ ...admForm, phone: e.target.value })} className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" />
                    <input type="text" placeholder="Class Applied" value={admForm.classApplied} onChange={(e) => setAdmForm({ ...admForm, classApplied: e.target.value })} className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" disabled={portalBusy} className="px-5 py-2.5 rounded-xl bg-[#0E2666] text-white text-xs font-black cursor-pointer">
                      Submit Enquiry
                    </button>
                    <Link to={applyPath} className="px-5 py-2.5 rounded-xl bg-amber-400 text-[#08193A] text-xs font-black">
                      Open Full Application Form →
                    </Link>
                  </div>
                  {admSubmitted && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" /> Application received for {admSubmitted.studentName}!
                    </div>
                  )}
                </form>

                <div className="space-y-3 border-t lg:border-t-0 lg:border-l border-slate-200 pt-4 lg:pt-0 lg:pl-6">
                  <h3 className="text-sm font-black text-slate-900">Track Application Status</h3>
                  <form onSubmit={handleCheckAdmissionStatus} className="flex gap-2">
                    <input type="tel" required placeholder="Enter registered phone" value={admStatusPhone} onChange={(e) => setAdmStatusPhone(e.target.value)} className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" />
                    <button type="submit" disabled={portalBusy} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black cursor-pointer">
                      Track
                    </button>
                  </form>
                  {admStatusList && (
                    <div className="space-y-2 text-xs">
                      {admStatusList.length === 0 ? (
                        <p className="text-slate-500">No applications found for this number.</p>
                      ) : (
                        admStatusList.map((a: any) => (
                          <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                            <span className="font-bold text-slate-900">{a.studentName} ({a.classApplied})</span>
                            <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-black">{a.status}</span>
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

      {/* 10. Results & Hall of Fame / School Toppers */}
      {toppers.length > 0 && (
        <section id="toppers-section" className="w-full px-4 sm:px-6 lg:px-8 py-12 bg-amber-50/40 border-b border-amber-100">
          <div className="space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-black uppercase tracking-wider">
                <Trophy className="w-3.5 h-3.5" /> Hall of Fame
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">Our School Toppers &amp; Achievers</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {toppers.map((tp: any) => (
                <div key={tp.id} className="rounded-2xl bg-white border border-amber-200 shadow-sm p-5 text-center space-y-3">
                  <div className="w-20 h-20 mx-auto rounded-full bg-amber-100 border-2 border-amber-400 overflow-hidden flex items-center justify-center">
                    {tp.photoUrl ? (
                      <img src={getPhotoUrl(tp.photoUrl)} alt={tp.studentName} className="w-full h-full object-cover" />
                    ) : (
                      <Trophy className="w-8 h-8 text-amber-600" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900">{tp.studentName}</h3>
                    <div className="text-sm font-black text-amber-700 mt-0.5">{tp.scoreOrRank}</div>
                    <div className="text-xs font-semibold text-slate-500 mt-0.5">{tp.className} • {tp.examTitle}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 11. Campus Gallery & Downloads / Circulars */}
      {((data?.media || []).length > 0 || downloads.length > 0) && (
        <section id="gallery-section" className="w-full px-4 sm:px-6 lg:px-8 py-12 bg-white border-b border-slate-200/80 space-y-10">
          {(data?.media || []).length > 0 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-black uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" /> Campus Gallery
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">Photos &amp; Videos</h2>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                  {(['ALL', 'PHOTO', 'VIDEO'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setMediaFilter(f)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-black cursor-pointer transition ${
                        mediaFilter === f ? 'bg-white text-[#0E2666] shadow-sm' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {filteredMedia.map((m: any) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setLightboxMedia(m)}
                    className="group text-left rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 shadow-sm hover:shadow-md cursor-pointer transition"
                  >
                    <div className="aspect-[16/10] bg-slate-200 relative overflow-hidden">
                      {String(m.mediaType).toUpperCase() === 'VIDEO' ? (
                        <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center text-white gap-1">
                          <PlayCircle className="w-10 h-10 text-[#F5C542]" />
                          <span className="text-[10px] font-bold uppercase">Watch Video</span>
                        </div>
                      ) : (
                        <img src={getPhotoUrl(m.url)} alt={m.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      )}
                    </div>
                    <div className="p-3.5">
                      <div className="text-[10px] font-black uppercase text-rose-600">{m.category}</div>
                      <div className="text-sm font-bold text-slate-900 truncate mt-0.5">{m.title}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {downloads.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <Download className="w-5 h-5 text-indigo-600" /> Circulars, Syllabus &amp; Downloads
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {downloads.map((d: any) => (
                  <a
                    key={d.id}
                    href={getPhotoUrl(d.fileUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 transition"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-black uppercase text-indigo-600">{d.category}</span>
                      <div className="text-sm font-bold text-slate-900 truncate">{d.title}</div>
                    </div>
                    <span className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-indigo-600 flex items-center justify-center shrink-0">
                      <Download className="w-4 h-4" />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 12. News, Events & Parent Testimonials */}
      {(newsList.length > 0 || testimonials.length > 0) && (
        <section id="news-section" className="w-full px-4 sm:px-6 lg:px-8 py-12 space-y-10">
          {newsList.length > 0 && (
            <div className="space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-black uppercase tracking-wider">
                  <Calendar className="w-3.5 h-3.5" /> Latest Updates
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">News &amp; Announcements</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {newsList.map((n: any) => (
                  <div key={n.id} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[10px] font-black uppercase">
                        {n.tag || 'News'}
                      </span>
                      {n.date && <span className="text-[11px] font-semibold text-slate-400">{String(n.date).slice(0, 10)}</span>}
                    </div>
                    <h3 className="font-black text-slate-900">{n.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{n.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {testimonials.length > 0 && (
            <div className="space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-black uppercase tracking-wider">
                  <Star className="w-3.5 h-3.5" /> Parent Voices
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">What Parents Say</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {testimonials.map((t: any) => (
                  <div key={t.id} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: t.rating || 5 }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400" />
                      ))}
                    </div>
                    <p className="text-sm text-slate-700 italic leading-relaxed">&ldquo;{t.text}&rdquo;</p>
                    <div className="pt-2 border-t border-slate-100">
                      <div className="font-black text-slate-900 text-sm">{t.name}</div>
                      <div className="text-xs text-slate-500">{t.role}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 13. FAQs Accordion */}
      {visibleFaqs.length > 0 && (
        <section id="faqs-section" className="w-full px-4 sm:px-6 lg:px-8 py-12 bg-white border-y border-slate-200/80">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="text-center">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">Frequently Asked Questions</h2>
            </div>
            <div className="space-y-2.5">
              {visibleFaqs.map((faq: any) => {
                const open = activeFaqId === faq.id;
                return (
                  <div key={faq.id} className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/50">
                    <button
                      type="button"
                      onClick={() => setActiveFaqId(open ? null : faq.id)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left font-bold text-slate-900 text-sm cursor-pointer hover:bg-slate-50"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                    </button>
                    {open && (
                      <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-200/70 pt-3 bg-white">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 14. Contact Us & Google Map */}
      <section id="contact-section" className="w-full px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-7 space-y-5">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-black uppercase tracking-wider">
                <Phone className="w-3.5 h-3.5" /> Get In Touch
              </span>
              <h2 className="text-2xl font-black text-slate-900 mt-2">Contact {schoolProfile.schoolName}</h2>
            </div>
            <div className="space-y-4 text-sm">
              {(settings?.contactAddress || footerConfig.addressText) && (
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-black uppercase text-slate-400">Campus Address</div>
                    <div className="font-semibold text-slate-800">{settings?.contactAddress || footerConfig.addressText}</div>
                  </div>
                </div>
              )}
              {(settings?.contactPhone || footerConfig.phoneText) && (
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-black uppercase text-slate-400">Phone</div>
                    <div className="font-bold text-slate-800">{settings?.contactPhone || footerConfig.phoneText}</div>
                  </div>
                </div>
              )}
              {(settings?.contactEmail || footerConfig.emailText) && (
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-black uppercase text-slate-400">Email</div>
                    <div className="font-bold text-slate-800">{settings?.contactEmail || footerConfig.emailText}</div>
                  </div>
                </div>
              )}
              {footerConfig.officeHoursText && (
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-black uppercase text-slate-400">Office Hours</div>
                    <div className="font-semibold text-slate-800">{footerConfig.officeHoursText}</div>
                  </div>
                </div>
              )}
            </div>

            {(settings?.facebookUrl || settings?.instagramUrl || settings?.youtubeUrl) && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                {settings?.facebookUrl && (
                  <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-extrabold hover:bg-blue-100 inline-flex items-center gap-1">
                    Facebook <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {settings?.instagramUrl && (
                  <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-extrabold hover:bg-rose-100 inline-flex items-center gap-1">
                    Instagram <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {settings?.youtubeUrl && (
                  <a href={settings.youtubeUrl} target="_blank" rel="noopener noreferrer" className="px-3.5 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-extrabold hover:bg-red-100 inline-flex items-center gap-1">
                    YouTube <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[300px]">
            {settings?.googleMapEmbedUrl ? (
              <iframe
                src={settings.googleMapEmbedUrl}
                title="Campus Location Map"
                className="w-full h-full min-h-[320px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="w-full h-full min-h-[300px] bg-gradient-to-br from-slate-100 to-indigo-50 flex flex-col items-center justify-center text-center p-8 space-y-3">
                <MapPin className="w-10 h-10 text-indigo-500" />
                <div className="font-black text-slate-800">{schoolProfile.schoolName}</div>
                <p className="text-xs text-slate-500 max-w-sm">
                  {settings?.contactAddress || footerConfig.addressText || 'Visit our campus during school hours.'}
                </p>
                {whatsappHref && (
                  <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black">
                    <MessageCircle className="w-4 h-4" /> Chat on WhatsApp
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 15. Institutional Footer (CMS Connected) */}
      <footer className="bg-gradient-to-b from-[#071B4B] to-[#04102E] text-blue-100 mt-auto">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-3">
            <div className="text-lg font-black text-white uppercase">{schoolProfile.schoolName}</div>
            <p className="text-xs text-blue-200/90 leading-relaxed">{footerConfig.tagline}</p>
            {footerConfig.locationBadgeText && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-[#F5C542]">
                <MapPin className="w-3.5 h-3.5" /> {footerConfig.locationBadgeText}
              </div>
            )}
            {footerConfig.showWhatsAppHelpdesk && whatsappHref && (
              <div className="pt-1">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black transition"
                >
                  <MessageCircle className="w-4 h-4" /> {footerConfig.whatsAppLabel || 'WhatsApp Helpdesk'}
                </a>
              </div>
            )}
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-6">
            {visibleFooterCols.map((col: any) => (
              <div key={col.id} className="space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-[#F5C542]">{col.title}</h4>
                <ul className="space-y-1.5 text-xs">
                  {(col.links || [])
                    .filter((l: any) => l.visible !== false)
                    .map((l: any) => (
                      <li key={l.id}>
                        <button
                          type="button"
                          onClick={() => handleSmartRoute(l.url)}
                          className="text-blue-100/90 hover:text-white hover:underline cursor-pointer text-left"
                        >
                          {l.label}
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
            {(extraFooterLinks.length > 0 || customPages.length > 0) && (
              <div className="space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-[#F5C542]">Pages &amp; Links</h4>
                <ul className="space-y-1.5 text-xs">
                  {extraFooterLinks.map((l: any) => (
                    <li key={l.id}>
                      <button type="button" onClick={() => handleSmartRoute(l.url)} className="text-blue-100/90 hover:text-white hover:underline cursor-pointer text-left">
                        {l.label}
                      </button>
                    </li>
                  ))}
                  {customPages.map((p: any) => (
                    <li key={p.id}>
                      <button type="button" onClick={() => setSelectedCustomPage(p)} className="text-blue-100/90 hover:text-white hover:underline cursor-pointer text-left">
                        {p.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-white/10 px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-blue-200/80">
          <span>{footerConfig.copyrightText || `© ${new Date().getFullYear()} ${schoolProfile.schoolName}. All Rights Reserved.`}</span>
          {footerConfig.showPrivacyPolicy !== false && (
            <button type="button" onClick={() => setShowPrivacyModal(true)} className="hover:text-white underline cursor-pointer">
              {footerConfig.privacyPolicyLabel || 'Privacy Policy'}
            </button>
          )}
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
              {selectedCustomPage.pdfUrl && (
                <a
                  href={getPhotoUrl(selectedCustomPage.pdfUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E2666] text-white text-xs font-black"
                >
                  <Download className="w-4 h-4" /> View / Download Attachment
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Privacy Policy Modal */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[80vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="px-6 py-4 bg-[#0B2B5E] text-white flex items-center justify-between">
              <h3 className="text-lg font-black">{footerConfig.privacyPolicyLabel || 'Privacy Policy'}</h3>
              <button type="button" onClick={() => setShowPrivacyModal(false)} className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {pagesConfig.privacyPolicyText ||
                `${schoolProfile.schoolName} respects the privacy of students and parents. Information submitted on this portal is used strictly for school academic and administrative communication.`}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Gallery */}
      {lightboxMedia && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setLightboxMedia(null)}>
          <div className="relative max-w-4xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setLightboxMedia(null)} className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            {String(lightboxMedia.mediaType).toUpperCase() === 'VIDEO' ? (
              <div className="p-8 text-center space-y-4">
                <PlayCircle className="w-12 h-12 text-indigo-600 mx-auto" />
                <h3 className="font-black text-slate-900">{lightboxMedia.title}</h3>
                <a href={lightboxMedia.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0E2666] text-white text-sm font-black">
                  Open Video <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            ) : (
              <div>
                <img src={getPhotoUrl(lightboxMedia.url)} alt={lightboxMedia.title} className="w-full max-h-[75vh] object-contain bg-slate-900" />
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-black uppercase text-rose-600">{lightboxMedia.category}</div>
                    <div className="font-black text-slate-900">{lightboxMedia.title}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating WhatsApp Helpdesk (CMS Toggle Controlled) */}
      {themeConfig.showFloatingWhatsApp !== false && whatsappHref && (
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
