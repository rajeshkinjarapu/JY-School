import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  Edit2,
  ExternalLink,
  FileText,
  Globe,
  Layout,
  LayoutDashboard,
  Link2,
  Megaphone,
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
  Users,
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
import { WebsiteFooterEditor, WebsiteHeaderEditor } from './WebsiteHeaderFooterEditor';
import { WebsiteBuiltInPagesEditor, WebsiteHomeEditor } from './WebsiteHomeAndPagesEditor';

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
    'At Sri Venkateswara JY School, we empower students with knowledge, values, and skills — nurturing every child to become a confident global citizen.',
  heroImageUrl: '',
  heroVideoUrl: '',
  admissionsBannerTitle: 'ADMISSIONS OPEN FOR',
  admissionsYear: '2026 - 2027',
  missionText: DEFAULT_PAGES_CONFIG.missionText,
  visionText: DEFAULT_PAGES_CONFIG.visionText,
  principalName: 'Principal',
  principalMessage: '',
  principalPhotoUrl: '',
  contactPhone: '+91 95029 24437',
  contactEmail: 'info@svjyschool.edu.in',
  contactAddress: 'Opposite Hero Showroom, SVL Paradise Campus, Narasannapeta, AP',
  whatsappNumber: '919502924437',
  googleMapEmbedUrl: '',
  facebookUrl: '',
  instagramUrl: '',
  youtubeUrl: '',
  showFacultySection: true,
};

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

export const WebsiteManagerPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<WebsiteTab>('overview');
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [headerConfig, setHeaderConfig] = useState<WebsiteHeaderConfig>(DEFAULT_HEADER_CONFIG);
  const [footerConfig, setFooterConfig] = useState<WebsiteFooterConfig>(DEFAULT_FOOTER_CONFIG);
  const [homeConfig, setHomeConfig] = useState<WebsiteHomeConfig>(DEFAULT_HOME_CONFIG);
  const [pagesConfig, setPagesConfig] = useState<WebsitePagesConfig>(DEFAULT_PAGES_CONFIG);
  const [themeConfig, setThemeConfig] = useState<WebsiteThemeConfig>(DEFAULT_THEME_CONFIG);

  const [programs, setPrograms] = useState<any[]>([]);
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const [navLinks, setNavLinks] = useState<any[]>([]);
  const [customPages, setCustomPages] = useState<any[]>([]);
  const [media, setMedia] = useState<any[]>([]);
  const [downloads, setDownloads] = useState<any[]>([]);
  const [toppers, setToppers] = useState<any[]>([]);
  const [adminExams, setAdminExams] = useState<any[]>([]);
  const [erpCounts, setErpCounts] = useState({ studentsCount: 0, teachersCount: 0, classesCount: 0 });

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
        api.get('/api/website/data'),
        api.get('/api/website/admin/exams').catch(() => null),
      ]);
      const payload = unwrap(dataRes);
      if (payload) {
        if (payload.settings) {
          const s = payload.settings;
          const cleanAddr =
            s.contactAddress && !/123\s+education\s+street/i.test(s.contactAddress)
              ? s.contactAddress
              : DEFAULT_SETTINGS.contactAddress;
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
          if (s.headerConfig) {
            setHeaderConfig({ ...DEFAULT_HEADER_CONFIG, ...s.headerConfig });
          }
          if (s.footerConfig) {
            setFooterConfig({ ...DEFAULT_FOOTER_CONFIG, ...s.footerConfig });
          }
          if (s.homeConfig) {
            setHomeConfig({ ...DEFAULT_HOME_CONFIG, ...s.homeConfig });
          }
          if (s.pagesConfig) {
            setPagesConfig({ ...DEFAULT_PAGES_CONFIG, ...s.pagesConfig });
          }
          if (s.themeConfig) {
            setThemeConfig({ ...DEFAULT_THEME_CONFIG, ...s.themeConfig });
          }
        }
        setPrograms(payload.programs || []);
        setTestimonials(payload.testimonials || []);
        setNews(payload.news || []);
        setNavLinks(payload.navLinks || []);
        setCustomPages(payload.customPages || []);
        setMedia(payload.media || []);
        setDownloads(payload.downloads || []);
        setToppers(payload.toppers || []);
        if (payload.erpCounts) setErpCounts(payload.erpCounts);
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

  // LEGACY QUICK LINKS CRUD (Also used by Events Studio)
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
      const targetSlug = savedPage?.slug || pageForm.slug || pageForm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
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

  const publicResultCount = adminExams.filter((e) => e.publicResultPublished).length;
  const admitCardCount = adminExams.filter((e) => e.admitCardPublished).length;
  const videoCount = media.filter((m) => m.mediaType === 'VIDEO').length;

  const tabs: { id: WebsiteTab; label: string; icon: any }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'header', label: 'Header & Menus', icon: Layout },
    { id: 'footer', label: 'Footer Studio', icon: PanelBottom },
    { id: 'home_studio', label: 'Hero, Principal & Cards', icon: Sparkles },
    { id: 'builtin_pages', label: 'Built-In Pages & FAQs', icon: BookOpen },
    { id: 'pages', label: `Custom Pages (${customPages.length})`, icon: FileText },
    { id: 'results', label: `Results & Toppers (${publicResultCount + toppers.length})`, icon: Award },
    { id: 'media', label: `Gallery & Circulars (${media.length + downloads.length})`, icon: Video },
    { id: 'content', label: `News, Programs & Reviews`, icon: Newspaper },
    { id: 'contact', label: 'Contact, Map & WhatsApp', icon: Phone },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-800 pb-14">
      <PageHeader
        title="School Website Master Control Studio"
        icon={<Globe className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={themeConfig.publicSiteUrl || 'https://jyschool.vercel.app'}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-black flex items-center gap-1.5 shadow-sm transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Live Website</span>
            </a>
            <button
              type="button"
              onClick={fetchData}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-5">
        {/* Top 5 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="bg-gradient-to-br from-white via-[#F5F7FF] to-[#E0E7FF]/75 border border-indigo-200 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase text-indigo-700/80">Header Menus</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">
                {headerConfig.navItems.filter((n) => n.visible !== false).length}
              </h3>
              <p className="text-[11px] font-bold text-indigo-700">Active Top Menus</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Layout className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-white via-[#ECFDF5] to-[#D1FAE5]/75 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase text-emerald-700/80">Footer &amp; Pages</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">
                {footerConfig.columns.filter((c) => c.visible !== false).length} / {customPages.length}
              </h3>
              <p className="text-[11px] font-bold text-emerald-800">Cols &amp; Custom Pages</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <PanelBottom className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-white via-[#F5F3FF] to-[#EDE9FE]/75 border border-violet-200 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase text-violet-700/80">Gallery &amp; Videos</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">
                {videoCount} / {media.length - videoCount}
              </h3>
              <p className="text-[11px] font-bold text-violet-800">Campus Media</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center">
              <Video className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-white via-[#FFFBEB] to-[#FEF3C7]/75 border border-amber-200 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase text-amber-800/80">Exams &amp; Circulars</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">
                {publicResultCount + admitCardCount} / {downloads.length}
              </h3>
              <p className="text-[11px] font-bold text-amber-800">Published Live</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-white via-[#F0F9FF] to-[#E0F2FE]/80 border border-sky-200 rounded-2xl p-4 flex items-center justify-between col-span-2 lg:col-span-1">
            <div>
              <p className="text-[10px] font-black uppercase text-sky-800/80">ERP Live Sync</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">{erpCounts.studentsCount}</h3>
              <p className="text-[11px] font-bold text-sky-800">{erpCounts.teachersCount} Faculty Synced</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Scrollable Tabs Bar */}
        <div className="bg-white rounded-2xl border border-indigo-100 p-2 shadow-xs overflow-x-auto">
          <div className="flex items-center gap-1.5 min-w-max">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: OVERVIEW & MASTER CONTROL MAP */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white rounded-3xl border border-indigo-100 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <span>Website Brand Identity &amp; Floating Tools</span>
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10.5px] font-black border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3" /> Live Sync Active
                </span>
              </div>

              <div className="p-5 rounded-2xl bg-gradient-to-br from-[#F0F7FF] via-[#FFFBEB] to-[#F0FDF4] border border-indigo-100 space-y-2.5">
                <span className="inline-block px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-black uppercase">
                  {headerConfig.taglineTitle}
                </span>
                <h2 className="text-xl font-black text-slate-900">{settings.heroTitle}</h2>
                <p className="text-xs text-slate-600 leading-relaxed">{settings.heroDescription}</p>
                <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white flex items-center justify-between">
                  <span className="text-xs font-black uppercase">
                    <Megaphone className="w-4 h-4 inline mr-1.5" />
                    {settings.admissionsBannerTitle} {settings.admissionsYear}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-white text-orange-600 text-[11px] font-black">
                    {headerConfig.applyNowLabel} →
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#F8FAFF] border border-indigo-100 space-y-2">
                  <label className="block font-black text-slate-600 uppercase text-[10px]">
                    Public Website URL (Open Preview)
                  </label>
                  <input
                    type="text"
                    value={themeConfig.publicSiteUrl}
                    onChange={(e) => setThemeConfig({ ...themeConfig, publicSiteUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono text-[11px] outline-none"
                  />
                </div>
                <div className="p-3.5 rounded-2xl bg-[#ECFDF5]/60 border border-emerald-200 space-y-2">
                  <label className="inline-flex items-center gap-2 font-black text-emerald-900 cursor-pointer">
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
                    className="w-full px-3 py-1.5 bg-white border border-emerald-200 rounded-xl font-semibold outline-none"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => persistAllSettings({}, 'Website theme settings saved!')}
                disabled={savingSettings}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-black cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Save Theme &amp; Site URL
              </button>
            </div>

            <div className="lg:col-span-5 bg-white rounded-3xl border border-indigo-100 p-6 shadow-xs space-y-2.5">
              <h3 className="text-sm font-black text-slate-900 mb-2">
                Full Website Master Controls
              </h3>
              {[
                {
                  tab: 'header' as WebsiteTab,
                  title: '1. Header, Brand, Buttons & Dropdown Menus',
                  desc: 'Show/hide/add/edit any menu or top button',
                  cls: 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100',
                  icon: Layout,
                },
                {
                  tab: 'footer' as WebsiteTab,
                  title: '2. Professional Footer Columns & Links',
                  desc: 'Edit address, timings, columns & links',
                  cls: 'bg-sky-50 text-sky-800 hover:bg-sky-100',
                  icon: PanelBottom,
                },
                {
                  tab: 'home_studio' as WebsiteTab,
                  title: '3. Home 3 Hero Slides, Principal & 6 Cards',
                  desc: 'Upload photos & edit carousel slides + shortcuts',
                  cls: 'bg-amber-50 text-amber-800 hover:bg-amber-100',
                  icon: Sparkles,
                },
                {
                  tab: 'builtin_pages' as WebsiteTab,
                  title: '4. Built-In Pages (Vision, Fees, FAQs, Privacy)',
                  desc: 'Edit built-in page cards, fee wings & FAQs',
                  cls: 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
                  icon: BookOpen,
                },
                {
                  tab: 'pages' as WebsiteTab,
                  title: '5. Create Custom Pages + 1-Click Menu Link',
                  desc: 'Publish new pages straight to Navbar or Footer',
                  cls: 'bg-violet-50 text-violet-800 hover:bg-violet-100',
                  icon: FileText,
                },
                {
                  tab: 'results' as WebsiteTab,
                  title: '6. Results, Hall Tickets & School Toppers',
                  desc: 'Toggle public exams & upload topper photos',
                  cls: 'bg-rose-50 text-rose-800 hover:bg-rose-100',
                  icon: Award,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.tab}
                    type="button"
                    onClick={() => setActiveTab(item.tab)}
                    className={`w-full p-3 rounded-2xl text-left flex items-center justify-between gap-3 cursor-pointer transition ${item.cls}`}
                  >
                    <div>
                      <div className="text-xs font-black">{item.title}</div>
                      <div className="text-[10.5px] opacity-80 font-medium">{item.desc}</div>
                    </div>
                    <Icon className="w-4 h-4 shrink-0" />
                  </button>
                );
              })}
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

            {/* Quick Extra Links (Shared with Events Studio Publish) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
              <form
                onSubmit={handleAddNavLink}
                className="bg-white rounded-3xl border border-indigo-100 p-5 shadow-xs space-y-3"
              >
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-indigo-600" />
                  Quick Extra Published Links
                </h3>
                <input
                  required
                  type="text"
                  placeholder="Label (e.g. Science Fair 2026)"
                  value={navForm.label}
                  onChange={(e) => setNavForm({ ...navForm, label: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                />
                <input
                  required
                  type="text"
                  placeholder="URL (e.g. #page/curriculum or #/events/...)"
                  value={navForm.url}
                  onChange={(e) => setNavForm({ ...navForm, url: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                />
                <select
                  value={navForm.group}
                  onChange={(e) => setNavForm({ ...navForm, group: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                >
                  <option value="HEADER">Student Portal &amp; Navbar</option>
                  <option value="ACADEMICS">Academics Dropdown</option>
                  <option value="FOOTER">Footer Quick Links</option>
                </select>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-black cursor-pointer"
                >
                  Add Extra Link
                </button>
              </form>

              <div className="lg:col-span-2 bg-white rounded-3xl border border-indigo-100 p-5 shadow-xs space-y-2.5">
                <h3 className="text-sm font-black text-slate-900">
                  Published Event / Quick Links ({navLinks.length})
                </h3>
                {navLinks.length === 0 ? (
                  <p className="text-slate-400 italic">No extra quick links added yet.</p>
                ) : (
                  <div className="space-y-2">
                    {navLinks.map((nl) => (
                      <div
                        key={nl.id}
                        className="p-3 rounded-2xl bg-[#FAFBFD] border border-slate-200 flex items-center justify-between"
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

            {/* Principal, Campus Film & Admissions Session Controls */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistAllSettings({}, 'Hero Banner, Campus Film & Principal settings saved!');
              }}
              className="bg-white rounded-3xl border border-indigo-100 p-6 shadow-xs space-y-4 text-xs"
            >
              <h3 className="text-base font-black text-slate-900 border-b border-slate-100 pb-3">
                Principal Desk, Campus Video &amp; Legacy Hero Settings
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-black text-slate-500 uppercase text-[10px] mb-1">
                    Admissions Banner Heading
                  </label>
                  <input
                    type="text"
                    value={settings.admissionsBannerTitle}
                    onChange={(e) =>
                      setSettings({ ...settings, admissionsBannerTitle: e.target.value })
                    }
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block font-black text-slate-500 uppercase text-[10px] mb-1">
                    Admissions Session Year
                  </label>
                  <input
                    type="text"
                    value={settings.admissionsYear}
                    onChange={(e) => setSettings({ ...settings, admissionsYear: e.target.value })}
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-black text-slate-500 uppercase text-[10px] mb-1">
                    Campus Film YouTube URL (Watch Campus Film button)
                  </label>
                  <input
                    type="text"
                    value={settings.heroVideoUrl}
                    onChange={(e) => setSettings({ ...settings, heroVideoUrl: e.target.value })}
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block font-black text-slate-500 uppercase text-[10px] mb-1">
                    Default Hero Campus Image
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={settings.heroImageUrl}
                      onChange={(e) => setSettings({ ...settings, heroImageUrl: e.target.value })}
                      placeholder="Uploaded image path or URL"
                      className="flex-1 px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                    />
                    <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 text-white font-black cursor-pointer">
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
                  <label className="block font-black text-slate-500 uppercase text-[10px] mb-1">
                    Principal Name
                  </label>
                  <input
                    type="text"
                    value={settings.principalName}
                    onChange={(e) => setSettings({ ...settings, principalName: e.target.value })}
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block font-black text-slate-500 uppercase text-[10px] mb-1">
                    Principal Photo (Upload or URL)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={settings.principalPhotoUrl}
                      onChange={(e) =>
                        setSettings({ ...settings, principalPhotoUrl: e.target.value })
                      }
                      className="flex-1 px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                    />
                    <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 text-white font-black cursor-pointer">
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
                <label className="block font-black text-slate-500 uppercase text-[10px] mb-1">
                  Principal&apos;s Desk Message
                </label>
                <textarea
                  rows={2}
                  value={settings.principalMessage}
                  onChange={(e) => setSettings({ ...settings, principalMessage: e.target.value })}
                  className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-medium outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-black cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Save Principal &amp; Banner Settings
              </button>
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
              className="bg-white rounded-3xl border border-indigo-100 p-5 shadow-xs space-y-3"
            >
              <h3 className="text-sm font-black text-slate-900">
                {pageForm.id ? 'Edit Custom Page' : 'Create Any Custom Website Page'}
              </h3>
              <input
                required
                type="text"
                placeholder="Page Title (e.g. Scholarship Policy 2027)"
                value={pageForm.title}
                onChange={(e) => setPageForm({ ...pageForm, title: e.target.value })}
                className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
              />
              <input
                type="text"
                placeholder="URL Slug (auto-generated if empty)"
                value={pageForm.slug}
                onChange={(e) => setPageForm({ ...pageForm, slug: e.target.value })}
                className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-mono outline-none"
              />
              <input
                type="text"
                placeholder="Subtitle"
                value={pageForm.subtitle}
                onChange={(e) => setPageForm({ ...pageForm, subtitle: e.target.value })}
                className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
              />
              <input
                type="text"
                placeholder="Category (Academics / Policies / Facilities)"
                value={pageForm.category}
                onChange={(e) => setPageForm({ ...pageForm, category: e.target.value })}
                className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
              />
              <textarea
                required
                rows={5}
                placeholder="Full page content..."
                value={pageForm.content}
                onChange={(e) => setPageForm({ ...pageForm, content: e.target.value })}
                className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-medium outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Optional PDF Brochure URL"
                  value={pageForm.pdfUrl}
                  onChange={(e) => setPageForm({ ...pageForm, pdfUrl: e.target.value })}
                  className="flex-1 px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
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
                <label className="block font-black text-slate-500 uppercase text-[10px] mb-1">
                  Auto-Add Link to Website Menu?
                </label>
                <select
                  value={pageForm.addToMenuGroup}
                  onChange={(e) =>
                    setPageForm({ ...pageForm, addToMenuGroup: e.target.value as any })
                  }
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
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
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white font-black cursor-pointer"
                >
                  Save &amp; Publish Page
                </button>
              </div>
            </form>

            <div className="lg:col-span-2 bg-white rounded-3xl border border-indigo-100 p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-black text-slate-900">
                Published Custom Pages ({customPages.length})
              </h3>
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
                        className="p-2 rounded-xl bg-rose-50 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: RESULTS, HALL TICKETS & TOPPERS */}
        {activeTab === 'results' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-indigo-100 shadow-xs overflow-hidden">
              <div className="px-6 py-4 bg-gradient-to-r from-[#EEF2FF] via-[#F5F3FF] to-[#ECFDF5] border-b border-indigo-100">
                <h3 className="text-base font-black text-slate-900">
                  Public Exam Results &amp; Hall Ticket Controls
                </h3>
                <p className="text-xs font-medium text-slate-600">
                  Toggle which ERP examinations students/parents can verify via Roll No + DOB on the public school website.
                </p>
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
                className="bg-white rounded-3xl border border-amber-100 p-5 shadow-xs space-y-3"
              >
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" /> Add School Topper
                </h3>
                <input
                  required
                  type="text"
                  placeholder="Student Name"
                  value={topperForm.studentName}
                  onChange={(e) => setTopperForm({ ...topperForm, studentName: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-slate-200 rounded-xl font-bold outline-none"
                />
                <input
                  required
                  type="text"
                  placeholder="Class (e.g. Class 10)"
                  value={topperForm.className}
                  onChange={(e) => setTopperForm({ ...topperForm, className: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-slate-200 rounded-xl font-bold outline-none"
                />
                <input
                  required
                  type="text"
                  placeholder="Score / Rank (e.g. 592/600 • Rank #1)"
                  value={topperForm.scoreOrRank}
                  onChange={(e) => setTopperForm({ ...topperForm, scoreOrRank: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-slate-200 rounded-xl font-bold outline-none"
                />
                <input
                  type="text"
                  placeholder="Exam Title"
                  value={topperForm.examTitle}
                  onChange={(e) => setTopperForm({ ...topperForm, examTitle: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-slate-200 rounded-xl font-bold outline-none"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Photo URL or Upload"
                    value={topperForm.photoUrl}
                    onChange={(e) => setTopperForm({ ...topperForm, photoUrl: e.target.value })}
                    className="flex-1 px-3 py-2 bg-[#F8FAFF] border border-slate-200 rounded-xl font-bold outline-none"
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
                  className="w-full py-2.5 rounded-xl bg-amber-500 text-white font-black cursor-pointer"
                >
                  Add Topper
                </button>
              </form>

              <div className="lg:col-span-2 bg-white rounded-3xl border border-indigo-100 p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-black text-slate-900">
                  Published Toppers &amp; Rank Holders ({toppers.length})
                </h3>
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
        )}

        {/* TAB 8: GALLERY (PHOTOS/VIDEOS) & CIRCULARS / TICKER */}
        {activeTab === 'media' && (
          <div className="space-y-6 text-xs">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleAddMedia}
                className="bg-white rounded-3xl border border-indigo-100 p-5 shadow-xs space-y-3"
              >
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Video className="w-4 h-4 text-violet-600" /> Add Campus Photo or Video
                </h3>
                <select
                  value={mediaForm.mediaType}
                  onChange={(e) => setMediaForm({ ...mediaForm, mediaType: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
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
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                />
                <input
                  type="text"
                  placeholder="Category (Campus Tour / Annual Day / Sports)"
                  value={mediaForm.category}
                  onChange={(e) => setMediaForm({ ...mediaForm, category: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                />
                <div className="flex gap-2">
                  <input
                    required
                    type="text"
                    placeholder="Image/Video URL or Upload"
                    value={mediaForm.url}
                    onChange={(e) => setMediaForm({ ...mediaForm, url: e.target.value })}
                    className="flex-1 px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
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
                  className="w-full py-2.5 rounded-xl bg-violet-600 text-white font-black cursor-pointer"
                >
                  Publish to Gallery
                </button>
              </form>

              <div className="lg:col-span-2 bg-white rounded-3xl border border-indigo-100 p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-black text-slate-900">
                  Campus Photos &amp; Videos ({media.length})
                </h3>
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
                        className="p-2 rounded-xl bg-rose-50 text-rose-600 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleAddDownload}
                className="bg-white rounded-3xl border border-indigo-100 p-5 shadow-xs space-y-3"
              >
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Download className="w-4 h-4 text-emerald-600" /> Add Circular PDF / Ticker
                </h3>
                <input
                  required
                  type="text"
                  placeholder="Title (e.g. SA-2 Exam Time Table)"
                  value={downloadForm.title}
                  onChange={(e) => setDownloadForm({ ...downloadForm, title: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                />
                <select
                  value={downloadForm.category}
                  onChange={(e) => setDownloadForm({ ...downloadForm, category: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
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
                    className="flex-1 px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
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
                  className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-black cursor-pointer"
                >
                  Publish Circular
                </button>
              </form>

              <div className="lg:col-span-2 bg-white rounded-3xl border border-indigo-100 p-5 shadow-xs space-y-2.5">
                <h3 className="text-sm font-black text-slate-900">
                  Published Circulars &amp; Downloads ({downloads.length})
                </h3>
                {downloads.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-2xl bg-[#FAFBFD] border border-slate-200 flex items-center justify-between"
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
                      className="p-2 rounded-xl bg-rose-50 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 9: NEWS, PROGRAMS & REVIEWS */}
        {activeTab === 'content' && (
          <div className="space-y-6 text-xs">
            {/* Academic Programs */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <form
                onSubmit={handleSaveProgram}
                className="bg-white rounded-3xl border border-indigo-100 p-5 shadow-xs space-y-3"
              >
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-indigo-600" />
                  {editingProgramId ? 'Edit Academic Program' : 'Add Academic Program'}
                </h3>
                <input
                  required
                  type="text"
                  placeholder="Title (e.g. IIT-JEE / NEET Wing)"
                  value={programForm.title}
                  onChange={(e) => setProgramForm({ ...programForm, title: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Description"
                  value={programForm.description}
                  onChange={(e) => setProgramForm({ ...programForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-medium outline-none"
                />
                <select
                  value={programForm.icon}
                  onChange={(e) => setProgramForm({ ...programForm, icon: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                >
                  {PROGRAM_ICON_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-black cursor-pointer"
                >
                  {editingProgramId ? 'Update Program' : 'Add Program'}
                </button>
              </form>
              <div className="lg:col-span-2 bg-white rounded-3xl border border-indigo-100 p-5 shadow-xs space-y-2.5">
                <h3 className="text-sm font-black text-slate-900">
                  Academic Programs ({programs.length})
                </h3>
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
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* News & Reviews */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-3xl border border-indigo-100 p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <Newspaper className="w-4 h-4 text-emerald-600" />
                  Announcements &amp; News ({news.length})
                </h3>
                <form onSubmit={handleSaveNews} className="space-y-2.5 border-b border-slate-100 pb-3">
                  <input
                    required
                    type="text"
                    placeholder="News Headline"
                    value={newsForm.title}
                    onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                  />
                  <textarea
                    required
                    rows={2}
                    placeholder="Details"
                    value={newsForm.description}
                    onChange={(e) => setNewsForm({ ...newsForm, description: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-medium outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newsForm.tag}
                      onChange={(e) => setNewsForm({ ...newsForm, tag: e.target.value })}
                      className="px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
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
                      className="p-3 rounded-2xl bg-[#FAFBFD] border border-slate-200 flex items-start justify-between"
                    >
                      <div>
                        <strong className="text-slate-900">{n.title}</strong>
                        <p className="text-slate-600 mt-0.5">{n.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteNews(n.id)}
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-indigo-100 p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <MessageSquareQuote className="w-4 h-4 text-amber-500" />
                  Parent Reviews ({testimonials.length})
                </h3>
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
                      className="px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                    />
                    <input
                      required
                      type="text"
                      placeholder="Role (Class 9 Parent)"
                      value={testimonialForm.role}
                      onChange={(e) =>
                        setTestimonialForm({ ...testimonialForm, role: e.target.value })
                      }
                      className="px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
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
                    className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-medium outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-xl bg-amber-500 text-white font-black cursor-pointer"
                  >
                    {editingTestimonialId ? 'Update Review' : 'Save Review'}
                  </button>
                </form>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {testimonials.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 rounded-2xl bg-[#FAFBFD] border border-slate-200 flex items-start justify-between"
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
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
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
            className="bg-white rounded-3xl border border-indigo-100 p-6 shadow-xs space-y-4 text-xs"
          >
            <h3 className="text-base font-black text-slate-900 border-b border-slate-100 pb-3">
              Contact Info, WhatsApp, Google Maps &amp; Social Links
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-black text-slate-500 uppercase mb-1">Public Phone</label>
                <input
                  type="text"
                  value={settings.contactPhone}
                  onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                />
              </div>
              <div>
                <label className="block font-black text-slate-500 uppercase mb-1">Public Email</label>
                <input
                  type="email"
                  value={settings.contactEmail}
                  onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                />
              </div>
              <div>
                <label className="block font-black text-slate-500 uppercase mb-1">
                  WhatsApp Helpline (e.g. 919502924437)
                </label>
                <input
                  type="text"
                  value={settings.whatsappNumber}
                  onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block font-black text-slate-500 uppercase mb-1">Campus Address</label>
              <textarea
                rows={2}
                value={settings.contactAddress}
                onChange={(e) => setSettings({ ...settings, contactAddress: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
              />
            </div>
            <div>
              <label className="block font-black text-slate-500 uppercase mb-1">
                Google Maps Embed URL
              </label>
              <input
                type="url"
                value={settings.googleMapEmbedUrl}
                onChange={(e) => setSettings({ ...settings, googleMapEmbedUrl: e.target.value })}
                placeholder="https://www.google.com/maps/embed?..."
                className="w-full px-3.5 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-black text-slate-500 uppercase mb-1">Facebook URL</label>
                <input
                  type="url"
                  value={settings.facebookUrl}
                  onChange={(e) => setSettings({ ...settings, facebookUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                />
              </div>
              <div>
                <label className="block font-black text-slate-500 uppercase mb-1">Instagram URL</label>
                <input
                  type="url"
                  value={settings.instagramUrl}
                  onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                />
              </div>
              <div>
                <label className="block font-black text-slate-500 uppercase mb-1">
                  YouTube Channel URL
                </label>
                <input
                  type="url"
                  value={settings.youtubeUrl}
                  onChange={(e) => setSettings({ ...settings, youtubeUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl font-bold outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-black flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Saving...' : 'Save Contact, Map & Socials'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default WebsiteManagerPage;
