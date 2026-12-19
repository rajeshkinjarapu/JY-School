import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Download,
  Edit2,
  ExternalLink,
  FileText,
  Globe,
  Layout,
  LayoutDashboard,
  Link2,
  MessageSquareQuote,
  Newspaper,
  PanelBottom,
  Phone,
  RefreshCw,
  Save,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';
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
} from './websiteCmsTypes';
import { SCHOOL_NAME, SCHOOL_SHORT_NAME, getSchoolBranding } from '../../config/branding';
import { WebsiteFooterEditor, WebsiteHeaderEditor } from './WebsiteHeaderFooterEditor';
import { WebsiteBuiltInPagesEditor, WebsiteHomeEditor } from './WebsiteHomeAndPagesEditor';

// Smooth "live website" easing used across the studio
const CMS_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type WebsiteTab =
  | 'overview'
  | 'header'
  | 'footer'
  | 'home_studio'
  | 'builtin_pages'
  | 'pages'
  | 'results'
  | 'media'
  | 'content'
  | 'contact';

const PROGRAM_ICON_OPTIONS = [
  { label: 'STEM / Lab Flask', value: 'fa-flask' },
  { label: 'Robotics / AI', value: 'fa-robot' },
  { label: 'Sports & Athletics', value: 'fa-futbol' },
  { label: 'Arts & Creativity', value: 'fa-palette' },
  { label: 'Languages', value: 'fa-language' },
  { label: 'IIT / JEE Math', value: 'fa-square-root-variable' },
  { label: 'NEET / Biology', value: 'fa-dna' },
  { label: 'Books & Olympiad', value: 'fa-book-open' },
];

const DEFAULT_SETTINGS = {
  heroTitle: 'Shaping Brilliant Minds, Building Futures',
  heroSubtitle: 'IIT / NEET / OLYMPIAD FOUNDATION',
  heroDescription:
    `At ${SCHOOL_NAME}, we empower students with knowledge, values, and skills — nurturing every child to become a confident global citizen.`,
  heroImageUrl: '',
  heroVideoUrl: '',
  admissionsBannerTitle: 'ADMISSIONS OPEN FOR',
  admissionsYear: '2026 - 2027',
  missionText: DEFAULT_PAGES_CONFIG.missionText,
  visionText: DEFAULT_PAGES_CONFIG.visionText,
  principalName: 'Principal',
  principalMessage: '',
  principalPhotoUrl: '',
  contactPhone: '',
  contactEmail: '',
  contactAddress: '',
  whatsappNumber: '',
  googleMapEmbedUrl: '',
  facebookUrl: '',
  instagramUrl: '',
  youtubeUrl: '',
  showFacultySection: true,
};

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

function buildTenantCmsFallbacks(profile?: any) {
  const b = getSchoolBranding();
  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const isClient = profile ? profile.isPrimary === false : !b.isPrimary;
  if (!isClient) {
    return {
      isClient: false,
      header: DEFAULT_HEADER_CONFIG,
      footer: DEFAULT_FOOTER_CONFIG,
      pages: DEFAULT_PAGES_CONFIG,
      theme: DEFAULT_THEME_CONFIG,
    };
  }
  const schoolName = String(profile?.schoolName || b.schoolName || 'Our School').trim();
  const schoolCode = String(profile?.schoolCode || b.schoolCode || '').toUpperCase();
  const cityState = [profile?.city || b.city, profile?.state || b.state].filter(Boolean).join(', ');
  const addressText = String(profile?.address || b.address || cityState || '').trim();
  const phoneText = String(profile?.phone || b.phone || '').trim();
  const emailText = String(profile?.email || b.email || '').trim();
  const siteUrl = schoolCode ? `${originUrl}/site/${encodeURIComponent(schoolCode)}` : originUrl;
  const loginUrl = schoolCode ? `${originUrl}/s/${encodeURIComponent(schoolCode)}` : `${originUrl}/login`;

  return {
    isClient: true,
    header: {
      ...DEFAULT_HEADER_CONFIG,
      schoolSuperTitle: '',
      schoolMainTitle: schoolName,
      schoolSubTitle: cityState,
      taglineTitle: profile?.boardType || 'CBSE / ICSE / State Board',
      taglineSubtitle: profile?.tagline || b.tagline || 'Nursery to Class X • English Medium',
      loginUrl,
    },
    footer: {
      ...DEFAULT_FOOTER_CONFIG,
      tagline: profile?.tagline || b.tagline || `${schoolName} • Empowering Students for a Brighter Future.`,
      addressText,
      phoneText,
      emailText,
      copyrightText: `© ${new Date().getFullYear()} ${schoolName}. All Rights Reserved.`,
      locationBadgeText: cityState || schoolName,
    },
    pages: {
      ...DEFAULT_PAGES_CONFIG,
      visionText: `Being a benchmark institution in ${cityState || 'our community'} for academic excellence, competitive readiness, and smart digital mentorship.`,
      historyText: `${schoolName} is dedicated to delivering structured education, strong Mathematics and Science foundations, and holistic mentorship.`,
      faqs: (DEFAULT_PAGES_CONFIG.faqs || []).map((f) => ({
        ...f,
        question: String(f.question || '').replace(/SRI VENKATESWARA JY SCHOOL|JY SCHOOL/gi, schoolName),
        answer: String(f.answer || '').replace(/Narasannapeta[^.]*\./gi, `${cityState || 'the city'}.`),
      })),
      privacyPolicyText: `${schoolName} collects student, parent, and fee records strictly for academic administration and transparent parent communication.`,
    },
    theme: {
      ...DEFAULT_THEME_CONFIG,
      publicSiteUrl: siteUrl,
      whatsAppGreeting: `Hello! I would like to enquire about admissions / fees at ${schoolName}.`,
    },
  };
}

export const WebsiteManagerPage: React.FC = () => {
  const initialFb = buildTenantCmsFallbacks();
  const [activeTab, setActiveTab] = useState<WebsiteTab>('overview');
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [schoolProfile, setSchoolProfile] = useState<any>(null);

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [headerConfig, setHeaderConfig] = useState<WebsiteHeaderConfig>(initialFb.header);
  const [footerConfig, setFooterConfig] = useState<WebsiteFooterConfig>(initialFb.footer);
  const [homeConfig, setHomeConfig] = useState<WebsiteHomeConfig>(DEFAULT_HOME_CONFIG);
  const [pagesConfig, setPagesConfig] = useState<WebsitePagesConfig>(initialFb.pages);
  const [themeConfig, setThemeConfig] = useState<WebsiteThemeConfig>(initialFb.theme);

  const [programs, setPrograms] = useState<any[]>([]);
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const [navLinks, setNavLinks] = useState<any[]>([]);
  const [customPages, setCustomPages] = useState<any[]>([]);
  const [media, setMedia] = useState<any[]>([]);
  const [downloads, setDownloads] = useState<any[]>([]);
  const [toppers, setToppers] = useState<any[]>([]);
  const [adminExams, setAdminExams] = useState<any[]>([]);

  // Forms
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [programForm, setProgramForm] = useState({
    title: '',
    description: '',
    icon: 'fa-flask',
    color: 'blue',
    order: 0,
  });

  const [editingTestimonialId, setEditingTestimonialId] = useState<string | null>(null);
  const [testimonialForm, setTestimonialForm] = useState({
    name: '',
    role: '',
    text: '',
    rating: 5,
    order: 0,
  });

  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [newsForm, setNewsForm] = useState({
    title: '',
    description: '',
    tag: 'Announcement',
    date: new Date().toISOString().slice(0, 10),
    order: 0,
  });

  const [navForm, setNavForm] = useState({
    label: '',
    url: '',
    group: 'HEADER',
    badgeText: '',
    openInNewTab: false,
    order: 0,
  });

  const [pageForm, setPageForm] = useState({
    id: '',
    slug: '',
    title: '',
    subtitle: '',
    category: 'Academics',
    content: '',
    bannerUrl: '',
    pdfUrl: '',
    addToMenuGroup: 'NONE' as 'NONE' | 'HEADER' | 'FOOTER',
  });

  const [mediaForm, setMediaForm] = useState({
    mediaType: 'PHOTO',
    title: '',
    category: 'Campus Tour',
    url: '',
    thumbnailUrl: '',
    description: '',
    isFeatured: false,
  });

  const [downloadForm, setDownloadForm] = useState({
    title: '',
    category: 'CIRCULAR',
    fileUrl: '',
    isTicker: true,
    publishDate: new Date().toISOString().slice(0, 10),
  });

  const [topperForm, setTopperForm] = useState({
    studentName: '',
    className: '',
    examTitle: 'Annual Merit',
    scoreOrRank: '',
    photoUrl: '',
    academicYear: '2026-2027',
  });

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const uploadFileToServer = async (file: File): Promise<string | null> => {
    const toastId = toast.loading('Uploading file...');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res: any = await api.post('/api/uploads/share', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res?.data?.url || res?.data?.data?.url || null;
      if (!url) throw new Error('No file URL returned');
      toast.success('File uploaded!', { id: toastId });
      return url;
    } catch {
      toast.error('Failed to upload file', { id: toastId });
      return null;
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [dataRes, examsRes] = await Promise.all([
        api.get('/api/website/data', { timeout: 12000 }),
        api.get('/api/website/admin/exams', { timeout: 12000 }).catch(() => null),
      ]);
      const payload = unwrap(dataRes);
      if (payload) {
        if (payload.schoolProfile) {
          setSchoolProfile(payload.schoolProfile);
        }
        const fb = buildTenantCmsFallbacks(payload.schoolProfile);
        const svjyRegex = /SRI\s*VENKATESWARA|JY\s*SCHOOL|NARASANNAPETA|SRIKAKULAM|svjyschool|95029\s*24437/i;

        if (payload.settings) {
          const s = payload.settings;
          const cleanAddr =
            s.contactAddress && !/123\s+education\s+street/i.test(s.contactAddress) && (!fb.isClient || !svjyRegex.test(s.contactAddress))
              ? s.contactAddress
              : fb.footer.addressText || DEFAULT_SETTINGS.contactAddress;
          setSettings((prev) => ({
            ...prev,
            ...s,
            contactAddress: cleanAddr,
            heroImageUrl: s.heroImageUrl || '',
            heroVideoUrl: s.heroVideoUrl || '',
            principalName: s.principalName || 'Principal',
            principalMessage: s.principalMessage || '',
            principalPhotoUrl: s.principalPhotoUrl || '',
            whatsappNumber: s.whatsappNumber || '',
            googleMapEmbedUrl: s.googleMapEmbedUrl || '',
            facebookUrl: s.facebookUrl || '',
            instagramUrl: s.instagramUrl || '',
            youtubeUrl: s.youtubeUrl || '',
          }));

          const hc = s.headerConfig ? { ...fb.header, ...s.headerConfig } : fb.header;
          if (fb.isClient && svjyRegex.test(`${hc.schoolSuperTitle} ${hc.schoolMainTitle} ${hc.schoolSubTitle}`)) {
            hc.schoolSuperTitle = fb.header.schoolSuperTitle;
            hc.schoolMainTitle = fb.header.schoolMainTitle;
            hc.schoolSubTitle = fb.header.schoolSubTitle;
          }
          setHeaderConfig(hc);

          const fc = s.footerConfig ? { ...fb.footer, ...s.footerConfig } : fb.footer;
          if (fb.isClient) {
            if (svjyRegex.test(fc.addressText || '')) fc.addressText = fb.footer.addressText;
            if (svjyRegex.test(fc.phoneText || '')) fc.phoneText = fb.footer.phoneText;
            if (svjyRegex.test(fc.emailText || '')) fc.emailText = fb.footer.emailText;
            if (svjyRegex.test(fc.copyrightText || '')) fc.copyrightText = fb.footer.copyrightText;
            if (svjyRegex.test(fc.locationBadgeText || '')) fc.locationBadgeText = fb.footer.locationBadgeText;
          }
          setFooterConfig(fc);

          if (s.homeConfig) {
            setHomeConfig({ ...DEFAULT_HOME_CONFIG, ...s.homeConfig });
          }

          const pc = s.pagesConfig ? { ...fb.pages, ...s.pagesConfig } : fb.pages;
          if (fb.isClient && svjyRegex.test(pc.historyText || '')) {
            pc.historyText = fb.pages.historyText;
          }
          setPagesConfig(pc);

          const tc = s.themeConfig ? { ...fb.theme, ...s.themeConfig } : fb.theme;
          const originNow = typeof window !== 'undefined' ? window.location.origin : '';
          if (fb.isClient) {
            if (!tc.publicSiteUrl || tc.publicSiteUrl === originNow || /jyschool\.vercel\.app/i.test(tc.publicSiteUrl)) {
              tc.publicSiteUrl = fb.theme.publicSiteUrl;
            }
            if (!tc.whatsAppGreeting || svjyRegex.test(tc.whatsAppGreeting)) {
              tc.whatsAppGreeting = fb.theme.whatsAppGreeting;
            }
          }
          setThemeConfig(tc);
        } else {
          setHeaderConfig(fb.header);
          setFooterConfig(fb.footer);
          setPagesConfig(fb.pages);
          setThemeConfig(fb.theme);
        }
        setPrograms(payload.programs || []);
        setTestimonials(payload.testimonials || []);
        setNews(payload.news || []);
        setNavLinks(payload.navLinks || []);
        setCustomPages(payload.customPages || []);
        setMedia(payload.media || []);
        setDownloads(payload.downloads || []);
        setToppers(payload.toppers || []);
      }
      const exList = unwrap(examsRes);
      setAdminExams(Array.isArray(exList) ? exList : []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load Website CMS data');
    } finally {
      setLoading(false);
    }
  };

  const persistAllSettings = async (overridePayload: Record<string, any> = {}, successMsg?: string) => {
    setSavingSettings(true);
    try {
      const payload = {
        ...settings,
        headerConfig,
        footerConfig,
        homeConfig,
        pagesConfig,
        themeConfig,
        ...overridePayload,
      };
      const res: any = await api.put('/api/website/settings', payload);
      const saved = unwrap(res);
      if (saved) {
        setSettings((prev) => ({ ...prev, ...saved }));
      }
      toast.success(successMsg || 'Saved & synced live to Public Website!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save website settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleExamPublish = async (
    examId: string,
    field: 'publicResultPublished' | 'admitCardPublished',
    nextVal: boolean
  ) => {
    setAdminExams((prev) => prev.map((ex) => (ex.id === examId ? { ...ex, [field]: nextVal } : ex)));
    try {
      await api.put(`/api/website/admin/exams/${examId}/publish`, { [field]: nextVal });
      toast.success(
        field === 'publicResultPublished'
          ? nextVal
            ? 'Exam results published live!'
            : 'Exam results hidden from website'
          : nextVal
            ? 'Hall Ticket downloads enabled on website!'
            : 'Hall Ticket downloads disabled'
      );
    } catch {
      toast.error('Failed to update exam publish visibility');
      fetchData();
    }
  };

  // PROGRAMS CRUD
  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!programForm.title.trim() || !programForm.description.trim()) return;
    try {
      if (editingProgramId) {
        const res: any = await api.put(`/api/website/programs/${editingProgramId}`, {
          ...programForm,
          order: Number(programForm.order),
        });
        setPrograms((prev) => prev.map((p) => (p.id === editingProgramId ? unwrap(res) : p)));
        toast.success('Program updated!');
      } else {
        const res: any = await api.post('/api/website/programs', {
          ...programForm,
          order: programs.length + 1,
        });
        setPrograms((prev) => [...prev, unwrap(res)]);
        toast.success('Program added!');
      }
      setEditingProgramId(null);
      setProgramForm({ title: '', description: '', icon: 'fa-flask', color: 'blue', order: 0 });
    } catch {
      toast.error('Failed to save program');
    }
  };

  const handleDeleteProgram = async (id: string) => {
    await api.delete(`/api/website/programs/${id}`);
    setPrograms((prev) => prev.filter((p) => p.id !== id));
    toast.success('Removed');
  };

  // TESTIMONIALS CRUD
  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testimonialForm.name.trim() || !testimonialForm.text.trim()) return;
    try {
      if (editingTestimonialId) {
        const res: any = await api.put(
          `/api/website/testimonials/${editingTestimonialId}`,
          testimonialForm
        );
        setTestimonials((prev) =>
          prev.map((t) => (t.id === editingTestimonialId ? unwrap(res) : t))
        );
        toast.success('Review updated!');
      } else {
        const res: any = await api.post('/api/website/testimonials', {
          ...testimonialForm,
          order: testimonials.length + 1,
        });
        setTestimonials((prev) => [...prev, unwrap(res)]);
        toast.success('Review added!');
      }
      setEditingTestimonialId(null);
      setTestimonialForm({ name: '', role: '', text: '', rating: 5, order: 0 });
    } catch {
      toast.error('Failed to save review');
    }
  };

  const handleDeleteTestimonial = async (id: string) => {
    await api.delete(`/api/website/testimonials/${id}`);
    setTestimonials((prev) => prev.filter((t) => t.id !== id));
    toast.success('Deleted');
  };

  // NEWS CRUD
  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsForm.title.trim() || !newsForm.description.trim()) return;
    try {
      if (editingNewsId) {
        const res: any = await api.put(`/api/website/news/${editingNewsId}`, newsForm);
        setNews((prev) => prev.map((n) => (n.id === editingNewsId ? unwrap(res) : n)));
        toast.success('Bulletin updated!');
      } else {
        const res: any = await api.post('/api/website/news', {
          ...newsForm,
          order: news.length + 1,
        });
        setNews((prev) => [...prev, unwrap(res)]);
        toast.success('News published!');
      }
      setEditingNewsId(null);
      setNewsForm({
        title: '',
        description: '',
        tag: 'Announcement',
        date: new Date().toISOString().slice(0, 10),
        order: 0,
      });
    } catch {
      toast.error('Failed to save news');
    }
  };

  const handleDeleteNews = async (id: string) => {
    await api.delete(`/api/website/news/${id}`);
    setNews((prev) => prev.filter((n) => n.id !== id));
    toast.success('Deleted');
  };

  // EXTRA LINKS CRUD
  const handleAddNavLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!navForm.label.trim() || !navForm.url.trim()) return;
    try {
      await api.post('/api/website/nav-links', { ...navForm, order: navLinks.length + 1 });
      toast.success('Menu link added live!');
      setNavForm({ label: '', url: '', group: 'HEADER', badgeText: '', openInNewTab: false, order: 0 });
      fetchData();
    } catch {
      toast.error('Failed to add nav link');
    }
  };

  const handleDeleteNavLink = async (id: string) => {
    await api.delete(`/api/website/nav-links/${id}`);
    setNavLinks((prev) => prev.filter((n) => n.id !== id));
    toast.success('Link removed');
  };

  // CUSTOM PAGES CRUD (+ 1-Click Auto Menu Link)
  const handleSaveCustomPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pageForm.title.trim() || !pageForm.content.trim()) return;
    try {
      const res: any = await api.post('/api/website/custom-pages', pageForm);
      const savedPage = unwrap(res);
      const targetSlug =
        savedPage?.slug ||
        pageForm.slug ||
        pageForm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (pageForm.addToMenuGroup !== 'NONE') {
        await api.post('/api/website/nav-links', {
          label: pageForm.title,
          url: `#page/${targetSlug}`,
          group: pageForm.addToMenuGroup,
          badgeText: 'NEW',
          openInNewTab: false,
          order: navLinks.length + 1,
        });
      }
      toast.success('Custom page published live!');
      setPageForm({
        id: '',
        slug: '',
        title: '',
        subtitle: '',
        category: 'Academics',
        content: '',
        bannerUrl: '',
        pdfUrl: '',
        addToMenuGroup: 'NONE',
      });
      fetchData();
    } catch {
      toast.error('Failed to save custom page');
    }
  };

  const handleDeleteCustomPage = async (id: string) => {
    await api.delete(`/api/website/custom-pages/${id}`);
    setCustomPages((prev) => prev.filter((p) => p.id !== id));
    toast.success('Page deleted');
  };

  // MEDIA CRUD
  const handleAddMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaForm.title.trim() || !mediaForm.url.trim()) return;
    try {
      await api.post('/api/website/media', { ...mediaForm, order: media.length + 1 });
      toast.success(`${mediaForm.mediaType === 'VIDEO' ? 'Video' : 'Photo'} added to gallery!`);
      setMediaForm({
        mediaType: 'PHOTO',
        title: '',
        category: 'Campus Tour',
        url: '',
        thumbnailUrl: '',
        description: '',
        isFeatured: false,
      });
      fetchData();
    } catch {
      toast.error('Failed to add media');
    }
  };

  const handleDeleteMedia = async (id: string) => {
    await api.delete(`/api/website/media/${id}`);
    setMedia((prev) => prev.filter((m) => m.id !== id));
    toast.success('Media removed');
  };

  // DOWNLOADS & TICKER CRUD
  const handleAddDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!downloadForm.title.trim() || !downloadForm.fileUrl.trim()) return;
    try {
      await api.post('/api/website/downloads', downloadForm);
      toast.success('Circular / Download published!');
      setDownloadForm({
        title: '',
        category: 'CIRCULAR',
        fileUrl: '',
        isTicker: true,
        publishDate: new Date().toISOString().slice(0, 10),
      });
      fetchData();
    } catch {
      toast.error('Failed to publish circular');
    }
  };

  const handleDeleteDownload = async (id: string) => {
    await api.delete(`/api/website/downloads/${id}`);
    setDownloads((prev) => prev.filter((d) => d.id !== id));
    toast.success('Removed');
  };

  // TOPPERS CRUD
  const handleAddTopper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topperForm.studentName.trim() || !topperForm.scoreOrRank.trim()) return;
    try {
      await api.post('/api/website/toppers', { ...topperForm, order: toppers.length + 1 });
      toast.success('Topper added to Hall of Fame!');
      setTopperForm({
        studentName: '',
        className: '',
        examTitle: 'Annual Merit',
        scoreOrRank: '',
        photoUrl: '',
        academicYear: '2026-2027',
      });
      fetchData();
    } catch {
      toast.error('Failed to add topper');
    }
  };

  const handleDeleteTopper = async (id: string) => {
    await api.delete(`/api/website/toppers/${id}`);
    setToppers((prev) => prev.filter((t) => t.id !== id));
    toast.success('Removed');
  };

  if (loading) return <LoadingSpinner size="lg" className="h-[70vh]" />;

  const navGroups: {
    groupTitle: string;
    items: {
      id: WebsiteTab;
      label: string;
      shortLabel: string;
      icon: any;
      badge?: string;
      tone: string;
      iconBg: string;
      activeGrad: string;
      idleChip: string;
    }[];
  }[] = [
    {
      groupTitle: 'Design & Structure',
      items: [
        {
          id: 'overview',
          label: 'Visual Blueprint',
          shortLabel: 'Blueprint',
          icon: LayoutDashboard,
          tone: 'text-indigo-600',
          iconBg: 'bg-indigo-100/80 border-indigo-200',
          activeGrad: 'from-indigo-600 via-violet-600 to-purple-600',
          idleChip: 'hover:bg-indigo-50/90 hover:border-indigo-300 hover:text-indigo-700',
        },
        {
          id: 'header',
          label: 'Header & Menus',
          shortLabel: 'Header',
          icon: Layout,
          badge: `${headerConfig.navItems.filter((n) => n.visible !== false).length}`,
          tone: 'text-blue-600',
          iconBg: 'bg-blue-100/80 border-blue-200',
          activeGrad: 'from-blue-600 to-indigo-600',
          idleChip: 'hover:bg-blue-50/90 hover:border-blue-300 hover:text-blue-700',
        },
        {
          id: 'footer',
          label: 'Footer Studio',
          shortLabel: 'Footer',
          icon: PanelBottom,
          badge: `${footerConfig.columns.filter((c) => c.visible !== false).length}`,
          tone: 'text-sky-600',
          iconBg: 'bg-sky-100/80 border-sky-200',
          activeGrad: 'from-sky-500 to-cyan-600',
          idleChip: 'hover:bg-sky-50/90 hover:border-sky-300 hover:text-sky-700',
        },
        {
          id: 'home_studio',
          label: 'Hero, Principal & Cards',
          shortLabel: 'Hero & Cards',
          icon: Sparkles,
          tone: 'text-amber-600',
          iconBg: 'bg-amber-100/80 border-amber-200',
          activeGrad: 'from-amber-500 to-orange-600',
          idleChip: 'hover:bg-amber-50/90 hover:border-amber-300 hover:text-amber-800',
        },
      ],
    },
    {
      groupTitle: 'Pages & Content',
      items: [
        {
          id: 'builtin_pages',
          label: 'Built-In Pages & FAQs',
          shortLabel: 'Built-In',
          icon: BookOpen,
          tone: 'text-emerald-600',
          iconBg: 'bg-emerald-100/80 border-emerald-200',
          activeGrad: 'from-emerald-500 to-teal-600',
          idleChip: 'hover:bg-emerald-50/90 hover:border-emerald-300 hover:text-emerald-700',
        },
        {
          id: 'pages',
          label: 'Custom Pages',
          shortLabel: 'Custom',
          icon: FileText,
          badge: customPages.length ? `${customPages.length}` : undefined,
          tone: 'text-violet-600',
          iconBg: 'bg-violet-100/80 border-violet-200',
          activeGrad: 'from-violet-600 to-purple-600',
          idleChip: 'hover:bg-violet-50/90 hover:border-violet-300 hover:text-violet-700',
        },
        {
          id: 'media',
          label: 'Gallery & Circulars',
          shortLabel: 'Gallery',
          icon: Video,
          badge: media.length + downloads.length ? `${media.length + downloads.length}` : undefined,
          tone: 'text-rose-600',
          iconBg: 'bg-rose-100/80 border-rose-200',
          activeGrad: 'from-rose-500 to-pink-600',
          idleChip: 'hover:bg-rose-50/90 hover:border-rose-300 hover:text-rose-700',
        },
        {
          id: 'content',
          label: 'News, Programs & Reviews',
          shortLabel: 'News & Info',
          icon: Newspaper,
          tone: 'text-teal-600',
          iconBg: 'bg-teal-100/80 border-teal-200',
          activeGrad: 'from-teal-500 to-emerald-600',
          idleChip: 'hover:bg-teal-50/90 hover:border-teal-300 hover:text-teal-700',
        },
      ],
    },
    {
      groupTitle: 'Exams & Contact',
      items: [
        {
          id: 'results',
          label: 'Results & Toppers',
          shortLabel: 'Toppers',
          icon: Award,
          tone: 'text-orange-600',
          iconBg: 'bg-orange-100/80 border-orange-200',
          activeGrad: 'from-orange-500 to-amber-600',
          idleChip: 'hover:bg-orange-50/90 hover:border-orange-300 hover:text-orange-700',
        },
        {
          id: 'contact',
          label: 'Contact, Map & WhatsApp',
          shortLabel: 'Contact',
          icon: Phone,
          tone: 'text-green-600',
          iconBg: 'bg-green-100/80 border-green-200',
          activeGrad: 'from-emerald-600 to-green-600',
          idleChip: 'hover:bg-green-50/90 hover:border-green-300 hover:text-green-700',
        },
      ],
    },
  ];

  const activeNavMeta = navGroups.flatMap((g) => g.items).find((i) => i.id === activeTab);
  const currentBranding = getSchoolBranding();
  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const activeSchoolCode = String(schoolProfile?.schoolCode || currentBranding.schoolCode || 'SVJY').toUpperCase();
  const builtInSiteUrl = `${originUrl}/site/${encodeURIComponent(activeSchoolCode)}`;
  const configuredPublicUrl = String(themeConfig.publicSiteUrl || '').trim();
  const effectiveLiveWebsiteUrl =
    configuredPublicUrl && !configuredPublicUrl.includes('jyschool.vercel.app') && configuredPublicUrl !== originUrl
      ? configuredPublicUrl
      : builtInSiteUrl;

  return (
    <div className="relative min-h-screen bg-[#F5F7FF] text-slate-800 flex flex-col overflow-hidden">
      {/* Animated ambient background */}
      <motion.div
        aria-hidden
        animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-32 -left-32 w-[460px] h-[460px] rounded-full bg-indigo-400/20 blur-3xl"
      />
      <motion.div
        aria-hidden
        animate={{ x: [0, -40, 0], y: [0, 40, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute top-40 -right-32 w-[420px] h-[420px] rounded-full bg-fuchsia-400/15 blur-3xl"
      />
      <motion.div
        aria-hidden
        animate={{ x: [0, 30, 0], y: [0, -30, 0] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute bottom-0 left-1/3 w-[420px] h-[420px] rounded-full bg-amber-300/15 blur-3xl"
      />

      <PageHeader
        title="Website Control Studio"
        icon={<Globe className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <motion.a
              href={effectiveLiveWebsiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              className="group relative overflow-hidden px-4 py-2 rounded-xl bg-gradient-to-r from-amber-300 to-amber-400 text-slate-900 text-xs font-black flex items-center gap-1.5 shadow-md shadow-amber-500/30"
            >
              <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
              <ExternalLink className="relative w-3.5 h-3.5" />
              <span className="relative">Open Live Website</span>
            </motion.a>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                navigator.clipboard.writeText(effectiveLiveWebsiteUrl);
                toast.success('School website URL copied!');
              }}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors"
              title={effectiveLiveWebsiteUrl}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Copy Website Link</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95, rotate: -10 }}
              onClick={fetchData}
              className="px-3.5 py-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </motion.button>
          </div>
        }
      />

      {/* STUDIO WORKSPACE: sidebar navigation + editor canvas */}
      <div className="relative flex-1 w-full grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-4 px-3 sm:px-5 lg:px-6 py-4">

        {/* ── SIDEBAR NAVIGATION ── */}
        <motion.aside
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: CMS_EASE }}
          className="lg:sticky lg:top-4 self-start bg-white/80 backdrop-blur-xl rounded-2xl ring-1 ring-white shadow-[0_12px_40px_-22px_rgba(79,70,229,0.45)] overflow-hidden"
        >
          {/* Studio status card */}
          <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-4 text-white">
            <div className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-white/15 blur-2xl" />
            <div className="relative flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white/80">Studio</span>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black bg-white/20 ring-1 ring-white/30 px-2 py-0.5 rounded-full">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
                </span>
                Live
              </span>
            </div>
            <p className="relative mt-2 text-sm font-black leading-tight truncate">{SCHOOL_NAME}</p>
            <p className="relative mt-1 text-[11px] font-semibold text-white/80">
              School Code <span className="ml-1 px-1.5 py-0.5 rounded-md bg-white/20 font-black">{activeSchoolCode}</span>
            </p>
          </div>

          {/* Mobile: horizontal scroll chips · Desktop: grouped vertical list */}
          <nav className="p-2.5 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible scrollbar-none">
            {navGroups.map((grp) => (
              <div key={grp.groupTitle} className="flex lg:flex-col gap-1 lg:mb-2 shrink-0">
                <p className="hidden lg:block px-3 pt-2 pb-1 text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                  {grp.groupTitle}
                </p>
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      title={item.label}
                      onClick={() => setActiveTab(item.id)}
                      whileTap={{ scale: 0.98 }}
                      className={`group relative shrink-0 flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left cursor-pointer transition-colors ${
                        active ? 'text-white' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="cms-active-nav"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className={`absolute inset-0 rounded-xl bg-gradient-to-r ${item.activeGrad} shadow-lg shadow-indigo-500/25`}
                        />
                      )}
                      <span
                        className={`relative z-10 w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 transition-transform duration-300 group-hover:scale-110 ${
                          active ? 'bg-white/20 border-white/30' : item.iconBg
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${active ? 'text-white' : item.tone}`} />
                      </span>
                      <span className="relative z-10 text-xs font-extrabold whitespace-nowrap lg:whitespace-normal lg:flex-1 leading-tight">
                        <span className="lg:hidden">{item.shortLabel}</span>
                        <span className="hidden lg:inline">{item.label}</span>
                      </span>
                      {item.badge && (
                        <span
                          className={`relative z-10 px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                            active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            ))}
          </nav>
        </motion.aside>

        {/* ── ACTIVE SECTION EDITOR CANVAS ── */}
        <main className="min-w-0 flex flex-col gap-4">
          {activeTab !== 'overview' && activeNavMeta && (
            <motion.div
              key={`head-${activeTab}`}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: CMS_EASE }}
              className={`shrink-0 relative overflow-hidden rounded-2xl bg-gradient-to-r ${activeNavMeta.activeGrad} px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-[0_14px_40px_-20px_rgba(79,70,229,0.6)]`}
            >
              <div className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-white/15 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-20 left-1/4 w-56 h-56 rounded-full bg-white/10 blur-2xl" />
              <div className="relative flex items-center gap-3 min-w-0">
                <motion.span
                  whileHover={{ rotate: -8, scale: 1.08 }}
                  className="w-11 h-11 rounded-xl bg-white/20 ring-1 ring-white/30 backdrop-blur-sm text-white flex items-center justify-center shrink-0"
                >
                  <activeNavMeta.icon className="w-5 h-5" />
                </motion.span>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-black text-white leading-tight truncate">{activeNavMeta.label}</h2>
                  <p className="text-[11px] sm:text-xs font-semibold text-white/85 truncate">
                    Every edit updates the live school website immediately after saving.
                  </p>
                </div>
              </div>
              {(
                <motion.button
                  type="button"
                  whileHover={{ x: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setActiveTab('overview')}
                  className="relative bg-white/20 hover:bg-white/30 ring-1 ring-white/30 backdrop-blur-sm rounded-xl text-[11px] font-extrabold text-white inline-flex items-center gap-1.5 px-3 py-2 cursor-pointer transition-colors"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" /> Back to Blueprint
                </motion.button>
              )}
            </motion.div>
          )}

          <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
            transition={{ duration: 0.3, ease: CMS_EASE }}
            className="flex-1 flex flex-col gap-4"
          >

          {/* TAB 1: VISUAL BLUEPRINT OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="flex-1 flex flex-col gap-3.5">
              {/* Interactive Live Website Visual Skeleton Map */}
              <div className="flex-1 flex flex-col justify-between bg-white/90 backdrop-blur rounded-[22px] border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] p-4 sm:p-5 gap-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                      <span>Interactive Website Blueprint</span>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black">
                        Click Any Block to Edit
                      </span>
                    </h2>
                    <p className="text-xs font-medium text-slate-500">
                      Preview and customize your live header, hero banner, 6 shortcut dock cards, pages, and footer.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('header')}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#4F46E5] via-[#6D28D9] to-[#7C3AED] text-white text-xs font-black cursor-pointer shadow-sm hover:opacity-95 transition flex items-center gap-1.5"
                  >
                    <span>Customize Header &amp; Menus</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Block 1: Header Blueprint (Realistic Navy School Navbar Preview) */}
                <button
                  type="button"
                  onClick={() => setActiveTab('header')}
                  className="w-full text-left rounded-2xl border-2 border-indigo-200/80 hover:border-indigo-500 bg-gradient-to-r from-[#0E2666] via-[#0B1F54] to-[#081742] p-3.5 transition hover:shadow-lg cursor-pointer group space-y-2.5 text-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-white text-[10px] font-black uppercase">
                        1. Header &amp; Navbar
                      </span>
                      <span className="text-xs font-black text-white truncate max-w-xl">
                        {headerConfig.schoolSuperTitle} {headerConfig.schoolMainTitle} — {headerConfig.schoolSubTitle}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-amber-300 group-hover:underline">
                      <span>Edit Header &amp; Dropdowns</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {headerConfig.navItems
                      .filter((n) => n.visible !== false)
                      .map((n) => (
                        <span
                          key={n.id}
                          className="px-2.5 py-1 rounded-lg bg-white/12 border border-white/15 text-white text-[10.5px] font-bold"
                        >
                          {n.label}
                        </span>
                      ))}
                    {headerConfig.showPayFeesBtn && (
                      <span className="px-3 py-1 rounded-full bg-emerald-500 text-white text-[10.5px] font-black ml-auto shadow-xs">
                        {headerConfig.payFeesLabel}
                      </span>
                    )}
                    {headerConfig.showApplyNowBtn && (
                      <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[10.5px] font-black shadow-xs">
                        {headerConfig.applyNowLabel}
                      </span>
                    )}
                  </div>
                </button>

                {/* Block 2: Home Hero + 6 Cards Blueprint */}
                <button
                  type="button"
                  onClick={() => setActiveTab('home_studio')}
                  className="w-full text-left rounded-2xl border-2 border-amber-200 hover:border-amber-500 bg-gradient-to-br from-[#EEF6FF] via-[#FFFDF7] to-[#FEF3C7]/60 p-3.5 transition hover:shadow-md cursor-pointer group space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-black uppercase shadow-2xs">
                        2. Home Hero Slides &amp; 6 Dock Cards
                      </span>
                      <span className="text-xs font-extrabold text-slate-700">
                        {homeConfig.slides.filter((s) => s.visible !== false).length} Active Hero Slides •{' '}
                        {homeConfig.dockCards.filter((c) => c.visible !== false).length} Shortcut Cards
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-amber-800 group-hover:underline">
                      <span>Edit Slides, Photos &amp; Cards</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {homeConfig.dockCards
                      .filter((c) => c.visible !== false)
                      .slice(0, 6)
                      .map((c, idx) => {
                        const dockColors = [
                          'border-indigo-200 bg-indigo-50/70 text-indigo-800',
                          'border-blue-200 bg-blue-50/70 text-blue-800',
                          'border-emerald-200 bg-emerald-50/70 text-emerald-800',
                          'border-amber-200 bg-amber-50/70 text-amber-800',
                          'border-purple-200 bg-purple-50/70 text-purple-800',
                          'border-rose-200 bg-rose-50/70 text-rose-800',
                        ];
                        return (
                          <div
                            key={c.id}
                            className={`px-2.5 py-2 rounded-xl border text-center text-[11px] font-extrabold truncate shadow-2xs ${dockColors[idx % dockColors.length]}`}
                          >
                            {c.title}
                          </div>
                        );
                      })}
                  </div>
                </button>

                {/* Block 3, 4 & 5: Built-In Pages + Footer + Gallery/Results Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('builtin_pages')}
                    className="text-left rounded-2xl border-2 border-emerald-200 hover:border-emerald-500 bg-gradient-to-br from-white to-[#ECFDF5]/80 p-3.5 transition hover:shadow-md cursor-pointer group space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase">
                        3. Built-In Pages
                      </span>
                      <span className="text-[11px] font-black text-emerald-700 group-hover:underline">
                        Edit Content →
                      </span>
                    </div>
                    <div className="text-xs font-extrabold text-slate-800 pt-0.5 leading-snug">
                      Vision, Mission, History, {pagesConfig.feeCards.length} Fee Wings &amp; {pagesConfig.faqs.length} FAQs
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('footer')}
                    className="text-left rounded-2xl border-2 border-sky-200 hover:border-sky-500 bg-gradient-to-br from-white to-[#EFF6FF]/85 p-3.5 transition hover:shadow-md cursor-pointer group space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-black uppercase">
                        4. Institutional Footer
                      </span>
                      <span className="text-[11px] font-black text-sky-700 group-hover:underline">
                        Customize →
                      </span>
                    </div>
                    <div className="text-xs font-extrabold text-slate-800 pt-0.5 leading-snug truncate">
                      {footerConfig.columns.filter((c) => c.visible !== false).length} Columns • {footerConfig.phoneText} • {footerConfig.locationBadgeText}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('media')}
                    className="text-left rounded-2xl border-2 border-rose-200 hover:border-rose-500 bg-gradient-to-br from-white to-[#FFF1F2]/80 p-3.5 transition hover:shadow-md cursor-pointer group space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase">
                        5. Media &amp; Circulars
                      </span>
                      <span className="text-[11px] font-black text-rose-700 group-hover:underline">
                        Manage →
                      </span>
                    </div>
                    <div className="text-xs font-extrabold text-slate-800 pt-0.5 leading-snug">
                      {media.length} Gallery Items • {downloads.length} Circulars • {customPages.length} Custom Pages
                    </div>
                  </button>
                </div>

                {/* Quick Direct Jump Row: Remaining Content, Toppers & Contact */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('content')}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-teal-200 bg-teal-50/60 hover:bg-teal-100/70 text-teal-900 transition cursor-pointer group"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-extrabold">
                      <Newspaper className="w-3.5 h-3.5 text-teal-600" />
                      <span>6. News, Programs &amp; Reviews</span>
                    </span>
                    <span className="text-[11px] font-black text-teal-700 group-hover:translate-x-0.5 transition-transform">
                      {news.length} Items →
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('results')}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-orange-200 bg-orange-50/60 hover:bg-orange-100/70 text-orange-900 transition cursor-pointer group"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-extrabold">
                      <Award className="w-3.5 h-3.5 text-orange-600" />
                      <span>7. Results &amp; Hall of Fame</span>
                    </span>
                    <span className="text-[11px] font-black text-orange-700 group-hover:translate-x-0.5 transition-transform">
                      {toppers.length} Toppers →
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('contact')}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-green-200 bg-green-50/60 hover:bg-green-100/70 text-green-900 transition cursor-pointer group"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-extrabold">
                      <Phone className="w-3.5 h-3.5 text-green-600" />
                      <span>8. Contact, Map &amp; WhatsApp</span>
                    </span>
                    <span className="text-[11px] font-black text-green-700 group-hover:translate-x-0.5 transition-transform">
                      Edit →
                    </span>
                  </button>
                </div>
              </div>

              {/* Site URL & Floating WhatsApp Config */}
              <div className="shrink-0 bg-white/90 backdrop-blur rounded-[20px] border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs">
                <div className="md:col-span-5">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                    Public Website URL (Live Link)
                  </label>
                  <input
                    type="text"
                    value={themeConfig.publicSiteUrl}
                    onChange={(e) => setThemeConfig({ ...themeConfig, publicSiteUrl: e.target.value })}
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-mono text-[11px] font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
                  />
                </div>
                <div className="md:col-span-5 space-y-1">
                  <label className="inline-flex items-center gap-2 font-black text-emerald-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={themeConfig.showFloatingWhatsApp}
                      onChange={(e) =>
                        setThemeConfig({ ...themeConfig, showFloatingWhatsApp: e.target.checked })
                      }
                      className="w-4 h-4 accent-emerald-600"
                    />
                    <span>Show Floating WhatsApp Helpdesk Button</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Default WhatsApp greeting..."
                    value={themeConfig.whatsAppGreeting}
                    onChange={(e) => setThemeConfig({ ...themeConfig, whatsAppGreeting: e.target.value })}
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
                  />
                </div>
                <div className="md:col-span-2">
                  <button
                    type="button"
                    onClick={() => persistAllSettings({}, 'Website theme settings saved!')}
                    disabled={savingSettings}
                    className="w-full py-2 px-4 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white font-black cursor-pointer shadow-sm hover:opacity-95 transition flex items-center justify-center gap-1.5"
                  >
                    <Save className="w-4 h-4" /> Save
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FULL HEADER & MENUS STUDIO + QUICK LINKS */}
          {activeTab === 'header' && (
            <div className="space-y-5">
              <WebsiteHeaderEditor
                headerConfig={headerConfig}
                setHeaderConfig={setHeaderConfig}
                saving={savingSettings}
                onSave={() =>
                  persistAllSettings({ headerConfig }, 'Header & Menus saved live to Website!')
                }
                onReset={() =>
                  persistAllSettings({ headerConfig: null }, 'Header reset to factory defaults!')
                }
              />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
                <form
                  onSubmit={handleAddNavLink}
                  className="bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden"
                >
                  <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-400 to-indigo-600 text-white shadow-md shadow-indigo-500/30 flex items-center justify-center shrink-0">
                      <Link2 className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                        Quick Extra Published Links
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 space-y-3">
                  <input
                    required
                    type="text"
                    placeholder="Label (e.g. Science Fair 2026)"
                    value={navForm.label}
                    onChange={(e) => setNavForm({ ...navForm, label: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                  <input
                    required
                    type="text"
                    placeholder="URL (e.g. #page/curriculum or #/events/...)"
                    value={navForm.url}
                    onChange={(e) => setNavForm({ ...navForm, url: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                  <select
                    value={navForm.group}
                    onChange={(e) => setNavForm({ ...navForm, group: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  >
                    <option value="HEADER">Student Portal &amp; Navbar</option>
                    <option value="ACADEMICS">Academics Dropdown</option>
                    <option value="FOOTER">Footer Quick Links</option>
                  </select>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white font-black cursor-pointer shadow-md shadow-indigo-500/25 hover:shadow-lg hover:shadow-indigo-500/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
                  >
                    Add Extra Link
                  </button>
                  </div>
                </form>

                <div className="lg:col-span-2 bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden">
                  <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-400 to-indigo-600 text-white shadow-md shadow-indigo-500/30 flex items-center justify-center shrink-0">
                      <Link2 className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                        Published Event / Quick Links ({navLinks.length})
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 space-y-2.5">
                  {navLinks.length === 0 ? (
                    <p className="text-slate-400 italic">No extra quick links added yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {navLinks.map((nl) => (
                        <div
                          key={nl.id}
                          className="p-3 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:bg-white hover:border-indigo-200 hover:shadow-sm transition-all duration-200 flex items-center justify-between"
                        >
                          <div>
                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-black text-[10px] mr-2">
                              {nl.group}
                            </span>
                            <strong className="text-slate-900">{nl.label}</strong>
                            <p className="text-[11px] text-slate-500 mt-0.5">{nl.url}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteNavLink(nl.id)}
                            className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FULL FOOTER STUDIO */}
          {activeTab === 'footer' && (
            <WebsiteFooterEditor
              footerConfig={footerConfig}
              setFooterConfig={setFooterConfig}
              saving={savingSettings}
              onSave={() =>
                persistAllSettings({ footerConfig }, 'Footer layout & links saved live!')
              }
              onReset={() =>
                persistAllSettings({ footerConfig: null }, 'Footer reset to factory defaults!')
              }
            />
          )}

          {/* TAB 4: HOME HERO, CAROUSEL SLIDES, DOCK CARDS & PRINCIPAL */}
          {activeTab === 'home_studio' && (
            <div className="space-y-5">
              <WebsiteHomeEditor
                homeConfig={homeConfig}
                setHomeConfig={setHomeConfig}
                saving={savingSettings}
                onSave={() =>
                  persistAllSettings({ homeConfig }, 'Home Hero Slides & Cards saved live!')
                }
                onReset={() =>
                  persistAllSettings({ homeConfig: null }, 'Home slides & cards reset to default!')
                }
                onUploadFile={uploadFileToServer}
              />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  persistAllSettings({}, 'Hero Banner, Campus Film & Principal settings saved!');
                }}
                className="bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden text-xs"
              >
                <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-md shadow-amber-500/30 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                      Principal Desk, Campus Video &amp; Default Hero Settings
                    </h3>
                  </div>
                </div>
                <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                      Admissions Banner Heading
                    </label>
                    <input
                      type="text"
                      value={settings.admissionsBannerTitle}
                      onChange={(e) =>
                        setSettings({ ...settings, admissionsBannerTitle: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                      Admissions Session Year
                    </label>
                    <input
                      type="text"
                      value={settings.admissionsYear}
                      onChange={(e) => setSettings({ ...settings, admissionsYear: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                      Campus Film YouTube URL (Watch Campus Film button)
                    </label>
                    <input
                      type="text"
                      value={settings.heroVideoUrl}
                      onChange={(e) => setSettings({ ...settings, heroVideoUrl: e.target.value })}
                      placeholder="https://youtube.com/watch?v=..."
                      className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                      Default Hero Campus Image
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={settings.heroImageUrl}
                        onChange={(e) => setSettings({ ...settings, heroImageUrl: e.target.value })}
                        placeholder="Uploaded image path or URL"
                        className="flex-1 px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                      />
                      <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-black cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingKey === 'heroImg' ? '...' : 'Upload'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setUploadingKey('heroImg');
                            const url = await uploadFileToServer(f);
                            if (url) setSettings((prev) => ({ ...prev, heroImageUrl: url }));
                            setUploadingKey(null);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                      Principal Name
                    </label>
                    <input
                      type="text"
                      value={settings.principalName}
                      onChange={(e) => setSettings({ ...settings, principalName: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                      Principal Photo (Upload or URL)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={settings.principalPhotoUrl}
                        onChange={(e) =>
                          setSettings({ ...settings, principalPhotoUrl: e.target.value })
                        }
                        className="flex-1 px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                      />
                      <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-black cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await uploadFileToServer(f);
                            if (url) setSettings((prev) => ({ ...prev, principalPhotoUrl: url }));
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 font-black text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.showFacultySection}
                        onChange={(e) =>
                          setSettings({ ...settings, showFacultySection: e.target.checked })
                        }
                        className="w-4 h-4 accent-indigo-600"
                      />
                      <span>Show ERP Faculty Directory on Website</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                    Principal&apos;s Desk Message
                  </label>
                  <textarea
                    rows={2}
                    value={settings.principalMessage}
                    onChange={(e) => setSettings({ ...settings, principalMessage: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-black cursor-pointer shadow-sm hover:shadow-md hover:shadow-indigo-500/25 transition"
                >
                  <Save className="w-4 h-4" />
                  Save Principal &amp; Banner Settings
                </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 5: BUILT-IN PAGES & FAQS */}
          {activeTab === 'builtin_pages' && (
            <WebsiteBuiltInPagesEditor
              pagesConfig={pagesConfig}
              setPagesConfig={setPagesConfig}
              saving={savingSettings}
              onSave={() =>
                persistAllSettings(
                  {
                    pagesConfig,
                    visionText: pagesConfig.visionText,
                    missionText: pagesConfig.missionText,
                  },
                  'Built-In Website Pages updated live!'
                )
              }
              onReset={() =>
                persistAllSettings({ pagesConfig: null }, 'Built-In Pages reset to defaults!')
              }
            />
          )}

          {/* TAB 6: CUSTOM PAGES BUILDER (+ Direct Menu Linking + PDF Upload) */}
          {activeTab === 'pages' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
              <form
                onSubmit={handleSaveCustomPage}
                className="bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden"
              >
                <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-400 to-violet-600 text-white shadow-md shadow-violet-500/30 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                      {pageForm.id ? 'Edit Custom Page' : 'Create Any Custom Website Page'}
                    </h3>
                  </div>
                </div>
                <div className="p-5 space-y-3">
                <input
                  required
                  type="text"
                  placeholder="Page Title (e.g. Scholarship Policy 2027)"
                  value={pageForm.title}
                  onChange={(e) => setPageForm({ ...pageForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                />
                <input
                  type="text"
                  placeholder="URL Slug (auto-generated if empty)"
                  value={pageForm.slug}
                  onChange={(e) => setPageForm({ ...pageForm, slug: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-mono font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
                />
                <input
                  type="text"
                  placeholder="Subtitle"
                  value={pageForm.subtitle}
                  onChange={(e) => setPageForm({ ...pageForm, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                />
                <input
                  type="text"
                  placeholder="Category (Academics / Policies / Facilities)"
                  value={pageForm.category}
                  onChange={(e) => setPageForm({ ...pageForm, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                />
                <textarea
                  required
                  rows={5}
                  placeholder="Full page content..."
                  value={pageForm.content}
                  onChange={(e) => setPageForm({ ...pageForm, content: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Optional PDF Brochure URL"
                    value={pageForm.pdfUrl}
                    onChange={(e) => setPageForm({ ...pageForm, pdfUrl: e.target.value })}
                    className="flex-1 px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                  <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 font-black cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> PDF
                    <input
                      type="file"
                      accept="application/pdf,image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadFileToServer(f);
                        if (url) setPageForm((p) => ({ ...p, pdfUrl: url }));
                      }}
                    />
                  </label>
                </div>
                <div>
                  <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                    Auto-Add Link to Website Menu?
                  </label>
                  <select
                    value={pageForm.addToMenuGroup}
                    onChange={(e) =>
                      setPageForm({ ...pageForm, addToMenuGroup: e.target.value as any })
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  >
                    <option value="NONE">Do Not Auto-Link (Publish to Policies Grid)</option>
                    <option value="HEADER">Publish + Add to Header / Student Portal Menu</option>
                    <option value="FOOTER">Publish + Add to Footer Quick Links</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  {pageForm.id && (
                    <button
                      type="button"
                      onClick={() =>
                        setPageForm({
                          id: '',
                          slug: '',
                          title: '',
                          subtitle: '',
                          category: 'Academics',
                          content: '',
                          bannerUrl: '',
                          pdfUrl: '',
                          addToMenuGroup: 'NONE',
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-black cursor-pointer shadow-sm hover:shadow-md transition"
                  >
                    Save &amp; Publish Page
                  </button>
                </div>
                </div>
              </form>

              <div className="lg:col-span-2 bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden">
                <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-400 to-violet-600 text-white shadow-md shadow-violet-500/30 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                      Published Custom Pages ({customPages.length})
                    </h3>
                  </div>
                </div>
                <div className="p-5 space-y-3">
                <div className="space-y-2.5">
                  {customPages.map((pg) => (
                    <div
                      key={pg.id}
                      className="p-4 rounded-2xl bg-[#FAFBFD] border border-slate-200 flex items-start justify-between gap-3"
                    >
                      <div>
                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-black text-[10px] mr-2">
                          {pg.category}
                        </span>
                        <strong className="text-sm text-slate-900">{pg.title}</strong>
                        <p className="text-[11px] font-mono font-bold text-indigo-700 mt-0.5">
                          Route: #page/{pg.slug}
                        </p>
                        <p className="text-slate-600 mt-1 line-clamp-2">{pg.content}</p>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setPageForm({
                              id: pg.id,
                              slug: pg.slug,
                              title: pg.title,
                              subtitle: pg.subtitle || '',
                              category: pg.category,
                              content: pg.content,
                              bannerUrl: pg.bannerUrl || '',
                              pdfUrl: pg.pdfUrl || '',
                              addToMenuGroup: 'NONE',
                            })
                          }
                          className="p-2 rounded-xl bg-indigo-50 text-indigo-700 cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomPage(pg.id)}
                          className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 hover:scale-110 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: RESULTS, HALL TICKETS & TOPPERS */}
          {activeTab === 'results' && (
            <div className="space-y-6">
              <div className="bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden">
                <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-md shadow-amber-500/30 flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                      Public Exam Results &amp; Hall Ticket Controls
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-500 truncate">
                      Toggle which ERP examinations students/parents can verify via Roll No + DOB on the public school website.
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="custom-report-table w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white font-black uppercase text-[10.5px]">
                        <th className="!text-white py-3.5 px-5">Examination</th>
                        <th className="!text-white py-3.5 px-4">Term</th>
                        <th className="!text-white py-3.5 px-4 text-center">Entered Marks</th>
                        <th className="!text-white py-3.5 px-4 text-center">Public Results Portal</th>
                        <th className="!text-white py-3.5 px-5 text-center">Hall Ticket Download</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {adminExams.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-slate-400 font-bold">
                            No exams found in ERP.
                          </td>
                        </tr>
                      ) : (
                        adminExams.map((ex) => (
                          <tr key={ex.id} className="hover:bg-[#FAFBFD]">
                            <td className="py-3.5 px-5 font-black text-slate-900">{ex.name}</td>
                            <td className="py-3.5 px-4 font-bold text-slate-600">{ex.term}</td>
                            <td className="py-3.5 px-4 text-center font-extrabold text-indigo-700">
                              {ex.marksCount} entries
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleExamPublish(
                                    ex.id,
                                    'publicResultPublished',
                                    !ex.publicResultPublished
                                  )
                                }
                                className={`px-3.5 py-1.5 rounded-full text-[11px] font-black border cursor-pointer transition ${
                                  ex.publicResultPublished
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                                }`}
                              >
                                {ex.publicResultPublished ? 'Published Live ✓' : 'Hidden'}
                              </button>
                            </td>
                            <td className="py-3.5 px-5 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleExamPublish(
                                    ex.id,
                                    'admitCardPublished',
                                    !ex.admitCardPublished
                                  )
                                }
                                className={`px-3.5 py-1.5 rounded-full text-[11px] font-black border cursor-pointer transition ${
                                  ex.admitCardPublished
                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                    : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                                }`}
                              >
                                {ex.admitCardPublished ? 'Admit Card Open ✓' : 'Closed'}
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
                <form
                  onSubmit={handleAddTopper}
                  className="bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden"
                >
                  <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-md shadow-amber-500/30 flex items-center justify-center shrink-0">
                      <Trophy className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                        Add School Topper
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 space-y-3">
                  <input
                    required
                    type="text"
                    placeholder="Student Name"
                    value={topperForm.studentName}
                    onChange={(e) => setTopperForm({ ...topperForm, studentName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                  <input
                    required
                    type="text"
                    placeholder="Class (e.g. Class 10)"
                    value={topperForm.className}
                    onChange={(e) => setTopperForm({ ...topperForm, className: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                  <input
                    required
                    type="text"
                    placeholder="Score / Rank (e.g. 592/600 • Rank #1)"
                    value={topperForm.scoreOrRank}
                    onChange={(e) => setTopperForm({ ...topperForm, scoreOrRank: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                  <input
                    type="text"
                    placeholder="Exam Title"
                    value={topperForm.examTitle}
                    onChange={(e) => setTopperForm({ ...topperForm, examTitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Photo URL or Upload"
                      value={topperForm.photoUrl}
                      onChange={(e) => setTopperForm({ ...topperForm, photoUrl: e.target.value })}
                      className="flex-1 px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                    />
                    <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-100 text-amber-900 font-black cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadFileToServer(f);
                          if (url) setTopperForm((p) => ({ ...p, photoUrl: url }));
                        }}
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-amber-500 text-white font-black cursor-pointer shadow-sm hover:shadow-md transition"
                  >
                    Add Topper
                  </button>
                  </div>
                </form>

                <div className="lg:col-span-2 bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden">
                  <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-md shadow-amber-500/30 flex items-center justify-center shrink-0">
                      <Trophy className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                        Published Toppers &amp; Rank Holders ({toppers.length})
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {toppers.map((tp) => (
                      <div
                        key={tp.id}
                        className="p-3.5 rounded-2xl bg-[#FFFBEB] border border-amber-200 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-black text-slate-900 text-sm">{tp.studentName}</p>
                          <p className="text-[11px] font-bold text-amber-800">{tp.scoreOrRank}</p>
                          <p className="text-[10px] font-semibold text-slate-500">
                            {tp.className} • {tp.examTitle}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteTopper(tp.id)}
                          className="p-2 rounded-xl bg-white text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: GALLERY (PHOTOS/VIDEOS) & CIRCULARS / TICKER */}
          {activeTab === 'media' && (
            <div className="space-y-6 text-xs">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form
                  onSubmit={handleAddMedia}
                  className="bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden"
                >
                  <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-400 to-rose-600 text-white shadow-md shadow-rose-500/30 flex items-center justify-center shrink-0">
                      <Video className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                        Add Campus Photo or Video
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 space-y-3">
                  <select
                    value={mediaForm.mediaType}
                    onChange={(e) => setMediaForm({ ...mediaForm, mediaType: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  >
                    <option value="PHOTO">Photo (Upload Image or URL)</option>
                    <option value="VIDEO">Video (YouTube / MP4 Link)</option>
                  </select>
                  <input
                    required
                    type="text"
                    placeholder="Title (e.g. Science Fair / Annual Day)"
                    value={mediaForm.title}
                    onChange={(e) => setMediaForm({ ...mediaForm, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                  <input
                    type="text"
                    placeholder="Category (Campus Tour / Annual Day / Sports)"
                    value={mediaForm.category}
                    onChange={(e) => setMediaForm({ ...mediaForm, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                  <div className="flex gap-2">
                    <input
                      required
                      type="text"
                      placeholder="Image/Video URL or Upload"
                      value={mediaForm.url}
                      onChange={(e) => setMediaForm({ ...mediaForm, url: e.target.value })}
                      className="flex-1 px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                    />
                    {mediaForm.mediaType === 'PHOTO' && (
                      <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-violet-600 text-white font-black cursor-pointer">
                        <Upload className="w-3.5 h-3.5" /> Photo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await uploadFileToServer(f);
                            if (url) setMediaForm((p) => ({ ...p, url }));
                          }}
                        />
                      </label>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-violet-600 text-white font-black cursor-pointer shadow-sm hover:shadow-md transition"
                  >
                    Publish to Gallery
                  </button>
                  </div>
                </form>

                <div className="lg:col-span-2 bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden">
                  <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-400 to-rose-600 text-white shadow-md shadow-rose-500/30 flex items-center justify-center shrink-0">
                      <Video className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                        Campus Photos &amp; Videos ({media.length})
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {media.map((m) => (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-2xl bg-[#FAFBFD] border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black mr-2 ${
                              m.mediaType === 'VIDEO'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-sky-50 text-sky-700'
                            }`}
                          >
                            {m.mediaType}
                          </span>
                          <span className="font-black text-slate-900">{m.title}</span>
                          <p className="text-[11px] text-slate-500 truncate mt-1">
                            {m.category} • {m.url}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteMedia(m.id)}
                          className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 hover:scale-110 transition-all cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form
                  onSubmit={handleAddDownload}
                  className="bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden"
                >
                  <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-md shadow-emerald-500/30 flex items-center justify-center shrink-0">
                      <Download className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                        Add Circular PDF / Ticker
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 space-y-3">
                  <input
                    required
                    type="text"
                    placeholder="Title (e.g. SA-2 Exam Time Table)"
                    value={downloadForm.title}
                    onChange={(e) => setDownloadForm({ ...downloadForm, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                  <select
                    value={downloadForm.category}
                    onChange={(e) => setDownloadForm({ ...downloadForm, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  >
                    <option value="CIRCULAR">Official Circular</option>
                    <option value="SYLLABUS">Academic Syllabus</option>
                    <option value="TIMETABLE">Exam Timetable</option>
                    <option value="BROCHURE">Admissions Brochure</option>
                    <option value="RESULTS_NOTICE">Results Notification</option>
                  </select>
                  <div className="flex gap-2">
                    <input
                      required
                      type="text"
                      placeholder="PDF / Link URL or Upload"
                      value={downloadForm.fileUrl}
                      onChange={(e) => setDownloadForm({ ...downloadForm, fileUrl: e.target.value })}
                      className="flex-1 px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                    />
                    <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white font-black cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> PDF
                      <input
                        type="file"
                        accept="application/pdf,image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadFileToServer(f);
                          if (url) setDownloadForm((p) => ({ ...p, fileUrl: url }));
                        }}
                      />
                    </label>
                  </div>
                  <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={downloadForm.isTicker}
                      onChange={(e) => setDownloadForm({ ...downloadForm, isTicker: e.target.checked })}
                    />
                    <span>Show in Notice Ticker</span>
                  </label>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-black cursor-pointer shadow-sm hover:shadow-md transition"
                  >
                    Publish Circular
                  </button>
                  </div>
                </form>

                <div className="lg:col-span-2 bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden">
                  <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-md shadow-emerald-500/30 flex items-center justify-center shrink-0">
                      <Download className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                        Published Circulars &amp; Downloads ({downloads.length})
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 space-y-2.5">
                  {downloads.map((d) => (
                    <div
                      key={d.id}
                      className="p-3 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:bg-white hover:border-indigo-200 hover:shadow-sm transition-all duration-200 flex items-center justify-between"
                    >
                      <div>
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-black text-[10px] mr-2">
                          {d.category}
                        </span>
                        <strong className="text-slate-900">{d.title}</strong>
                        <p className="text-[11px] text-indigo-600 mt-0.5 truncate max-w-md">{d.fileUrl}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteDownload(d.id)}
                        className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 hover:scale-110 transition-all cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: NEWS, PROGRAMS & REVIEWS */}
          {activeTab === 'content' && (
            <div className="space-y-6 text-xs">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form
                  onSubmit={handleSaveProgram}
                  className="bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden"
                >
                  <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-400 to-indigo-600 text-white shadow-md shadow-indigo-500/30 flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                        {editingProgramId ? 'Edit Academic Program' : 'Add Academic Program'}
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 space-y-3">
                  <input
                    required
                    type="text"
                    placeholder="Title (e.g. IIT-JEE / NEET Wing)"
                    value={programForm.title}
                    onChange={(e) => setProgramForm({ ...programForm, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                  <textarea
                    required
                    rows={2}
                    placeholder="Description"
                    value={programForm.description}
                    onChange={(e) => setProgramForm({ ...programForm, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                  <select
                    value={programForm.icon}
                    onChange={(e) => setProgramForm({ ...programForm, icon: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  >
                    {PROGRAM_ICON_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white font-black cursor-pointer shadow-md shadow-indigo-500/25 hover:shadow-lg hover:shadow-indigo-500/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
                  >
                    {editingProgramId ? 'Update Program' : 'Add Program'}
                  </button>
                  </div>
                </form>
                <div className="lg:col-span-2 bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden">
                  <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-400 to-indigo-600 text-white shadow-md shadow-indigo-500/30 flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                        Academic Programs ({programs.length})
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {programs.map((p) => (
                      <div
                        key={p.id}
                        className="p-3.5 rounded-2xl bg-[#FAFBFD] border border-slate-200 flex items-start justify-between gap-2"
                      >
                        <div>
                          <h4 className="font-black text-slate-900">{p.title}</h4>
                          <p className="text-slate-600 mt-1">{p.description}</p>
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProgramId(p.id);
                              setProgramForm(p);
                            }}
                            className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProgram(p.id)}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 hover:scale-110 transition-all cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden">
                  <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-md shadow-emerald-500/30 flex items-center justify-center shrink-0">
                      <Newspaper className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                        Announcements &amp; News ({news.length})
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 space-y-3">
                  <form onSubmit={handleSaveNews} className="space-y-2.5 border-b border-slate-100 pb-3">
                    <input
                      required
                      type="text"
                      placeholder="News Headline"
                      value={newsForm.title}
                      onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                    />
                    <textarea
                      required
                      rows={2}
                      placeholder="Details"
                      value={newsForm.description}
                      onChange={(e) => setNewsForm({ ...newsForm, description: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newsForm.tag}
                        onChange={(e) => setNewsForm({ ...newsForm, tag: e.target.value })}
                        className="px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                      />
                      <button
                        type="submit"
                        className="py-2 rounded-xl bg-emerald-600 text-white font-black cursor-pointer"
                      >
                        {editingNewsId ? 'Update News' : 'Publish News'}
                      </button>
                    </div>
                  </form>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {news.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:bg-white hover:border-indigo-200 hover:shadow-sm transition-all duration-200 flex items-start justify-between"
                      >
                        <div>
                          <strong className="text-slate-900">{n.title}</strong>
                          <p className="text-slate-600 mt-0.5">{n.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteNews(n.id)}
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 hover:scale-110 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  </div>
                </div>

                <div className="bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden">
                  <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-md shadow-amber-500/30 flex items-center justify-center shrink-0">
                      <MessageSquareQuote className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                        Parent Reviews ({testimonials.length})
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 space-y-3">
                  <form
                    onSubmit={handleSaveTestimonial}
                    className="space-y-2.5 border-b border-slate-100 pb-3"
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        type="text"
                        placeholder="Parent Name"
                        value={testimonialForm.name}
                        onChange={(e) =>
                          setTestimonialForm({ ...testimonialForm, name: e.target.value })
                        }
                        className="px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                      />
                      <input
                        required
                        type="text"
                        placeholder="Role (Class 9 Parent)"
                        value={testimonialForm.role}
                        onChange={(e) =>
                          setTestimonialForm({ ...testimonialForm, role: e.target.value })
                        }
                        className="px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                      />
                    </div>
                    <textarea
                      required
                      rows={2}
                      placeholder="Review quote..."
                      value={testimonialForm.text}
                      onChange={(e) =>
                        setTestimonialForm({ ...testimonialForm, text: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                    />
                    <button
                      type="submit"
                      className="w-full py-2 rounded-xl bg-amber-500 text-white font-black cursor-pointer shadow-sm hover:shadow-md transition"
                    >
                      {editingTestimonialId ? 'Update Review' : 'Save Review'}
                    </button>
                  </form>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {testimonials.map((t) => (
                      <div
                        key={t.id}
                        className="p-3 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:bg-white hover:border-indigo-200 hover:shadow-sm transition-all duration-200 flex items-start justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-1 text-amber-500">
                            {Array.from({ length: t.rating || 5 }).map((_, i) => (
                              <Star key={i} className="w-3 h-3 fill-amber-400" />
                            ))}
                          </div>
                          <strong className="text-slate-900">{t.name}</strong> ({t.role})
                          <p className="text-slate-600 italic mt-0.5">&ldquo;{t.text}&rdquo;</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteTestimonial(t.id)}
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 hover:scale-110 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 10: CONTACT, WHATSAPP, MAP & SOCIALS */}
          {activeTab === 'contact' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistAllSettings({}, 'Contact, Google Map & Social links saved live!');
              }}
              className="bg-white/90 backdrop-blur rounded-2xl border border-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/70 transition-all duration-300 overflow-hidden text-xs"
            >
              <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-white">
                <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-md shadow-emerald-500/30 flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                    Contact Info, WhatsApp, Google Maps &amp; Social Links
                  </h3>
                </div>
              </div>
              <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Public Phone</label>
                  <input
                    type="text"
                    value={settings.contactPhone}
                    onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Public Email</label>
                  <input
                    type="email"
                    value={settings.contactEmail}
                    onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                    WhatsApp Helpline (e.g. 919502924437)
                  </label>
                  <input
                    type="text"
                    value={settings.whatsappNumber}
                    onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Campus Address</label>
                <textarea
                  rows={2}
                  value={settings.contactAddress}
                  onChange={(e) => setSettings({ ...settings, contactAddress: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                  Google Maps Embed URL
                </label>
                <input
                  type="url"
                  value={settings.googleMapEmbedUrl}
                  onChange={(e) => setSettings({ ...settings, googleMapEmbedUrl: e.target.value })}
                  placeholder="https://www.google.com/maps/embed?..."
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Facebook URL</label>
                  <input
                    type="url"
                    value={settings.facebookUrl}
                    onChange={(e) => setSettings({ ...settings, facebookUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Instagram URL</label>
                  <input
                    type="url"
                    value={settings.instagramUrl}
                    onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                    YouTube Channel URL
                  </label>
                  <input
                    type="url"
                    value={settings.youtubeUrl}
                    onChange={(e) => setSettings({ ...settings, youtubeUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none hover:border-indigo-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-black flex items-center gap-2 cursor-pointer shadow-sm hover:shadow-md hover:shadow-indigo-500/25 transition"
              >
                <Save className="w-4 h-4" />
                <span>{savingSettings ? 'Saving...' : 'Save Contact, Map & Socials'}</span>
              </button>
              </div>
            </form>
          )}
          </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

export default WebsiteManagerPage;
