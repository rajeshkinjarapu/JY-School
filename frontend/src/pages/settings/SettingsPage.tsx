import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import {
  Trash2,
  Shield,
  ShieldCheck,
  Save,
  Settings as SettingsIcon,
  Users,
  School,
  CalendarDays,
  Globe,
  Phone,
  Mail,
  MapPin,
  Award,
  CheckCircle2,
  CreditCard,
  RefreshCw,
  Image as ImageIcon,
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Smartphone,
  LayoutGrid,
  AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { DeleteRecordsTab } from './DeleteRecordsTab';
import { PaymentSettingsTab } from './PaymentSettingsTab';
import { UserManagementTab } from './UserManagementTab';
import { RoleManagementTab } from './RoleManagementTab';
import { PermissionManagementTab } from './PermissionManagementTab';
import { SCHOOL_NAME } from '../../config/branding';

type SettingsSection =
  | 'branding'
  | 'users'
  | 'roles'
  | 'permissions'
  | 'payments'
  | 'danger';

const SECTION_META: Record<SettingsSection, { title: string; subtitle: string; icon: React.ReactNode }> = {
  branding: {
    title: 'Branding & Session',
    subtitle: 'School identity, contact details, session year, logo & signatures',
    icon: <School className="w-5 h-5" />,
  },
  users: {
    title: 'User Management',
    subtitle: 'Manage staff, teachers & students accounts, passwords and app status',
    icon: <Users className="w-5 h-5" />,
  },
  roles: {
    title: 'Role Management',
    subtitle: 'System roles overview with live user counts and access summaries',
    icon: <Shield className="w-5 h-5" />,
  },
  permissions: {
    title: 'Permission Management',
    subtitle: 'Control Web ERP module access (RBAC) and Mobile App layout',
    icon: <ShieldCheck className="w-5 h-5" />,
  },
  payments: {
    title: 'Payment & Bank Setup',
    subtitle: 'Bank account, IFSC, UPI ID and fee payment QR code configuration',
    icon: <CreditCard className="w-5 h-5" />,
  },
  danger: {
    title: 'Danger Zone',
    subtitle: 'Permanent cleanup of classes, students and teacher records',
    icon: <Trash2 className="w-5 h-5" />,
  },
};

const normalizeSectionParam = (raw: string | null): SettingsSection | null => {
  if (!raw) return null;
  const val = raw.toLowerCase();
  if (val === 'system' || val === 'branding') return 'branding';
  if (val === 'users') return 'users';
  if (val === 'roles') return 'roles';
  if (val === 'permissions') return 'permissions';
  if (val === 'payments') return 'payments';
  if (val === 'delete' || val === 'danger') return 'danger';
  return null;
};

interface HubCardDef {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  gradient: string;
  badge?: string | null;
  badgeTone?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate';
  isDanger?: boolean;
  isExternal?: boolean;
  internalSection?: SettingsSection;
  route?: string;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection = normalizeSectionParam(
    searchParams.get('section') || searchParams.get('tab')
  );

  const [loadingSettings, setLoadingSettings] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Cross-view context states
  const [userRoleJump, setUserRoleJump] = useState('');
  const [permSubTab, setPermSubTab] = useState<'web' | 'mobile'>('web');
  const [permHighlightRole, setPermHighlightRole] = useState('');
  const [totalUsers, setTotalUsers] = useState(0);

  const { setDynamicTitle } =
    (useOutletContext() as { setDynamicTitle?: (title: string) => void }) || {};

  const openSection = (section: SettingsSection) => {
    const next = new URLSearchParams();
    next.set('section', section);
    setSearchParams(next);
  };

  const goBackToHub = () => {
    setUserRoleJump('');
    setPermHighlightRole('');
    setSearchParams(new URLSearchParams());
  };

  useEffect(() => {
    if (setDynamicTitle) {
      setDynamicTitle(
        activeSection ? SECTION_META[activeSection].title : 'Settings & Administration'
      );
    }
  }, [activeSection, setDynamicTitle]);

  // System & Branding Settings States
  const [schoolName, setSchoolName] = useState('');
  const [schoolSubtitle, setSchoolSubtitle] = useState('(IIT-JEE / NEET Foundation – Olympiads)');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [realWebsite, setRealWebsite] = useState('');
  const [currentYear, setCurrentYear] = useState('2026-2027');
  const [academicYearsList, setAcademicYearsList] = useState<string[]>([
    '2024-2025',
    '2025-2026',
    '2026-2027',
    '2027-2028',
    '2028-2029',
  ]);
  const [logoUrl, setLogoUrl] = useState('');
  const [principalSignatureUrl, setPrincipalSignatureUrl] = useState('');
  const [teacherSignatureUrl, setTeacherSignatureUrl] = useState('');
  const [hasPaymentConfig, setHasPaymentConfig] = useState(false);

  // Exam & Admit Card Policy States (preserved so PUT /api/settings never overwrites them)
  const [examGradingSystem, setExamGradingSystem] = useState('PERCENTAGE');
  const [examPassMarks, setExamPassMarks] = useState<number>(35);
  const [examGraceMarks, setExamGraceMarks] = useState<number>(5);
  const [examDefaultTiming, setExamDefaultTiming] = useState('09:30 AM - 12:30 PM');
  const [examAutoPublish, setExamAutoPublish] = useState(false);
  const [examSendSms, setExamSendSms] = useState(true);
  const [examShowRank, setExamShowRank] = useState(true);
  const [examStrictModeration, setExamStrictModeration] = useState(false);
  const [examShowGradesOnAdmitCard, setExamShowGradesOnAdmitCard] = useState(false);
  const [examShowStudentPhoto, setExamShowStudentPhoto] = useState(true);
  const [examAdmitCardInstructions, setExamAdmitCardInstructions] = useState('');

  const fetchSettings = async () => {
    try {
      const [settingsRes, yearsRes]: any[] = await Promise.all([
        api.get('/api/settings'),
        api.get('/api/settings/academic-years').catch(() => ({ data: [] })),
      ]);

      const settings = settingsRes.data;
      if (settings) {
        setSchoolName(settings.schoolName || '');
        setSchoolSubtitle(settings.schoolSubtitle || '(IIT-JEE / NEET Foundation – Olympiads)');
        setAddress(settings.address || '');
        setPhone(settings.phone || '');
        setEmail(settings.email || '');
        const rawWeb =
          settings.realWebsite ||
          (settings.website && !String(settings.website).startsWith('{') ? settings.website : '');
        setRealWebsite(rawWeb || '');
        setCurrentYear(settings.currentYear || '2026-2027');
        setLogoUrl(settings.logoUrl || '');
        setPrincipalSignatureUrl(settings.principalSignatureUrl || '');
        setTeacherSignatureUrl(settings.teacherSignatureUrl || '');
        setHasPaymentConfig(Boolean(settings.upiId || settings.bankAccountNumber || settings.bankName));

        setExamGradingSystem(settings.examGradingSystem || 'PERCENTAGE');
        setExamPassMarks(Number(settings.examPassMarks ?? 35));
        setExamGraceMarks(Number(settings.examGraceMarks ?? 5));
        setExamDefaultTiming(settings.examDefaultTiming || '09:30 AM - 12:30 PM');
        setExamAutoPublish(Boolean(settings.examAutoPublish));
        setExamSendSms(settings.examSendSms !== undefined ? Boolean(settings.examSendSms) : true);
        setExamShowRank(settings.examShowRank !== undefined ? Boolean(settings.examShowRank) : true);
        setExamStrictModeration(Boolean(settings.examStrictModeration));
        setExamShowGradesOnAdmitCard(Boolean(settings.examShowGradesOnAdmitCard));
        setExamShowStudentPhoto(
          settings.examShowStudentPhoto !== undefined ? Boolean(settings.examShowStudentPhoto) : true
        );
        setExamAdmitCardInstructions(settings.examAdmitCardInstructions || '');
      }

      const dbYears = Array.isArray(yearsRes?.data)
        ? yearsRes.data
        : yearsRes?.data?.data || [];
      const combined = Array.from(
        new Set(
          [
            '2024-2025',
            '2025-2026',
            '2026-2027',
            '2027-2028',
            '2028-2029',
            ...(Array.isArray(dbYears) ? dbYears : []),
            settings?.currentYear,
          ].filter(Boolean)
        )
      ).sort();
      setAcademicYearsList(combined as string[]);
    } catch {
      toast.error('Failed to load system settings');
    } finally {
      setLoadingSettings(false);
    }
  };

  const fetchUserCount = async () => {
    try {
      const res: any = await api.get('/api/users', { params: { page: 1, limit: 1 } });
      setTotalUsers(res.data?.meta?.total || 0);
    } catch {}
  };

  useEffect(() => {
    fetchSettings();
    fetchUserCount();
  }, []);

  const buildSettingsPayload = () => ({
    schoolName,
    schoolSubtitle,
    address,
    phone,
    email,
    website: realWebsite,
    currentYear,
    logoUrl,
    principalSignatureUrl,
    teacherSignatureUrl,
    examGradingSystem,
    examPassMarks,
    examGraceMarks,
    examDefaultTiming,
    examAutoPublish,
    examSendSms,
    examShowRank,
    examStrictModeration,
    examShowGradesOnAdmitCard,
    examShowStudentPhoto,
    examAdmitCardInstructions,
  });

  const handleSaveSettings = async (e: React.FormEvent, successMsg: string) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.put('/api/settings', buildSettingsPayload());
      toast.success(successMsg);
      fetchSettings();
    } catch (error: any) {
      toast.error(error?.message || 'Error updating settings');
    } finally {
      setIsSaving(false);
    }
  };

  const hubCards = useMemo<HubCardDef[]>(
    () => [
      {
        id: 'branding',
        title: 'Branding & Session',
        description: 'School name, academic year, address, phone, email, logo & signatures.',
        icon: <SettingsIcon className="w-6 h-6" />,
        gradient: 'from-indigo-600 via-violet-600 to-purple-600',
        badge: currentYear,
        badgeTone: 'indigo',
        internalSection: 'branding',
      },
      {
        id: 'users',
        title: 'User Management',
        description: 'Manage staff, teachers & students accounts, passwords, flags & PDF export.',
        icon: <Users className="w-6 h-6" />,
        gradient: 'from-sky-500 via-blue-600 to-indigo-600',
        badge: totalUsers ? `${totalUsers} Users` : null,
        badgeTone: 'indigo',
        internalSection: 'users',
      },
      {
        id: 'roles',
        title: 'Role Management',
        description: 'View all 9 system roles, live active counts & module access summaries.',
        icon: <Shield className="w-6 h-6" />,
        gradient: 'from-violet-600 via-purple-600 to-fuchsia-600',
        badge: '9 Roles',
        badgeTone: 'indigo',
        internalSection: 'roles',
      },
      {
        id: 'permissions',
        title: 'Permission Management',
        description: 'Configure Web ERP RBAC matrix (11 modules) and Mobile App layout rules.',
        icon: <ShieldCheck className="w-6 h-6" />,
        gradient: 'from-fuchsia-600 via-pink-600 to-rose-500',
        badge: 'RBAC + App',
        badgeTone: 'emerald',
        internalSection: 'permissions',
      },
      {
        id: 'payments',
        title: 'Payment & Bank Setup',
        description: 'Bank account, IFSC code, official UPI ID & fee payment QR code upload.',
        icon: <CreditCard className="w-6 h-6" />,
        gradient: 'from-emerald-500 via-teal-600 to-cyan-600',
        badge: hasPaymentConfig ? 'UPI Ready' : 'Pending',
        badgeTone: hasPaymentConfig ? 'emerald' : 'amber',
        internalSection: 'payments',
      },
      {
        id: 'website',
        title: 'Website Admin (CMS)',
        description: 'Manage public school website pages, banners, gallery & announcements.',
        icon: <Globe className="w-6 h-6" />,
        gradient: 'from-cyan-500 via-sky-600 to-blue-600',
        isExternal: true,
        route: '/settings/website',
      },
      {
        id: 'ui-controls',
        title: 'Dashboard Controls',
        description: 'Customize web dashboard module cards, visibility & interface toggles.',
        icon: <SlidersHorizontal className="w-6 h-6" />,
        gradient: 'from-amber-500 via-orange-500 to-red-500',
        isExternal: true,
        route: '/settings/ui-controls',
      },
      {
        id: 'app-icons',
        title: 'App Module Icons',
        description: 'Upload and manage custom icons displayed inside the mobile app grid.',
        icon: <LayoutGrid className="w-6 h-6" />,
        gradient: 'from-orange-500 via-amber-500 to-yellow-500',
        isExternal: true,
        route: '/settings/app-module-icons',
      },
      {
        id: 'app-installs',
        title: 'Mobile App Monitoring',
        description: 'Track mobile app installs, device models & recent login activity.',
        icon: <Smartphone className="w-6 h-6" />,
        gradient: 'from-teal-500 via-emerald-600 to-green-600',
        isExternal: true,
        route: '/app-installs',
      },
      {
        id: 'danger',
        title: 'Danger Zone',
        description: 'Permanently remove classes, students or teacher records with safety prompts.',
        icon: <Trash2 className="w-6 h-6" />,
        gradient: 'from-rose-600 via-red-600 to-orange-600',
        badge: 'Caution',
        badgeTone: 'rose',
        isDanger: true,
        internalSection: 'danger',
      },
    ],
    [currentYear, totalUsers, hasPaymentConfig]
  );

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return hubCards;
    return hubCards.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.badge || '').toLowerCase().includes(q)
    );
  }, [hubCards, searchQuery]);

  if (loadingSettings) return <LoadingSpinner size="lg" className="h-[50vh]" />;

  const activeMeta = activeSection ? SECTION_META[activeSection] : null;

  return (
    <div className="relative flex flex-col h-full min-h-0 bg-[#F5F7FF] text-slate-800 font-sans overflow-hidden">
      {/* Subtle Ambient Background */}
      <motion.div
        aria-hidden
        animate={{ x: [0, 36, 0], y: [0, 26, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-32 -left-32 w-[460px] h-[460px] rounded-full bg-indigo-400/20 blur-3xl"
      />
      <motion.div
        aria-hidden
        animate={{ x: [0, -36, 0], y: [0, 32, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute top-20 -right-32 w-[420px] h-[420px] rounded-full bg-fuchsia-400/15 blur-3xl"
      />
      <motion.div
        aria-hidden
        animate={{ x: [0, 28, 0], y: [0, -28, 0] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-40 left-1/3 w-[420px] h-[420px] rounded-full bg-amber-300/15 blur-3xl"
      />

      <PageHeader
        title={activeMeta ? activeMeta.title : 'Settings & Administration'}
        icon={activeMeta ? activeMeta.icon : <Shield className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            {activeSection && (
              <button
                type="button"
                onClick={goBackToHub}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold transition-all cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Settings</span>
              </button>
            )}
            <motion.button
              type="button"
              onClick={() => {
                fetchSettings();
                fetchUserCount();
                toast.success('Settings refreshed');
              }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95, rotate: -8 }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-xs font-extrabold shadow-sm cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </motion.button>
          </div>
        }
      />

      <div className="relative flex-1 min-h-0 flex flex-col p-3 sm:p-4 lg:p-5 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          {/* ── FLAT CARD HUB (HOME VIEW) ── */}
          {!activeSection ? (
            <motion.div
              key="settings-hub"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="flex-1 min-h-0 overflow-y-auto space-y-4 pb-4"
            >
              {/* Search Bar */}
              <div className="bg-white/85 backdrop-blur-xl rounded-2xl ring-1 ring-slate-200/70 shadow-sm p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-indigo-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search settings (users, roles, UPI, icons, danger...)"
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 ring-1 ring-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-500 px-1">
                  <span>{filteredCards.length} Modules</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-indigo-600">{currentYear}</span>
                </div>
              </div>

              {/* Flat Cards Grid (No Groups!) */}
              {filteredCards.length === 0 ? (
                <div className="bg-white/90 rounded-2xl ring-1 ring-slate-200 py-16 text-center">
                  <Search className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-500">
                    No settings matched "{searchQuery}"
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredCards.map((card, idx) => (
                    <motion.button
                      key={card.id}
                      type="button"
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, ease: EASE_OUT, delay: Math.min(idx * 0.03, 0.25) }}
                      whileHover={{ y: -4 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        if (card.isExternal && card.route) {
                          navigate(card.route);
                        } else if (card.internalSection) {
                          openSection(card.internalSection);
                        }
                      }}
                      className={`group text-left bg-white/95 backdrop-blur rounded-2xl ring-1 shadow-xs hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col cursor-pointer ${
                        card.isDanger
                          ? 'ring-rose-200/80 hover:ring-rose-400 hover:shadow-rose-500/15'
                          : 'ring-slate-200/80 hover:ring-indigo-300 hover:shadow-indigo-500/15'
                      }`}
                    >
                      <div className={`h-1.5 w-full bg-gradient-to-r ${card.gradient}`} />
                      <div className="p-5 flex-1 flex flex-col gap-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div
                            className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.gradient} text-white flex items-center justify-center shadow-md shrink-0 group-hover:scale-105 transition-transform duration-300`}
                          >
                            {card.icon}
                          </div>
                          {card.badge && (
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black ring-1 whitespace-nowrap ${
                                BADGE_TONES[card.badgeTone || 'indigo']
                              }`}
                            >
                              {card.isDanger && <AlertTriangle className="w-3 h-3" />}
                              {card.badge}
                            </span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3
                            className={`text-sm sm:text-[15px] font-black leading-snug transition-colors ${
                              card.isDanger
                                ? 'text-rose-700 group-hover:text-rose-800'
                                : 'text-slate-900 group-hover:text-indigo-700'
                            }`}
                          >
                            {card.title}
                          </h3>
                          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed line-clamp-2">
                            {card.description}
                          </p>
                        </div>

                        <div
                          className={`pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-extrabold ${
                            card.isDanger ? 'text-rose-600' : 'text-indigo-600'
                          }`}
                        >
                          <span>{card.isExternal ? 'Open Page' : 'Configure'}</span>
                          {card.isExternal ? (
                            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                          ) : (
                            <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                          )}
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            /* ── OPENED SECTION WORKSPACE ── */
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="flex-1 min-h-0 flex flex-col gap-3"
            >
              {/* Breadcrumb Bar */}
              <div className="shrink-0 bg-white/80 backdrop-blur rounded-2xl ring-1 ring-slate-200/70 px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={goBackToHub}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-600 hover:text-indigo-800 cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Settings</span>
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                  <span className="text-xs font-black text-slate-800 truncate">
                    {activeMeta?.title}
                  </span>
                </div>
                {activeMeta?.subtitle && (
                  <p className="hidden md:block text-[11px] font-semibold text-slate-500 truncate">
                    {activeMeta.subtitle}
                  </p>
                )}
              </div>

              {/* Dedicated Section Content */}
              <div className="flex-1 min-h-0">
                {activeSection === 'branding' && (
                  <form
                    onSubmit={(e) => handleSaveSettings(e, 'Branding & system settings saved!')}
                    className="h-full overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-start pb-2"
                  >
                    <motion.section
                      variants={cardVariants}
                      initial="hidden"
                      animate="show"
                      custom={0}
                      className="lg:col-span-8 flex flex-col bg-white/90 backdrop-blur rounded-2xl ring-1 ring-slate-200/70 shadow-sm overflow-hidden"
                    >
                      <CardHeader
                        gradient="from-indigo-600 via-violet-600 to-fuchsia-600"
                        icon={<School className="w-5 h-5" />}
                        title="School Identity & Academic Session"
                        subtitle="Appears across Report Cards, Admit Cards, Receipts & Certificates"
                        badge={currentYear}
                      />

                      <motion.div
                        variants={listVariants}
                        initial="hidden"
                        animate="show"
                        className="p-5 grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3.5 content-start"
                      >
                        <Field label="School Branding Name *" icon={<School />} color="text-indigo-500">
                          <input
                            type="text"
                            required
                            placeholder={`e.g. ${SCHOOL_NAME}`}
                            value={schoolName}
                            onChange={(e) => setSchoolName(e.target.value)}
                            className={inputCls}
                          />
                        </Field>

                        <Field label="Academic Tagline / Subtitle" icon={<Award />} color="text-fuchsia-500">
                          <input
                            type="text"
                            placeholder="e.g. (IIT-JEE / NEET Foundation – Olympiads)"
                            value={schoolSubtitle}
                            onChange={(e) => setSchoolSubtitle(e.target.value)}
                            className={inputCls}
                          />
                        </Field>

                        <Field label="Active Academic Session" icon={<CalendarDays />} color="text-amber-500">
                          <select
                            value={currentYear}
                            onChange={(e) => setCurrentYear(e.target.value)}
                            className={`${inputCls} cursor-pointer`}
                          >
                            {academicYearsList.map((yr) => (
                              <option key={yr} value={yr}>
                                {yr}
                              </option>
                            ))}
                          </select>
                        </Field>

                        <Field label="Official Website URL" icon={<Globe />} color="text-sky-500">
                          <input
                            type="text"
                            placeholder="https://yourschool.edu.in"
                            value={realWebsite}
                            onChange={(e) => setRealWebsite(e.target.value)}
                            className={inputCls}
                          />
                        </Field>

                        <Field label="Office Telephone" icon={<Phone />} color="text-emerald-500">
                          <input
                            type="text"
                            placeholder="+91 98765 43210"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className={inputCls}
                          />
                        </Field>

                        <Field label="Office Email" icon={<Mail />} color="text-rose-500">
                          <input
                            type="email"
                            placeholder="admin@yourschool.edu.in"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={inputCls}
                          />
                        </Field>

                        <Field
                          label="Campus Physical Address"
                          icon={<MapPin />}
                          color="text-violet-500"
                          className="md:col-span-2"
                          top
                        >
                          <textarea
                            rows={2}
                            placeholder="Full campus address..."
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            className={`${inputCls} resize-none`}
                          />
                        </Field>
                      </motion.div>
                    </motion.section>

                    <motion.section
                      variants={cardVariants}
                      initial="hidden"
                      animate="show"
                      custom={1}
                      className="lg:col-span-4 flex flex-col bg-white/90 backdrop-blur rounded-2xl ring-1 ring-slate-200/70 shadow-sm overflow-hidden"
                    >
                      <CardHeader
                        gradient="from-amber-500 via-orange-500 to-pink-500"
                        icon={<ImageIcon className="w-5 h-5" />}
                        title="Official Logo & Signatures"
                        subtitle="Printed on Admit Cards, ID Cards & Progress Reports"
                      />

                      <motion.div
                        variants={listVariants}
                        initial="hidden"
                        animate="show"
                        className="p-5 flex flex-col gap-3"
                      >
                        <AssetField
                          label="School Logo URL"
                          placeholder="/uploads/logo.png or https://..."
                          value={logoUrl}
                          onChange={setLogoUrl}
                          accent="from-amber-400 to-orange-500"
                        />
                        <AssetField
                          label="Principal Signature URL"
                          placeholder="/uploads/principal-sign.png"
                          value={principalSignatureUrl}
                          onChange={setPrincipalSignatureUrl}
                          accent="from-indigo-500 to-violet-500"
                        />
                        <AssetField
                          label="Class Teacher Signature URL"
                          placeholder="/uploads/teacher-sign.png"
                          value={teacherSignatureUrl}
                          onChange={setTeacherSignatureUrl}
                          accent="from-emerald-400 to-teal-500"
                        />
                      </motion.div>

                      <div className="p-5 pt-0">
                        <motion.button
                          type="submit"
                          disabled={isSaving}
                          whileHover={isSaving ? undefined : { y: -2 }}
                          whileTap={{ scale: 0.98 }}
                          className="group relative w-full overflow-hidden inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white text-sm font-extrabold shadow-lg shadow-indigo-500/30 cursor-pointer disabled:opacity-60"
                        >
                          <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                          {isSaving ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <Save className="w-4 h-4" />
                          )}
                          <span className="relative">
                            {isSaving ? 'Saving...' : 'Save Branding & System Config'}
                          </span>
                        </motion.button>
                      </div>
                    </motion.section>
                  </form>
                )}

                {activeSection === 'users' && (
                  <UserManagementTab
                    initialRoleFilter={userRoleJump}
                    onUsersCountChange={(cnt) => setTotalUsers(cnt)}
                  />
                )}

                {activeSection === 'roles' && (
                  <RoleManagementTab
                    onViewUsersForRole={(roleKey) => {
                      setUserRoleJump(roleKey);
                      openSection('users');
                    }}
                    onEditWebPermissions={(roleKey) => {
                      setPermSubTab('web');
                      setPermHighlightRole(roleKey);
                      openSection('permissions');
                    }}
                    onEditAppPermissions={() => {
                      setPermSubTab('mobile');
                      setPermHighlightRole('');
                      openSection('permissions');
                    }}
                  />
                )}

                {activeSection === 'permissions' && (
                  <PermissionManagementTab
                    initialSubTab={permSubTab}
                    highlightedRole={permHighlightRole}
                  />
                )}

                {activeSection === 'payments' && (
                  <div className="h-full overflow-auto pb-2">
                    <PaymentSettingsTab />
                  </div>
                )}

                {activeSection === 'danger' && (
                  <div className="h-full overflow-auto pb-2">
                    <DeleteRecordsTab />
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

/* ───────────────────────── UI helpers ───────────────────────── */

const BADGE_TONES: Record<NonNullable<HubCardDef['badgeTone']>, string> = {
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const labelCls = 'block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1.5';
const inputCls =
  'w-full pl-10 pr-4 py-2.5 bg-slate-50/80 ring-1 ring-slate-200 rounded-xl text-sm font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none transition-all duration-200 hover:ring-indigo-200 focus:bg-white focus:ring-2 focus:ring-indigo-500/50 focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)]';

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.98 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.45, ease: EASE_OUT, delay: 0.04 + i * 0.07 },
  }),
};
const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.035, delayChildren: 0.12 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE_OUT } },
};

const CardHeader: React.FC<{
  gradient: string;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  badge?: string;
}> = ({ gradient, icon, title, subtitle, badge }) => (
  <div
    className={`relative overflow-hidden bg-gradient-to-r ${gradient} px-5 py-3.5 flex items-center gap-3 shrink-0`}
  >
    <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-white/15 blur-2xl" />
    <div className="pointer-events-none absolute -bottom-16 left-1/3 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
    <motion.div
      whileHover={{ rotate: -8, scale: 1.08 }}
      className="relative w-10 h-10 rounded-xl bg-white/20 ring-1 ring-white/30 text-white flex items-center justify-center backdrop-blur-sm shrink-0"
    >
      {icon}
    </motion.div>
    <div className="relative min-w-0 flex-1">
      <h2 className="text-sm sm:text-base font-black text-white truncate">{title}</h2>
      <p className="text-[11px] sm:text-xs text-white/85 font-medium truncate">{subtitle}</p>
    </div>
    {badge && (
      <span className="relative px-2.5 py-1 rounded-full bg-white/20 ring-1 ring-white/30 text-white text-[10px] font-black backdrop-blur-sm shrink-0">
        {badge}
      </span>
    )}
  </div>
);

const Field: React.FC<{
  label: string;
  icon: React.ReactElement;
  color: string;
  children: React.ReactNode;
  className?: string;
  top?: boolean;
}> = ({ label, icon, color, children, className = '', top }) => (
  <motion.div variants={itemVariants} className={className}>
    <label className={labelCls}>{label}</label>
    <div className="relative">
      {React.cloneElement(icon as React.ReactElement<any>, {
        className: `w-4 h-4 ${color} absolute left-3.5 ${
          top ? 'top-3' : 'top-1/2 -translate-y-1/2'
        } pointer-events-none z-10`,
      })}
      {children}
    </div>
  </motion.div>
);

const AssetField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  accent: string;
}> = ({ label, value, onChange, placeholder, accent }) => {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [value]);
  const hasImg = Boolean(value) && !broken;

  return (
    <motion.div
      variants={itemVariants}
      whileHover={{ y: -2 }}
      className="group flex items-center gap-3 p-2.5 rounded-xl bg-slate-50/80 ring-1 ring-slate-200 hover:ring-orange-200 hover:bg-white transition-all duration-200"
    >
      <div className={`relative w-14 h-14 rounded-xl p-[2px] bg-gradient-to-br ${accent} shrink-0`}>
        <div className="w-full h-full rounded-[10px] bg-white flex items-center justify-center overflow-hidden">
          {hasImg ? (
            <img
              src={value}
              alt={label}
              onError={() => setBroken(true)}
              className="w-full h-full object-contain p-1"
            />
          ) : (
            <ImageIcon className="w-5 h-5 text-slate-300" />
          )}
        </div>
        {hasImg && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 ring-2 ring-white flex items-center justify-center">
            <CheckCircle2 className="w-3 h-3 text-white" />
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
          {label}
        </label>
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 bg-white ring-1 ring-slate-200 rounded-lg text-xs font-semibold text-slate-800 placeholder:text-slate-400 outline-none transition-all focus:ring-2 focus:ring-orange-400/60"
        />
      </div>
    </motion.div>
  );
};

export default SettingsPage;
