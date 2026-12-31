import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Bell,
  BookOpen,
  Bus,
  Calculator,
  CalendarDays,
  Camera,
  Clock,
  CreditCard,
  Crown,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Headphones,
  Home,
  IdCard,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Lock,
  Mail,
  Maximize2,
  Megaphone,
  Menu,
  MessageSquare,
  PhoneCall,
  Play,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Save,
  School,
  Search,
  Send,
  Settings2,
  Shield,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Trophy,
  User,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { animate, AnimatePresence, motion } from 'framer-motion';
import * as Tooltip from '@radix-ui/react-tooltip';

/* Safe Vite 8 / React 19 animated number counter powered by framer-motion (avoids react-countup CJS/ESM Error #130) */
const AnimatedNumber: React.FC<{ value: number }> = ({ value }) => {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const controls = animate(prevRef.current, value, {
      duration: 0.35,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    prevRef.current = value;
    return () => controls.stop();
  }, [value]);

  return <>{display}</>;
};
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import {
  FlutterMobileViewRouter,
  type NativeMobileViewKey,
} from '../../components/MobileSimulator/FlutterMobileViews';
import {
  SortablePinnedCard,
  StudioCommandPalette,
  StudioConfirmDialog,
  StudioTooltip,
} from '../../components/MobileSimulator/StudioWidgets';
import { getPhotoUrl } from '../../utils/photo';
import {
  APP_MODULE_CATALOG,
  APP_MODULE_DEFAULTS,
  APP_MODULE_SCOPE_LABELS,
  type AppModuleItem,
  type AppModuleScope,
} from '../../config/appModulesCatalog';
import { compressImageToWebp } from '../../utils/compressWebpIcon';

const SCOPES: Array<{
  id: AppModuleScope;
  label: string;
  shortLabel: string;
  desc: string;
  roleBadge: string;
  sectionTitle: string;
  icon: React.ElementType;
  accent: string;
  navTabs: Array<{ label: string; icon: React.ElementType; active?: boolean }>;
}> = [
  {
    id: 'student',
    label: 'Student App',
    shortLabel: 'Student',
    desc: 'Students & parents',
    roleBadge: 'STUDENT',
    sectionTitle: 'Quick Access',
    icon: GraduationCap,
    accent: 'from-blue-600 to-indigo-600',
    navTabs: [
      { label: 'Home', icon: Home, active: true },
      { label: 'Exam', icon: FileText },
      { label: 'Fees', icon: Wallet },
      { label: 'Bus', icon: Bus },
      { label: 'More', icon: LayoutGrid },
    ],
  },
  {
    id: 'teacher',
    label: 'Teacher App',
    shortLabel: 'Teacher',
    desc: 'Faculty workspace',
    roleBadge: 'TEACHER',
    sectionTitle: 'Quick Access',
    icon: UserCheck,
    accent: 'from-emerald-600 to-teal-600',
    navTabs: [
      { label: 'Home', icon: Home, active: true },
      { label: 'Finance', icon: Wallet },
      { label: 'Exam', icon: FileText },
      { label: 'Admit', icon: UserPlus },
      { label: 'More', icon: LayoutGrid },
    ],
  },
  {
    id: 'admin',
    label: 'Admin App',
    shortLabel: 'Admin',
    desc: 'School principal',
    roleBadge: 'ADMIN',
    sectionTitle: 'Academic & Management',
    icon: Shield,
    accent: 'from-violet-600 to-purple-600',
    navTabs: [
      { label: 'Home', icon: Home, active: true },
      { label: 'Exam', icon: FileText },
      { label: 'Finance', icon: Wallet },
      { label: 'Transport', icon: Bus },
      { label: 'More', icon: LayoutGrid },
    ],
  },
  {
    id: 'super_admin',
    label: 'Super Admin App',
    shortLabel: 'Super Admin',
    desc: 'Executive control',
    roleBadge: 'SUPER ADMIN',
    sectionTitle: 'Academic & Management',
    icon: Crown,
    accent: 'from-amber-500 to-orange-600',
    navTabs: [
      { label: 'Home', icon: Home, active: true },
      { label: 'Exam', icon: FileText },
      { label: 'Finance', icon: Wallet },
      { label: 'Transport', icon: Bus },
      { label: 'More', icon: LayoutGrid },
    ],
  },
  {
    id: 'security',
    label: 'Security App',
    shortLabel: 'Security',
    desc: 'Gate & campus safety',
    roleBadge: 'SECURITY',
    sectionTitle: 'Quick Gate Actions',
    icon: ShieldAlert,
    accent: 'from-amber-600 to-teal-700',
    navTabs: [
      { label: 'Home', icon: Home, active: true },
      { label: 'Dir', icon: Users },
      { label: 'Scan', icon: QrCode },
      { label: 'More', icon: LayoutGrid },
      { label: 'Profile', icon: User },
    ],
  },
  {
    id: 'front_office',
    label: 'Front Office App',
    shortLabel: 'Front Office',
    desc: 'Reception & enquiry',
    roleBadge: 'FRONT OFFICE',
    sectionTitle: 'Modules',
    icon: Headphones,
    accent: 'from-teal-600 to-cyan-600',
    navTabs: [
      { label: 'Home', icon: Home, active: true },
      { label: 'More', icon: LayoutGrid },
    ],
  },
  {
    id: 'accountant',
    label: 'Accountant App',
    shortLabel: 'Accountant',
    desc: 'Finance & payroll',
    roleBadge: 'ACCOUNTANT',
    sectionTitle: 'Quick Actions',
    icon: Calculator,
    accent: 'from-emerald-600 to-green-700',
    navTabs: [
      { label: 'Home', icon: Home, active: true },
      { label: 'Finance', icon: Wallet },
      { label: 'More', icon: LayoutGrid },
    ],
  },
];

function getModuleVisualIcon(slug: string): React.ElementType {
  switch (slug) {
    case 'students':
    case 'my-students':
    case 'visitors':
      return Users;
    case 'teachers':
      return UserCog;
    case 'classes':
    case 'my-classes':
      return School;
    case 'admissions':
    case 'admission-enquiry':
    case 'manual-entry':
      return UserPlus;
    case 'collect-fee':
    case 'pay-fee':
    case 'fees':
      return Wallet;
    case 'daily-collection':
    case 'installments':
    case 'transactions':
      return Receipt;
    case 'salary':
      return CreditCard;
    case 'results':
    case 'talent-test':
      return Trophy;
    case 'progress-card':
      return FileSpreadsheet;
    case 'staff-attendance':
    case 'attendance':
    case 'mark-attendance':
      return BadgeCheck;
    case 'homework':
    case 'assignment':
    case 'syllabus':
    case 'visitor-book':
      return BookOpen;
    case 'exams':
    case 'marks-entry':
    case 'question-papers':
      return FileText;
    case 'timetable':
      return CalendarDays;
    case 'transport':
      return Bus;
    case 'announcements':
    case 'notices':
    case 'broadcast':
    case 'fee-reminder':
      return Megaphone;
    case 'messages':
    case 'message-teacher':
      return MessageSquare;
    case 'gallery':
      return ImageIcon;
    case 'id-card':
      return IdCard;
    case 'gate-pass':
    case 'scan-pass':
      return QrCode;
    case 'phone-call-log':
      return PhoneCall;
    case 'postal-receive':
      return Mail;
    case 'postal-dispatch':
      return Send;
    case 'complaint-register':
    case 'incidents':
    case 'emergency':
      return AlertTriangle;
    case 'watchlist':
      return Eye;
    case 'lockdown':
      return Lock;
    case 'cctv':
      return Camera;
    case 'shifts':
      return Clock;
    case 'analytics':
    case 'reports':
      return BarChart3;
    case 'front-office-setup':
    case 'payment-settings':
    case 'app-installs':
      return Settings2;
    case 'leave':
    case 'leave-apply':
      return CalendarDays;
    case 'ptm':
      return Layers;
    default:
      return LayoutGrid;
  }
}

function getModuleAccentColor(slug: string): string {
  switch (slug) {
    case 'students':
    case 'my-students':
    case 'my-classes':
    case 'daily-collection':
    case 'scan-pass':
      return '#3B82F6';
    case 'teachers':
    case 'incidents':
    case 'emergency':
    case 'complaint-register':
    case 'lockdown':
    case 'progress-card':
    case 'exams':
    case 'fee-reminder':
      return '#EF4444';
    case 'classes':
    case 'attendance':
    case 'visitors':
    case 'visitor-book':
    case 'collect-fee':
    case 'leave':
    case 'leave-apply':
      return '#10B981';
    case 'admissions':
    case 'admission-enquiry':
    case 'messages':
    case 'message-teacher':
    case 'id-card':
    case 'broadcast':
      return '#6366F1';
    case 'results':
    case 'syllabus':
    case 'watchlist':
    case 'salary':
    case 'question-papers':
      return '#8B5CF6';
    case 'transactions':
    case 'homework':
    case 'announcements':
    case 'notices':
    case 'gate-pass':
    case 'postal-receive':
    case 'gallery':
    case 'payment-settings':
      return '#F59E0B';
    case 'staff-attendance':
    case 'pay-fee':
    case 'fees':
    case 'phone-call-log':
    case 'transport':
    case 'installments':
    case 'manual-entry':
    case 'postal-dispatch':
      return '#0EA5E9';
    default:
      return '#4F46E5';
  }
}

function resolveDefaultAppIcon(image?: string): string {
  if (!image) return '';
  const trimmed = image.trim().replace(/\\/g, '/');
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
    const up = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    return getPhotoUrl(up) || up;
  }
  // Backend serves 3D app icons at /app-icons/<filename> (NOT /app icons/<filename>)
  const clean = trimmed.replace(/^\/?app[ _-]?icons\//i, '');
  const apiPath = `/app-icons/${encodeURIComponent(clean)}`;
  return getPhotoUrl(apiPath) || apiPath;
}

const SmartIconImage: React.FC<{
  src: string;
  alt: string;
  fallbackIcon: React.ElementType;
  fallbackColor: string;
  className?: string;
  iconClassName?: string;
}> = ({ src, alt, fallbackIcon: FallbackIcon, fallbackColor, className = 'w-full h-full object-cover', iconClassName = 'w-5 h-5' }) => {
  const [failed, setFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setFailed(false);
    setRetryCount(0);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [src]);

  if (!src || failed) {
    return <FallbackIcon className={iconClassName} style={{ color: fallbackColor }} />;
  }

  const effectiveSrc =
    retryCount > 0 && !src.startsWith('data:') && !src.startsWith('blob:')
      ? `${src}${src.includes('?') ? '&' : '?'}retry=${retryCount}`
      : src;

  return (
    <img
      src={effectiveSrc}
      alt={alt}
      decoding="async"
      className={className}
      onError={() => {
        if (retryCount < 2 && !src.startsWith('data:') && !src.startsWith('blob:')) {
          const delay = retryCount === 0 ? 450 : 1200;
          timerRef.current = window.setTimeout(() => {
            setRetryCount((c) => c + 1);
          }, delay);
        } else {
          setFailed(true);
        }
      }}
    />
  );
};

interface PhonePreviewProps {
  scopeMeta: (typeof SCOPES)[number];
  modules: AppModuleItem[];
  schoolName: string;
  schoolTagline: string;
  schoolLogoUrl: string;
  userName: string;
  userPhotoUrl: string;
  bannerImageUrl: string;
  bannerTitle: string;
  large?: boolean;
}

function getModuleWebRoute(slug: string): string {
  switch (slug) {
    case 'students':
    case 'my-students':
      return '/students';
    case 'teachers':
      return '/teachers';
    case 'classes':
    case 'my-classes':
      return '/classes';
    case 'admissions':
      return '/admissions';
    case 'collect-fee':
      return '/collect-payment';
    case 'pay-fee':
    case 'fees':
    case 'daily-collection':
      return '/finance';
    case 'transactions':
    case 'installments':
    case 'fee-reminder':
      return '/fee-payment';
    case 'results':
    case 'progress-card':
    case 'exams':
    case 'marks-entry':
      return '/exams';
    case 'staff-attendance':
      return '/teacher-attendance';
    case 'attendance':
    case 'mark-attendance':
      return '/attendance';
    case 'homework':
    case 'assignment':
      return '/homework';
    case 'timetable':
      return '/timetable';
    case 'salary':
      return '/hr/salary';
    case 'reports':
    case 'analytics':
      return '/reports';
    case 'question-papers':
      return '/question-bank';
    case 'transport':
      return '/transport';
    case 'announcements':
    case 'notices':
    case 'broadcast':
    case 'gallery':
    case 'ptm':
      return '/announcements';
    case 'leave':
    case 'leave-apply':
      return '/leave';
    case 'gate-pass':
    case 'scan-pass':
    case 'manual-entry':
    case 'incidents':
    case 'emergency':
    case 'watchlist':
    case 'lockdown':
    case 'cctv':
    case 'shifts':
      return '/leave/gate-pass';
    case 'id-card':
      return '/id-cards';
    case 'messages':
    case 'message-teacher':
      return '/messages';
    case 'payment-settings':
      return '/settings';
    case 'app-installs':
      return '/app-installs';
    case 'talent-test':
      return '/office-tools/ramanujan-talent-test';
    case 'admission-enquiry':
      return '/front-office/enquiries';
    case 'visitor-book':
    case 'visitors':
      return '/front-office/visitors';
    case 'phone-call-log':
      return '/front-office/calls';
    case 'postal-receive':
    case 'postal-dispatch':
      return '/front-office/postal';
    case 'complaint-register':
      return '/front-office/complaints';
    case 'front-office-setup':
      return '/front-office/setup';
    case 'syllabus':
      return '/subjects';
    default:
      return '/dashboard';
  }
}

function getNavTabRoute(label: string): string | null {
  const key = label.trim().toLowerCase();
  if (key === 'home') return null;
  if (key === 'more') return '__MORE__';
  if (key === 'exam') return '/exams';
  if (key === 'finance' || key === 'fees') return '/finance';
  if (key === 'transport' || key === 'bus') return '/transport';
  if (key === 'admit') return '/admissions';
  if (key === 'dir') return '/students';
  if (key === 'scan') return '/leave/gate-pass';
  if (key === 'profile') return '/profile';
  return null;
}

function getNativeMobileView(slug: string, route: string): NativeMobileViewKey | undefined {
  const s = slug.trim().toLowerCase();
  if (s === 'students' || s === 'my-students' || route === '/students') return 'students';
  if (s === 'teachers' || route === '/teachers') return 'teachers';
  if (s === 'classes' || s === 'my-classes' || route === '/classes') return 'classes';
  if (s === 'admissions' || route === '/admissions') return 'admissions';
  if (s === 'transactions' || route === '/fee-payment') return 'transactions';
  if (s === 'announcements' || s === 'notices' || route === '/announcements') return 'announcements';
  if (s === 'exam' || s === 'exams' || s === 'results' || route === '/exams') return 'exam';
  if (s === 'finance' || s === 'fees' || s === 'pay-fee' || route === '/finance') return 'finance';
  return undefined;
}

const ScaledPhoneIframe: React.FC<{
  src: string;
  title: string;
  iframeKey: number;
  loading: boolean;
  onLoaded: () => void;
}> = ({ src, title, iframeKey, loading, onLoaded }) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [dims, setDims] = useState({ w: 260, h: 460 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setDims({ w: r.width, h: r.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = Math.min(1, dims.w / 390);
  const innerH = scale > 0 ? dims.h / scale : 600;

  return (
    <div ref={wrapRef} className="w-full h-full relative bg-[#F4F7FE] overflow-hidden">
      {loading && (
        <div className="absolute inset-0 z-10 bg-white/95 flex flex-col items-center justify-center gap-2">
          <RefreshCw className="w-5 h-5 text-indigo-600 animate-spin" />
          <span className="text-[9.5px] font-bold text-slate-600">Opening {title}...</span>
        </div>
      )}
      <iframe
        key={`${src}-${iframeKey}`}
        name="jy-phone-preview"
        title={title}
        src={src}
        onLoad={onLoaded}
        style={{
          width: '390px',
          height: `${innerH}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          border: 0,
        }}
        className="bg-[#F4F7FE]"
      />
    </div>
  );
};

interface ActivePhoneView {
  title: string;
  route: string;
  tabLabel?: string;
  nativeKey?: NativeMobileViewKey;
}

const RealPhoneMockup: React.FC<PhonePreviewProps> = ({
  scopeMeta,
  modules,
  schoolName,
  schoolTagline,
  schoolLogoUrl,
  userName,
  userPhotoUrl,
  bannerImageUrl,
  bannerTitle,
  large = false,
}) => {
  const previewModules = modules.slice(0, 9);
  const allScopeCatalog = APP_MODULE_CATALOG[scopeMeta.id];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'GOOD MORNING' : hour < 17 ? 'GOOD AFTERNOON' : 'GOOD EVENING';
  const [logoFailed, setLogoFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);
  const [history, setHistory] = useState<ActivePhoneView[]>([]);
  const [iframeLoading, setIframeLoading] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  const activeView = history.length > 0 ? history[history.length - 1] : null;

  useEffect(() => { setLogoFailed(false); }, [schoolLogoUrl]);
  useEffect(() => { setAvatarFailed(false); }, [userPhotoUrl]);
  useEffect(() => { setBannerFailed(false); }, [bannerImageUrl]);
  useEffect(() => { setHistory([]); }, [scopeMeta.id]);

  const openRoute = (
    title: string,
    route: string,
    tabLabel?: string,
    nativeKey?: NativeMobileViewKey,
    resetStack = false
  ) => {
    const resolvedNative = nativeKey ?? (route === '__MORE__' ? undefined : getNativeMobileView(title, route));
    const entry: ActivePhoneView = { title, route, tabLabel, nativeKey: resolvedNative };
    setHistory((prev) => (resetStack ? [entry] : [...prev, entry]));
    if (route !== '__MORE__' && !resolvedNative) {
      setIframeLoading(true);
      setIframeKey((k) => k + 1);
    } else {
      setIframeLoading(false);
    }
  };

  const goBack = () => {
    setHistory((prev) => prev.slice(0, -1));
  };

  const embedUrl =
    activeView && activeView.route !== '__MORE__' && !activeView.nativeKey
      ? `${activeView.route}${activeView.route.includes('?') ? '&' : '?'}embed=1`
      : '';

  const widthClass = large
    ? 'h-[710px] max-h-[85vh] w-auto max-w-full aspect-[390/844]'
    : 'h-full w-auto max-w-full max-h-[670px] min-h-0 aspect-[390/844]';
  const phoneRadius = large ? 'rounded-[40px] border-[8px]' : 'rounded-[32px] border-[6px]';

  return (
    <div className={`${widthClass} ${phoneRadius} flex flex-col border-slate-900 bg-[#F4F7FE] shadow-2xl shadow-slate-900/25 overflow-hidden select-none`}>
      {/* Android Status Bar */}
      <div className={`shrink-0 bg-[#000D3B] ${large ? 'px-4 py-1 text-[9px]' : 'px-3 py-0.5 text-[7.5px]'} flex items-center justify-between font-bold text-white/90`}>
        <span>9:41</span>
        <div className="flex items-center gap-1">
          <span className={large ? 'text-[7.5px] opacity-80' : 'text-[6.2px] opacity-80'}>5G+</span>
          <span className={`inline-block ${large ? 'w-3.5 h-2' : 'w-3 h-1.5'} rounded-[2px] border border-white/80 p-[1px]`}>
            <span className="block w-full h-full bg-amber-400 rounded-[1px]" />
          </span>
        </div>
      </div>

      {/* Exact Flutter Navy AppBar — switches cleanly to Back + Title when a module is open */}
      <div className={`shrink-0 bg-gradient-to-r from-[#00114F] to-[#000A30] ${large ? 'px-3 py-2 gap-2' : 'px-2 py-1.5 gap-1.5'} text-white flex items-center shadow-sm`}>
        {activeView ? (
          <>
            <button
              type="button"
              onClick={goBack}
              title="Back"
              className="p-1 -ml-1 rounded-lg hover:bg-white/15 cursor-pointer shrink-0 transition outline-none"
            >
              <ArrowLeft className={large ? 'w-[18px] h-[18px] text-white' : 'w-3.5 h-3.5 text-white'} />
            </button>
            <div className="min-w-0 flex-1 leading-tight">
              <div className={`${large ? 'text-[12.5px]' : 'text-[9.5px]'} font-black text-white truncate`}>
                {activeView.title}
              </div>
              <div className={`${large ? 'text-[7.5px]' : 'text-[5.5px]'} font-semibold text-amber-300 uppercase tracking-wider truncate`}>
                {scopeMeta.label} • {activeView.nativeKey ? 'App View' : 'Live'}
              </div>
            </div>
            {activeView.route !== '__MORE__' && (
              <div className="flex items-center gap-0.5 shrink-0">
                {!activeView.nativeKey && (
                  <button
                    type="button"
                    title="Reload"
                    onClick={() => {
                      setIframeLoading(true);
                      setIframeKey((k) => k + 1);
                    }}
                    className="p-1 rounded-lg hover:bg-white/15 cursor-pointer outline-none"
                  >
                    <RotateCw className={large ? 'w-3.5 h-3.5 text-white' : 'w-3 h-3 text-white'} />
                  </button>
                )}
                <a
                  href={activeView.route}
                  target="_blank"
                  rel="noreferrer"
                  title="Open full page in new tab"
                  className="p-1 rounded-lg hover:bg-white/15 cursor-pointer outline-none"
                >
                  <ExternalLink className={large ? 'w-3.5 h-3.5 text-amber-300' : 'w-3 h-3 text-amber-300'} />
                </a>
              </div>
            )}
          </>
        ) : (
          <>
            <Menu className={large ? 'w-5 h-5 text-white shrink-0' : 'w-3.5 h-3.5 text-white shrink-0'} />
            <div className={`${large ? 'w-[34px] h-[34px]' : 'w-6 h-6'} rounded-full bg-white p-[1px] overflow-hidden shrink-0 flex items-center justify-center`}>
              {schoolLogoUrl && !logoFailed ? (
                <img
                  src={schoolLogoUrl}
                  alt="Logo"
                  className="w-full h-full rounded-full object-cover"
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <School className="w-3.5 h-3.5 text-[#00114F]" />
              )}
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <div className={`${large ? 'text-[8px]' : 'text-[5.5px]'} font-semibold tracking-wider text-slate-200 uppercase truncate`}>
                {schoolTagline}
              </div>
              <div className={`${large ? 'text-[13.5px]' : 'text-[9.5px]'} font-black text-[#FACC15] tracking-tight truncate`}>
                {schoolName}
              </div>
            </div>
            <button
              type="button"
              onClick={() => openRoute('Announcements', '/announcements')}
              title="Open Announcements"
              className="relative shrink-0 p-0.5 rounded-lg hover:bg-white/10 cursor-pointer"
            >
              <Bell className={large ? 'w-[18px] h-[18px] text-white' : 'w-3.5 h-3.5 text-white'} />
              <span className={`absolute -top-0.5 -right-0.5 ${large ? 'w-3.5 h-3.5 text-[7px]' : 'w-2.5 h-2.5 text-[5.5px]'} rounded-full bg-rose-500 text-white font-black flex items-center justify-center border border-[#000A30]`}>
                1
              </span>
            </button>
          </>
        )}
      </div>

      {/* Main Viewport — Native Flutter Clone Views, More Grid, OR 390px-Scaled Live ERP Page */}
      {activeView ? (
        activeView.route === '__MORE__' ? (
          <div className={`flex-1 min-h-0 overflow-y-auto ${large ? 'p-3' : 'p-2'} bg-[#F4F7FE]`}>
            <div className={`${large ? 'text-[11px] mb-2' : 'text-[8px] mb-1.5'} font-black text-slate-700 uppercase tracking-wider`}>
              All {scopeMeta.shortLabel} Modules ({allScopeCatalog.length})
            </div>
            <div className={`grid grid-cols-3 ${large ? 'gap-2' : 'gap-1.5'}`}>
              {allScopeCatalog.map((mod) => {
                const resolved = mod.customIconUrl
                  ? getPhotoUrl(mod.customIconUrl) || mod.customIconUrl
                  : resolveDefaultAppIcon(mod.image);
                const ModIcon = getModuleVisualIcon(mod.slug);
                const accent = getModuleAccentColor(mod.slug);
                const route = getModuleWebRoute(mod.slug);
                return (
                  <button
                    key={`more-${mod.slug}`}
                    type="button"
                    onClick={() => openRoute(mod.label, route, 'More', getNativeMobileView(mod.slug, route))}
                    className={`flex flex-col items-center justify-center p-1.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 shadow-xs cursor-pointer text-center gap-1 transition outline-none`}
                  >
                    <div
                      className={`${large ? 'w-10 h-10 rounded-xl' : 'w-7 h-7 rounded-lg'} overflow-hidden flex items-center justify-center shrink-0`}
                      style={{ border: `1.5px solid ${accent}55` }}
                    >
                      <SmartIconImage
                        src={resolved}
                        alt={mod.label}
                        fallbackIcon={ModIcon}
                        fallbackColor={accent}
                        className="w-full h-full object-cover"
                        iconClassName={large ? 'w-4 h-4' : 'w-3 h-3'}
                      />
                    </div>
                    <span className={`${large ? 'text-[8px]' : 'text-[5.8px]'} font-bold text-slate-800 leading-tight line-clamp-2`}>
                      {mod.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : activeView.nativeKey ? (
          <div className="flex-1 min-h-0 overflow-hidden bg-[#F4F7FC]">
            <FlutterMobileViewRouter
              viewKey={activeView.nativeKey}
              large={large}
              onNavigate={(title, route, nextNative) =>
                openRoute(title, route, activeView.tabLabel, nextNative)
              }
            />
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-hidden">
            <ScaledPhoneIframe
              src={embedUrl}
              title={activeView.title}
              iframeKey={iframeKey}
              loading={iframeLoading}
              onLoaded={() => setIframeLoading(false)}
            />
          </div>
        )
      ) : (
        <div className={`flex-1 min-h-0 flex flex-col ${large ? 'px-3 py-2.5 gap-2' : 'px-2 py-1.5 gap-1.5'} overflow-hidden`}>
          {/* Exact Light Gradient Greeting Card */}
          <div className={`shrink-0 ${large ? 'rounded-2xl px-3 py-2 gap-2' : 'rounded-xl px-2 py-1.5 gap-1.5'} bg-gradient-to-br from-white via-[#F0F5FF] to-[#ECFDF5] border border-[#C7D2FE] flex items-center justify-between shadow-sm shadow-indigo-900/5`}>
            <div className="min-w-0 flex-1 space-y-0.5">
              <span className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded-full bg-[#EEF2FF] border border-[#C7D2FE]">
                <span className={`${large ? 'w-1.5 h-1.5' : 'w-1 h-1'} rounded-full bg-emerald-500`} />
                <span className={`${large ? 'text-[7.5px]' : 'text-[5.5px]'} font-extrabold tracking-widest text-[#4338CA]`}>
                  {greeting}
                </span>
              </span>
              <div className={`${large ? 'text-[14px]' : 'text-[9.5px]'} font-black text-slate-900 truncate leading-tight`}>
                {userName}
              </div>
              <span className={`inline-block px-1.5 py-[1px] rounded bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] ${large ? 'text-[7px]' : 'text-[5.2px]'} font-extrabold tracking-wide uppercase truncate max-w-full`}>
                {scopeMeta.roleBadge} • {schoolName}
              </span>
            </div>
            <button
              type="button"
              onClick={() => openRoute('My Profile', '/profile')}
              title="Open Profile"
              className={`${large ? 'w-[44px] h-[52px] rounded-xl' : 'w-[28px] h-[34px] rounded-md'} bg-white border-[1.5px] border-[#818CF8] overflow-hidden shrink-0 shadow-xs flex items-center justify-center cursor-pointer hover:scale-[1.04] transition`}
            >
              {userPhotoUrl && !avatarFailed ? (
                <img
                  src={userPhotoUrl}
                  alt={userName}
                  className="w-full h-full object-cover"
                  onError={() => setAvatarFailed(true)}
                />
              ) : (
                <scopeMeta.icon className={large ? 'w-5 h-5 text-indigo-600' : 'w-3.5 h-3.5 text-indigo-600'} />
              )}
            </button>
          </div>

          {/* Exact Flutter Announcement Banner Ratio (1200 / 520) */}
          <button
            type="button"
            onClick={() => openRoute('Announcements', '/announcements')}
            title="Open Announcements"
            className={`shrink-0 w-full aspect-[1200/520] ${large ? 'rounded-2xl' : 'rounded-xl'} overflow-hidden shadow-md shadow-indigo-900/15 relative cursor-pointer hover:opacity-95 transition text-left`}
          >
            {bannerImageUrl && !bannerFailed ? (
              <img
                src={bannerImageUrl}
                alt={bannerTitle}
                className="w-full h-full object-cover"
                onError={() => setBannerFailed(true)}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-[#0A1638] via-[#3730A3] to-[#7C3AED] px-2.5 flex items-center justify-between text-white">
                <div className="min-w-0 pr-2">
                  <div className={`${large ? 'text-[7px]' : 'text-[5.5px]'} font-extrabold uppercase tracking-wider text-amber-300`}>
                    Latest Announcement
                  </div>
                  <div className={`${large ? 'text-[11px]' : 'text-[8px]'} font-black leading-tight line-clamp-2`}>
                    {bannerTitle || 'Live School Banner & Notices'}
                  </div>
                </div>
                <Megaphone className={large ? 'w-6 h-6 text-amber-300 shrink-0' : 'w-4 h-4 text-amber-300 shrink-0'} />
              </div>
            )}
          </button>

          {/* Section Title */}
          <div className={`shrink-0 ${large ? 'text-[12.5px] pt-0.5' : 'text-[8.5px]'} font-black text-slate-900 px-0.5 flex items-center justify-between leading-tight`}>
            <span>{scopeMeta.sectionTitle}</span>
            <span className={`${large ? 'text-[7.5px]' : 'text-[5.5px]'} font-bold text-indigo-600/80`}>
              {previewModules.length}/9 tiles
            </span>
          </div>

          {/* Exact Flutter Airy 3x3 Icon Grid — Click ANY icon to operate live inside phone */}
          <div className={`flex-1 min-h-0 grid grid-cols-3 grid-rows-3 ${large ? 'gap-1.5' : 'gap-1'}`}>
            {previewModules.map((mod) => {
              const resolved = mod.customIconUrl
                ? getPhotoUrl(mod.customIconUrl) || mod.customIconUrl
                : resolveDefaultAppIcon(mod.image);
              const ModIcon = getModuleVisualIcon(mod.slug);
              const accent = getModuleAccentColor(mod.slug);

              return (
                <div
                  key={`phone-${mod.slug}`}
                  className="w-full h-full min-h-0 flex items-center justify-center"
                >
                  <button
                    type="button"
                    onClick={() => {
                      const route = getModuleWebRoute(mod.slug);
                      openRoute(mod.label, route, undefined, getNativeMobileView(mod.slug, route));
                    }}
                    title={`Open ${mod.label} inside phone`}
                    className={`relative h-[86%] max-w-[86%] aspect-square ${large ? 'rounded-[16px]' : 'rounded-[11px]'} bg-white overflow-hidden flex items-center justify-center transition-transform hover:scale-[1.06] active:scale-[0.95] cursor-pointer outline-none focus:outline-none`}
                    style={{
                      border: `${large ? '2px' : '1.5px'} solid ${accent}70`,
                      boxShadow: `0 ${large ? '4px 10px' : '2px 6px'} ${accent}24`,
                    }}
                  >
                    {resolved ? (
                      <SmartIconImage
                        src={resolved}
                        alt={mod.label}
                        fallbackIcon={ModIcon}
                        fallbackColor={accent}
                        className="w-full h-full object-cover"
                        iconClassName={large ? 'w-5 h-5' : 'w-3.5 h-3.5'}
                      />
                    ) : (
                      <div
                        className={`w-full h-full p-0.5 flex flex-col items-center justify-center text-center ${mod.bg || ''}`}
                      >
                        <ModIcon
                          className={large ? 'w-5 h-5 mb-0.5' : 'w-3.5 h-3.5 mb-0.5'}
                          style={{ color: accent }}
                        />
                        <span className={`${large ? 'text-[7.5px]' : 'text-[5.2px]'} font-extrabold text-slate-800 leading-tight line-clamp-2`}>
                          {mod.label}
                        </span>
                      </div>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Exact Role-Specific Bottom Navigation Bar — Always interactive! */}
      <div className={`shrink-0 bg-white border-t border-slate-200 ${large ? 'px-3 py-1.5' : 'px-2.5 py-1'} flex items-center justify-around shadow-[0_-3px_10px_rgba(15,23,42,0.05)]`}>
        {scopeMeta.navTabs.map((tab) => {
          const TabIcon = tab.icon;
          const isHome = tab.label.toLowerCase() === 'home';
          const isSelected = isHome ? !activeView : activeView?.tabLabel === tab.label;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => {
                const route = getNavTabRoute(tab.label);
                if (!route) {
                  setHistory([]);
                } else {
                  openRoute(
                    tab.label,
                    route,
                    tab.label,
                    route === '__MORE__' ? undefined : getNativeMobileView(tab.label, route),
                    true
                  );
                }
              }}
              className="flex flex-col items-center gap-[1px] min-w-0 flex-1 cursor-pointer hover:opacity-85 transition outline-none focus:outline-none focus-visible:outline-none border-0 bg-transparent p-0"
            >
              <div
                className={`${large ? 'px-2.5 py-0.5 rounded-xl' : 'px-1.5 py-[2px] rounded-lg'} ${
                  isSelected ? 'bg-[#6366F1] text-white' : 'text-slate-500'
                }`}
              >
                <TabIcon className={large ? 'w-4 h-4' : 'w-2.5 h-2.5'} />
              </div>
              <span
                className={`${large ? 'text-[7.5px]' : 'text-[5.5px]'} font-bold truncate leading-tight ${
                  isSelected ? 'text-[#6366F1]' : 'text-slate-500'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Android Gesture Bar */}
      <div className="shrink-0 bg-white pb-1 pt-0.5 flex items-center justify-center">
        <span className={`${large ? 'w-[72px] h-[3px]' : 'w-12 h-[2px]'} rounded-full bg-slate-300`} />
      </div>
    </div>
  );
};

export const AppModuleIconsPage: React.FC = () => {
  const { user } = useAuth();
  const tenantScope = user?.tenant?.id || user?.tenant?.schoolCode || 'primary';

  const [activeScope, setActiveScope] = useState<AppModuleScope>('super_admin');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // @dnd-kit sensors — distance: 5 lets inputs & buttons click cleanly without dragging
  const dndSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Global Ctrl+K / Cmd+K opens Studio Command Palette (cmdk)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  const [selected, setSelected] = useState<AppModuleItem[]>(() =>
    APP_MODULE_DEFAULTS.super_admin.map((m) => ({ ...m }))
  );
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [uploadingSlug, setUploadingSlug] = useState<string | null>(null);
  const [dragOverSlug, setDragOverSlug] = useState<string | null>(null);

  // Real branding + live banner for pixel-accurate mobile preview
  const [schoolName, setSchoolName] = useState('JY SCHOOL');
  const [schoolTagline, setSchoolTagline] = useState('SRI VENKATESWARA');
  const [schoolLogoUrl, setSchoolLogoUrl] = useState('');
  const [bannerImageUrl, setBannerImageUrl] = useState('');
  const [bannerTitle, setBannerTitle] = useState('');

  const selectedRef = useRef<AppModuleItem[]>(selected);
  selectedRef.current = selected;

  const uploadTargetSlugRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Fetch real school branding & latest announcement banner once
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [settingsRes, annRes] = await Promise.allSettled([
          api.get('/api/settings'),
          api.get('/api/announcements?limit=10'),
        ]);
        if (!active) return;

        if (settingsRes.status === 'fulfilled') {
          const s = (settingsRes.value as any)?.data?.data || (settingsRes.value as any)?.data || {};
          const shortName = s.schoolShortName || s.schoolName || user?.tenant?.schoolName;
          if (shortName) setSchoolName(String(shortName).toUpperCase());
          if (s.tagline || s.schoolTagline || user?.tenant?.tagline) {
            setSchoolTagline(String(s.tagline || s.schoolTagline || user?.tenant?.tagline).toUpperCase());
          }
          const logo = s.logoUrl || s.schoolLogo || user?.tenant?.logoUrl;
          if (logo) setSchoolLogoUrl(getPhotoUrl(logo) || logo);
        }

        if (annRes.status === 'fulfilled') {
          const raw = (annRes.value as any)?.data?.data || (annRes.value as any)?.data;
          const list: any[] = Array.isArray(raw)
            ? raw
            : Array.isArray(raw?.items)
              ? raw.items
              : Array.isArray(raw?.announcements)
                ? raw.announcements
                : [];
          const now = Date.now();
          let foundImg = '';
          let foundTitle = '';
          for (const a of list) {
            if (!a || a.status === 'DRAFT' || a.status === 'SCHEDULED') continue;
            if (a.expiresAt && new Date(a.expiresAt).getTime() < now) continue;
            if (!foundTitle && a.title) foundTitle = String(a.title);
            const primary = a.imageUrl || a.image || a.posterUrl || a.bannerUrl || a.attachmentUrl || '';
            const candidates: string[] = [];
            if (typeof primary === 'string' && primary.trim()) candidates.push(primary.trim());
            if (Array.isArray(a.attachments)) {
              for (const att of a.attachments) {
                if (typeof att === 'string' && att.trim() && !att.toLowerCase().endsWith('.pdf')) {
                  candidates.push(att.trim());
                }
              }
            }
            const firstImg = candidates.find((c) => !c.includes('youtu'));
            if (firstImg) {
              foundImg = getPhotoUrl(firstImg) || firstImg;
              foundTitle = String(a.title || foundTitle);
              break;
            }
          }
          if (foundImg) setBannerImageUrl(foundImg);
          if (foundTitle) setBannerTitle(foundTitle);
        }
      } catch {
        // Preview gracefully uses defaults
      }
    })();
    return () => { active = false; };
  }, [tenantScope, user]);

  useEffect(() => {
    let active = true;
    setSearch('');
    setCategoryFilter('ALL');
    setDirty(false);
    (async () => {
      try {
        setLoading(true);
        const res: any = await api.get(`/api/settings/app-modules?scope=${activeScope}`);
        if (!active) return;
        const list = res?.data?.modules;
        if (Array.isArray(list) && list.length > 0) {
          setSelected(list.map((m: AppModuleItem) => ({ ...m })));
        } else {
          setSelected(APP_MODULE_DEFAULTS[activeScope].map((m) => ({ ...m })));
        }
      } catch {
        if (active) {
          setSelected(APP_MODULE_DEFAULTS[activeScope].map((m) => ({ ...m })));
          toast.error('Failed to load saved modules — showing defaults');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [activeScope, tenantScope]);

  const catalog = APP_MODULE_CATALOG[activeScope];

  const categories = useMemo(() => {
    const set = new Set<string>();
    catalog.forEach((m) => set.add(m.category));
    return ['ALL', ...Array.from(set)];
  }, [catalog]);

  const selectedSlugSet = useMemo(() => new Set(selected.map((s) => s.slug)), [selected]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.label} ${item.slug} ${item.category} ${item.subtitle || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catalog, search, categoryFilter]);

  const markAndSet = (updater: (prev: AppModuleItem[]) => AppModuleItem[]) => {
    setDirty(true);
    setSelected(updater);
  };

  const toggleModule = (item: AppModuleItem) => {
    if (selectedSlugSet.has(item.slug)) {
      if (selected.length <= 1) {
        toast.error('At least 1 icon must stay pinned');
        return;
      }
      markAndSet((prev) => prev.filter((p) => p.slug !== item.slug));
    } else {
      if (selected.length >= 9) {
        toast('Tip: Home screen fits 9 icons cleanly on one screen (3×3)', { icon: '📱' });
      }
      markAndSet((prev) => [...prev, { ...item }]);
    }
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= selected.length) return;
    markAndSet((prev) => {
      const copy = [...prev];
      [copy[index], copy[nextIdx]] = [copy[nextIdx], copy[index]];
      return copy;
    });
  };

  const updateSelectedItem = (slug: string, patch: Partial<AppModuleItem>) => {
    markAndSet((prev) => prev.map((m) => (m.slug === slug ? { ...m, ...patch } : m)));
  };

  const uploadIconFileForSlug = async (rawFile: File, targetSlug: string) => {
    if (!rawFile.type.startsWith('image/')) {
      toast.error('Please select a PNG, JPG, or WebP image file');
      return;
    }
    try {
      setUploadingSlug(targetSlug);
      const optimizedFile = await compressImageToWebp(rawFile, 512, 512, 0.9, 'app-icon');
      const fd = new FormData();
      fd.append('file', optimizedFile);
      const res: any = await api.post('/api/uploads/document', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res?.data?.url || res?.url || '';
      if (!url) throw new Error('No uploaded icon URL returned');

      const nextSelected = selectedRef.current.map((m) =>
        m.slug === targetSlug ? { ...m, customIconUrl: url } : m
      );
      selectedRef.current = nextSelected;
      setSelected(nextSelected);

      try {
        await api.put('/api/settings/app-modules', { scope: activeScope, modules: nextSelected });
        setDirty(false);
        toast.success('Icon uploaded & synced live to mobile apps!');
      } catch {
        setDirty(true);
        toast('Icon uploaded. Click "Save Changes" to apply.');
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to upload icon');
    } finally {
      setUploadingSlug(null);
      uploadTargetSlugRef.current = null;
    }
  };

  const triggerUploadIcon = (slug: string) => {
    uploadTargetSlugRef.current = slug;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    const targetSlug = uploadTargetSlugRef.current;
    if (!rawFile || !targetSlug) return;
    await uploadIconFileForSlug(rawFile, targetSlug);
  };

  const handleSave = async () => {
    if (selected.length === 0) {
      toast.error('Please keep at least 1 icon selected');
      return;
    }
    try {
      setSaving(true);
      await api.put('/api/settings/app-modules', { scope: activeScope, modules: selected });
      setDirty(false);
      toast.success(`${APP_MODULE_SCOPE_LABELS[activeScope]} saved! Live on mobile apps.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save app modules');
    } finally {
      setSaving(false);
    }
  };

  const handleResetToDefault = async () => {
    try {
      setResetting(true);
      await api.delete(`/api/settings/app-modules?scope=${activeScope}`);
      setSelected(APP_MODULE_DEFAULTS[activeScope].map((m) => ({ ...m })));
      setDirty(false);
      setResetDialogOpen(false);
      toast.success(`${APP_MODULE_SCOPE_LABELS[activeScope]} reset to defaults!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to reset app modules');
    } finally {
      setResetting(false);
    }
  };

  const handlePinnedDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = selected.findIndex((m) => m.slug === active.id);
    const newIdx = selected.findIndex((m) => m.slug === over.id);
    if (oldIdx === -1 || newIdx === -1) return;
    markAndSet((prev) => arrayMove(prev, oldIdx, newIdx));
    toast.info('Icon order updated — click Save Changes to publish');
  };

  const customIconCount = useMemo(
    () => selected.filter((m) => Boolean(m.customIconUrl && m.customIconUrl.trim())).length,
    [selected]
  );

  const activeScopeMeta = SCOPES.find((s) => s.id === activeScope)!;
  const userName = user?.name || 'Administrator';
  const userPhotoUrl = getPhotoUrl((user as any)?.photoUrl || (user as any)?.avatar) || '';

  return (
    <Tooltip.Provider delayDuration={200}>
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#F1F5F9] text-slate-800 lg:overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChosen}
      />

      <PageHeader
        title="App Module Icon Studio"
        icon={<Smartphone className="w-5 h-5" />}
        showDesktopSidebarToggle
        action={
          <div className="flex flex-wrap items-center gap-2">
            {dirty && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-100 text-[11px] font-bold tracking-wide">
                <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse" />
                Unsaved Changes
              </span>
            )}
            <StudioTooltip label="Restore default icons for this app" side="bottom">
              <button
                type="button"
                disabled={resetting || saving}
                onClick={() => setResetDialogOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-rose-500/85 text-white border border-white/25 text-xs font-bold cursor-pointer disabled:opacity-50 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{resetting ? 'Resetting...' : 'Reset Default'}</span>
              </button>
            </StudioTooltip>
            <button
              type="button"
              disabled={saving || resetting}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-900/25 cursor-pointer disabled:opacity-60 transition"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        }
      />

      {/* 2-Panel Full-Width Studio Body: Left (7 Apps + Library + Editor) | Right (Full-Height Big Live Phone) */}
      <div className="flex-1 min-h-0 p-3 sm:p-3.5 flex flex-col xl:flex-row gap-3.5 lg:overflow-hidden bg-[#EEF2F7]">
        {/* LEFT WORKSPACE */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-3 lg:overflow-hidden">
          {/* All 7 Apps Clean Segmented Bar — Framer Motion gliding active pill! */}
          <div className="shrink-0 bg-white rounded-2xl border border-slate-200/90 p-2 shadow-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {SCOPES.map((sc) => {
                const Icon = sc.icon;
                const isActive = activeScope === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setActiveScope(sc.id)}
                    className={`relative group flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer min-w-0 outline-none overflow-hidden ${
                      isActive
                        ? 'border-[#0E2666] text-white'
                        : 'bg-[#F8FAFC] border-slate-200/80 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="studio-active-scope-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-gradient-to-r from-[#0A1638] to-[#1E3A8A] shadow-md shadow-indigo-900/20"
                      />
                    )}
                    <div
                      className={`relative z-10 w-[30px] h-[30px] rounded-lg flex items-center justify-center shrink-0 transition ${
                        isActive
                          ? `bg-gradient-to-br ${sc.accent} text-white shadow-xs`
                          : 'bg-white border border-slate-200 text-slate-600 group-hover:text-indigo-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="relative z-10 min-w-0 flex-1 leading-tight">
                      <div className="text-[11.5px] font-black whitespace-nowrap truncate">{sc.shortLabel}</div>
                      <div className={`text-[9px] font-semibold truncate ${isActive ? 'text-amber-300' : 'text-slate-400'}`}>
                        {isActive ? (
                          <>
                            <AnimatedNumber value={selected.length} /> pinned
                          </>
                        ) : (
                          sc.desc.split(' ')[0]
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center bg-white rounded-2xl border border-slate-200 shadow-sm">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <motion.div
              key={activeScope}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:overflow-hidden"
            >
              {/* COLUMN 1 — MODULE LIBRARY */}
              <div className="lg:col-span-4 flex flex-col min-h-[380px] lg:min-h-0 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="p-2.5 border-b border-slate-200 bg-gradient-to-b from-white to-[#F8FAFC] space-y-2 shrink-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <LayoutGrid className="w-3.5 h-3.5 text-indigo-600" />
                      Module Library
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                      <AnimatedNumber value={filteredCatalog.length} /> items
                    </span>
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search module..."
                      className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-[11.5px] font-semibold text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                    {categories.map((cat) => {
                      const activeCat = categoryFilter === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategoryFilter(cat)}
                          className={`relative px-2 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap cursor-pointer border transition ${
                            activeCat
                              ? 'text-white border-[#0E2666]'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                          }`}
                        >
                          {activeCat && (
                            <motion.span
                              layoutId="studio-active-cat-pill"
                              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-[#0E2666]"
                            />
                          )}
                          <span className="relative z-10">{cat === 'ALL' ? 'All' : cat}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-1.5 bg-[#F8FAFC]/60">
                  {filteredCatalog.map((item) => {
                    const pinIdx = selected.findIndex((s) => s.slug === item.slug);
                    const isPinned = pinIdx !== -1;
                    const ModIcon = getModuleVisualIcon(item.slug);
                    const accent = getModuleAccentColor(item.slug);
                    const defaultImg = !item.customIconUrl && item.image ? resolveDefaultAppIcon(item.image) : '';
                    return (
                      <motion.button
                        key={item.slug}
                        type="button"
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => toggleModule(item)}
                        className={`w-full text-left p-2 rounded-xl border transition-colors flex items-center gap-2.5 cursor-pointer outline-none ${
                          isPinned
                            ? 'bg-indigo-50/75 border-indigo-400 shadow-xs'
                            : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-xs'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-lg border overflow-hidden flex items-center justify-center shrink-0 bg-white ${
                            defaultImg ? 'border-slate-200' : item.bg
                          }`}
                        >
                          <SmartIconImage
                            src={defaultImg}
                            alt={item.label}
                            fallbackIcon={ModIcon}
                            fallbackColor={accent}
                            className="w-full h-full object-cover"
                            iconClassName="w-4 h-4"
                          />
                        </div>
                        <div className="flex-1 min-w-0 leading-tight">
                          <div className="text-[11.5px] font-black text-slate-900 truncate">{item.label}</div>
                          <div className="text-[9.5px] font-semibold text-slate-500 truncate">
                            {item.subtitle || item.category}
                          </div>
                        </div>
                        {isPinned ? (
                          <span className="px-1.5 h-6 rounded-lg bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center gap-0.5 shrink-0">
                            #{pinIdx + 1}
                          </span>
                        ) : (
                          <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                            <Plus className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* COLUMN 2 — CLEAN 3×3 VISUAL DND-KIT STUDIO GRID */}
              <div className="lg:col-span-8 flex flex-col min-h-[420px] lg:min-h-0 bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200/80 bg-gradient-to-b from-white to-[#F8FAFC] flex items-center justify-between gap-2 shrink-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-xs font-extrabold tracking-tight text-slate-900 truncate">
                        {activeScopeMeta.label} Home Grid
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-bold ds-tabular shrink-0">
                        <AnimatedNumber value={selected.length} /> / 9 pinned
                      </span>
                      {customIconCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold ds-tabular shrink-0">
                          <AnimatedNumber value={customIconCount} /> custom
                        </span>
                      )}
                    </div>
                    <p className="text-[10.5px] text-slate-500 font-medium truncate mt-0.5">
                      Drag tiles to rearrange 3×3 mobile layout • Click or drop PNG/WebP to upload
                    </p>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-3.5 ds-dot-grid">
                  <DndContext
                    sensors={dndSensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handlePinnedDragEnd}
                  >
                    <SortableContext
                      items={selected.map((m) => m.slug)}
                      strategy={rectSortingStrategy}
                    >
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {selected.map((mod, idx) => {
                          const resolved = mod.customIconUrl
                            ? getPhotoUrl(mod.customIconUrl) || mod.customIconUrl
                            : resolveDefaultAppIcon(mod.image);
                          const ModIcon = getModuleVisualIcon(mod.slug);
                          const accent = getModuleAccentColor(mod.slug);
                          return (
                            <SortablePinnedCard
                              key={mod.slug}
                              mod={mod}
                              idx={idx}
                              isUploading={uploadingSlug === mod.slug}
                              isDragOver={dragOverSlug === mod.slug}
                              hasImage={Boolean(resolved)}
                              renderThumbnail={() => (
                                <SmartIconImage
                                  src={resolved}
                                  alt={mod.label}
                                  fallbackIcon={ModIcon}
                                  fallbackColor={accent}
                                  className="w-full h-full object-cover"
                                  iconClassName="w-6 h-6"
                                />
                              )}
                              onDragOver={(e) => {
                                e.preventDefault();
                                setDragOverSlug(mod.slug);
                              }}
                              onDragLeave={() => setDragOverSlug((cur) => (cur === mod.slug ? null : cur))}
                              onDrop={async (e) => {
                                e.preventDefault();
                                setDragOverSlug(null);
                                const file = e.dataTransfer?.files?.[0];
                                if (file) await uploadIconFileForSlug(file, mod.slug);
                              }}
                              onTriggerUpload={() => triggerUploadIcon(mod.slug)}
                              onUpdate={(patch) => updateSelectedItem(mod.slug, patch)}
                              onRemove={() => toggleModule(mod)}
                            />
                          );
                        })}
                      </div>
                    </SortableContext>
                  </DndContext>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* RIGHT FULL-HEIGHT BIG MOBILE SHOWCASE (Matches exact user red box!) */}
        <div
          className="xl:w-[348px] 2xl:w-[388px] shrink-0 min-h-[540px] xl:min-h-0 flex flex-col items-center rounded-2xl border border-indigo-200/80 shadow-sm p-3 overflow-hidden relative"
          style={{
            backgroundColor: '#F6F8FD',
            backgroundImage: 'radial-gradient(rgba(99,102,241,0.12) 1px, transparent 1px)',
            backgroundSize: '16px 16px',
          }}
        >
          <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-indigo-400/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 shrink-0 w-full flex items-center justify-between mb-2 px-0.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 border border-indigo-100 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-800">
                Live Preview
              </span>
              <span className="text-[9px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                12s Sync
              </span>
            </div>
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-indigo-400 text-[10px] font-extrabold text-indigo-700 cursor-pointer shadow-xs transition"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Zoom</span>
            </button>
          </div>

          <div className="relative z-10 flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
            <RealPhoneMockup
              scopeMeta={activeScopeMeta}
              modules={selected}
              schoolName={schoolName}
              schoolTagline={schoolTagline}
              schoolLogoUrl={schoolLogoUrl}
              userName={userName}
              userPhotoUrl={userPhotoUrl}
              bannerImageUrl={bannerImageUrl}
              bannerTitle={bannerTitle}
            />
          </div>

          <div className="relative z-10 shrink-0 mt-2 w-full flex items-center justify-center">
            {selected.length > 9 ? (
              <p className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-3 py-0.5 text-center shadow-xs">
                Showing first 9 of {selected.length} icons on Home
              </p>
            ) : (
              <span className="text-[9.5px] font-bold text-slate-500 bg-white/85 border border-slate-200/80 rounded-full px-3 py-0.5">
                {activeScopeMeta.label} • Tap any icon to test live
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Full-Size Zoom Phone Preview Modal — Framer Motion spring transition */}
      <AnimatePresence>
        {zoomOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setZoomOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="relative flex flex-col items-center max-h-[96vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full max-w-[340px] flex items-center justify-between mb-3 text-white">
                <div className="text-sm font-black">{activeScopeMeta.label} — Full Mobile View</div>
                <button
                  type="button"
                  onClick={() => setZoomOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <RealPhoneMockup
                scopeMeta={activeScopeMeta}
                modules={selected}
                schoolName={schoolName}
                schoolTagline={schoolTagline}
                schoolLogoUrl={schoolLogoUrl}
                userName={userName}
                userPhotoUrl={userPhotoUrl}
                bannerImageUrl={bannerImageUrl}
                bannerTitle={bannerTitle}
                large
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Radix AlertDialog — Branded Reset Confirmation */}
      <StudioConfirmDialog
        open={resetDialogOpen}
        onOpenChange={setResetDialogOpen}
        title={`Reset ${APP_MODULE_SCOPE_LABELS[activeScope]}?`}
        description="This will remove all custom icons, labels, and ordering for this app and restore the default icons immediately on mobile apps."
        confirmLabel="Reset Defaults"
        busy={resetting}
        onConfirm={handleResetToDefault}
      />

      {/* cmdk Command Palette — Ctrl+K Quick Jump */}
      <StudioCommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        scopes={SCOPES}
        activeScope={activeScope}
        onSelectScope={setActiveScope}
        catalog={catalog}
        pinnedSlugs={selectedSlugSet}
        onToggleModule={toggleModule}
      />
    </div>
    </Tooltip.Provider>
  );
};

export default AppModuleIconsPage;
