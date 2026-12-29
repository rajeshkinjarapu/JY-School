import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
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
  X,
} from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader as UiCardHeader, CardTitle } from '../../components/shadcn';
import { cn } from '../../lib/utils';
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
  iconWell: string;
  accentBar: string;
  badge?: string | null;
  badgeVariant?: 'default' | 'secondary' | 'success' | 'warning' | 'danger' | 'info';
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
      toast.success(successMsg, {
        description: `Active session: ${currentYear}`,
      });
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
        description: 'School name, academic year, address, contact info, logo & signatures.',
        icon: <SettingsIcon className="w-5 h-5" />,
        iconWell: 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100',
        accentBar: 'from-indigo-500 to-violet-500',
        badge: currentYear,
        badgeVariant: 'default',
        internalSection: 'branding',
      },
      {
        id: 'users',
        title: 'User Management',
        description: 'Staff, teachers & students accounts, passwords, flags & PDF export.',
        icon: <Users className="w-5 h-5" />,
        iconWell: 'bg-sky-50 text-sky-600 ring-1 ring-sky-100',
        accentBar: 'from-sky-500 to-indigo-500',
        badge: totalUsers ? `${totalUsers} Users` : null,
        badgeVariant: 'info',
        internalSection: 'users',
      },
      {
        id: 'roles',
        title: 'Role Management',
        description: 'All 9 system roles with live active counts & module access summaries.',
        icon: <Shield className="w-5 h-5" />,
        iconWell: 'bg-violet-50 text-violet-600 ring-1 ring-violet-100',
        accentBar: 'from-violet-500 to-fuchsia-500',
        badge: '9 Roles',
        badgeVariant: 'default',
        internalSection: 'roles',
      },
      {
        id: 'permissions',
        title: 'Permission Management',
        description: 'Web ERP RBAC matrix (11 modules) & Mobile App layout rules.',
        icon: <ShieldCheck className="w-5 h-5" />,
        iconWell: 'bg-fuchsia-50 text-fuchsia-600 ring-1 ring-fuchsia-100',
        accentBar: 'from-fuchsia-500 to-pink-500',
        badge: 'RBAC + App',
        badgeVariant: 'success',
        internalSection: 'permissions',
      },
      {
        id: 'payments',
        title: 'Payment & Bank Setup',
        description: 'Bank account, IFSC code, official UPI ID & fee payment QR code.',
        icon: <CreditCard className="w-5 h-5" />,
        iconWell: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100',
        accentBar: 'from-emerald-500 to-teal-500',
        badge: hasPaymentConfig ? 'UPI Ready' : 'Pending',
        badgeVariant: hasPaymentConfig ? 'success' : 'warning',
        internalSection: 'payments',
      },
      {
        id: 'website',
        title: 'Website Admin (CMS)',
        description: 'Public school website pages, banners, gallery & announcements.',
        icon: <Globe className="w-5 h-5" />,
        iconWell: 'bg-cyan-50 text-cyan-600 ring-1 ring-cyan-100',
        accentBar: 'from-cyan-500 to-sky-500',
        isExternal: true,
        route: '/settings/website',
      },
      {
        id: 'ui-controls',
        title: 'Dashboard Controls',
        description: 'Customize web dashboard module cards, visibility & UI toggles.',
        icon: <SlidersHorizontal className="w-5 h-5" />,
        iconWell: 'bg-amber-50 text-amber-600 ring-1 ring-amber-100',
        accentBar: 'from-amber-500 to-orange-500',
        isExternal: true,
        route: '/settings/ui-controls',
      },
      {
        id: 'app-icons',
        title: 'App Module Icons',
        description: 'Upload and manage custom icons shown inside the mobile app grid.',
        icon: <LayoutGrid className="w-5 h-5" />,
        iconWell: 'bg-orange-50 text-orange-600 ring-1 ring-orange-100',
        accentBar: 'from-orange-500 to-amber-500',
        isExternal: true,
        route: '/settings/app-module-icons',
      },
      {
        id: 'app-installs',
        title: 'Mobile App Monitoring',
        description: 'Track app installs, device models & recent login activity.',
        icon: <Smartphone className="w-5 h-5" />,
        iconWell: 'bg-teal-50 text-teal-600 ring-1 ring-teal-100',
        accentBar: 'from-teal-500 to-emerald-500',
        isExternal: true,
        route: '/app-installs',
      },
      {
        id: 'danger',
        title: 'Danger Zone',
        description: 'Permanently delete classes, students or teacher records safely.',
        icon: <Trash2 className="w-5 h-5" />,
        iconWell: 'bg-rose-50 text-rose-600 ring-1 ring-rose-200',
        accentBar: 'from-rose-500 to-red-600',
        badge: 'Caution',
        badgeVariant: 'danger',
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
    <div className="flex flex-col h-full min-h-0 bg-[#F8FAFC] text-slate-900 font-sans overflow-hidden">
      <PageHeader
        title={activeMeta ? activeMeta.title : 'Settings & Administration'}
        icon={activeMeta ? activeMeta.icon : <Shield className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            {activeSection && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={goBackToHub}
                className="bg-white/15 hover:bg-white/25 text-white border-white/25 hover:text-white"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Settings</span>
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                fetchSettings();
                fetchUserCount();
                toast.success('Settings refreshed');
              }}
              className="bg-white text-indigo-700 border-transparent hover:bg-indigo-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        }
      />

      <div className="flex-1 min-h-0 flex flex-col p-4 sm:p-5 lg:p-6 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          {/* ── FLAT PREMIUM SHADCN CARD HUB ── */}
          {!activeSection ? (
            <motion.div
              key="settings-hub"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="flex-1 min-h-0 overflow-y-auto space-y-5 pb-4"
            >
              {/* Clean Command / Search Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search settings..."
                    className="w-full h-10 pl-10 pr-9 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 shadow-2xs outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="py-1 px-3 text-[11px] tabular-nums">
                    {filteredCards.length} Modules
                  </Badge>
                  <Badge variant="default" className="py-1 px-3 text-[11px] tabular-nums">
                    {currentYear}
                  </Badge>
                </div>
              </div>

              {/* Uniform Flat Cards Grid */}
              {filteredCards.length === 0 ? (
                <Card className="py-16 text-center border-dashed">
                  <Search className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
                  <p className="text-sm font-bold text-slate-700">
                    No settings found for "{searchQuery}"
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Try searching for users, roles, UPI, icons, or danger.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSearchQuery('')}
                    className="mt-4"
                  >
                    Clear Search
                  </Button>
                </Card>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredCards.map((card, idx) => (
                    <motion.button
                      key={card.id}
                      type="button"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, ease: EASE_OUT, delay: Math.min(idx * 0.025, 0.2) }}
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => {
                        if (card.isExternal && card.route) {
                          navigate(card.route);
                        } else if (card.internalSection) {
                          openSection(card.internalSection);
                        }
                      }}
                      className={cn(
                        'group relative text-left bg-white rounded-2xl border overflow-hidden flex flex-col cursor-pointer transition-all duration-200',
                        card.isDanger
                          ? 'border-rose-200 hover:border-rose-400 shadow-2xs hover:shadow-[0_12px_28px_-12px_rgba(225,29,72,0.22)]'
                          : 'border-slate-200/90 hover:border-indigo-300 shadow-2xs hover:shadow-[0_12px_28px_-12px_rgba(79,70,229,0.18)]'
                      )}
                    >
                      <div className={cn('h-[3px] w-full bg-gradient-to-r opacity-90', card.accentBar)} />
                      <div className="p-5 flex-1 flex flex-col gap-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div
                            className={cn(
                              'w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105',
                              card.iconWell
                            )}
                          >
                            {card.icon}
                          </div>
                          {card.badge && (
                            <Badge variant={card.badgeVariant || 'default'} className="tabular-nums">
                              {card.isDanger && <AlertTriangle className="w-3 h-3" />}
                              {card.badge}
                            </Badge>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3
                            className={cn(
                              'text-sm sm:text-[15px] font-bold tracking-tight leading-snug transition-colors',
                              card.isDanger
                                ? 'text-rose-700 group-hover:text-rose-800'
                                : 'text-slate-900 group-hover:text-indigo-700'
                            )}
                          >
                            {card.title}
                          </h3>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">
                            {card.description}
                          </p>
                        </div>

                        <div
                          className={cn(
                            'pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold',
                            card.isDanger ? 'text-rose-600' : 'text-slate-600 group-hover:text-indigo-600'
                          )}
                        >
                          <span>{card.isExternal ? 'Open Page' : 'Open Settings'}</span>
                          {card.isExternal ? (
                            <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          ) : (
                            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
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
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="flex-1 min-h-0 flex flex-col gap-3.5"
            >
              {/* Breadcrumb Strip */}
              <div className="shrink-0 bg-white rounded-xl border border-slate-200/80 px-4 py-2.5 flex items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={goBackToHub}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Settings</span>
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                  <span className="text-xs font-bold text-slate-900 truncate">
                    {activeMeta?.title}
                  </span>
                </div>
                {activeMeta?.subtitle && (
                  <p className="hidden md:block text-[11px] font-medium text-slate-500 truncate">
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
                    <Card className="lg:col-span-8 overflow-hidden">
                      <UiCardHeader className="flex-row items-center justify-between space-y-0 bg-slate-50/70">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 flex items-center justify-center shrink-0">
                            <School className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <CardTitle>School Identity &amp; Academic Session</CardTitle>
                            <CardDescription>
                              Shown on Report Cards, Admit Cards, Receipts &amp; Certificates
                            </CardDescription>
                          </div>
                        </div>
                        <Badge variant="default" className="tabular-nums shrink-0">
                          {currentYear}
                        </Badge>
                      </UiCardHeader>

                      <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-4">
                        <Field label="School Branding Name *" icon={<School />}>
                          <input
                            type="text"
                            required
                            placeholder={`e.g. ${SCHOOL_NAME}`}
                            value={schoolName}
                            onChange={(e) => setSchoolName(e.target.value)}
                            className={inputCls}
                          />
                        </Field>

                        <Field label="Academic Tagline / Subtitle" icon={<Award />}>
                          <input
                            type="text"
                            placeholder="e.g. (IIT-JEE / NEET Foundation – Olympiads)"
                            value={schoolSubtitle}
                            onChange={(e) => setSchoolSubtitle(e.target.value)}
                            className={inputCls}
                          />
                        </Field>

                        <Field label="Active Academic Session" icon={<CalendarDays />}>
                          <select
                            value={currentYear}
                            onChange={(e) => setCurrentYear(e.target.value)}
                            className={cn(inputCls, 'cursor-pointer')}
                          >
                            {academicYearsList.map((yr) => (
                              <option key={yr} value={yr}>
                                {yr}
                              </option>
                            ))}
                          </select>
                        </Field>

                        <Field label="Official Website URL" icon={<Globe />}>
                          <input
                            type="text"
                            placeholder="https://yourschool.edu.in"
                            value={realWebsite}
                            onChange={(e) => setRealWebsite(e.target.value)}
                            className={inputCls}
                          />
                        </Field>

                        <Field label="Office Telephone" icon={<Phone />}>
                          <input
                            type="text"
                            placeholder="+91 98765 43210"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className={inputCls}
                          />
                        </Field>

                        <Field label="Office Email" icon={<Mail />}>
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
                          className="md:col-span-2"
                          top
                        >
                          <textarea
                            rows={2}
                            placeholder="Full campus address..."
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            className={cn(inputCls, 'py-2.5 h-auto resize-none')}
                          />
                        </Field>
                      </CardContent>
                    </Card>

                    <Card className="lg:col-span-4 overflow-hidden">
                      <UiCardHeader className="bg-slate-50/70">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-100 flex items-center justify-center shrink-0">
                            <ImageIcon className="w-5 h-5" />
                          </div>
                          <div>
                            <CardTitle>Logo &amp; Signatures</CardTitle>
                            <CardDescription>Printed on official cards &amp; reports</CardDescription>
                          </div>
                        </div>
                      </UiCardHeader>

                      <CardContent className="space-y-3">
                        <AssetField
                          label="School Logo URL"
                          placeholder="/uploads/logo.png or https://..."
                          value={logoUrl}
                          onChange={setLogoUrl}
                        />
                        <AssetField
                          label="Principal Signature URL"
                          placeholder="/uploads/principal-sign.png"
                          value={principalSignatureUrl}
                          onChange={setPrincipalSignatureUrl}
                        />
                        <AssetField
                          label="Class Teacher Signature URL"
                          placeholder="/uploads/teacher-sign.png"
                          value={teacherSignatureUrl}
                          onChange={setTeacherSignatureUrl}
                        />

                        <div className="pt-2">
                          <Button
                            type="submit"
                            variant="gradient"
                            size="lg"
                            disabled={isSaving}
                            className="w-full"
                          >
                            {isSaving ? (
                              <RefreshCw className="w-4 h-4 animate-spin" />
                            ) : (
                              <Save className="w-4 h-4" />
                            )}
                            <span>{isSaving ? 'Saving...' : 'Save Branding Settings'}</span>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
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

const labelCls = 'block text-[11px] font-bold text-slate-600 mb-1.5';
const inputCls =
  'w-full h-10 pl-10 pr-3.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10';

const Field: React.FC<{
  label: string;
  icon: React.ReactElement;
  children: React.ReactNode;
  className?: string;
  top?: boolean;
}> = ({ label, icon, children, className = '', top }) => (
  <div className={className}>
    <label className={labelCls}>{label}</label>
    <div className="relative">
      {React.cloneElement(icon as React.ReactElement<any>, {
        className: cn(
          'w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none z-10',
          top ? 'top-3' : 'top-1/2 -translate-y-1/2'
        ),
      })}
      {children}
    </div>
  </div>
);

const AssetField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}> = ({ label, value, onChange, placeholder }) => {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [value]);
  const hasImg = Boolean(value) && !broken;

  return (
    <div className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white transition-colors">
      <div className="relative w-12 h-12 rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
        {hasImg ? (
          <img
            src={value}
            alt={label}
            onError={() => setBroken(true)}
            className="w-full h-full object-contain p-1"
          />
        ) : (
          <ImageIcon className="w-4 h-4 text-slate-300" />
        )}
        {hasImg && (
          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white flex items-center justify-center">
            <CheckCircle2 className="w-2.5 h-2.5 text-white" />
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
          {label}
        </label>
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-8 px-2.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15"
        />
      </div>
    </div>
  );
};

export default SettingsPage;
