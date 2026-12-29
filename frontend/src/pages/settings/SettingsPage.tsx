import React, { useEffect, useState, useMemo, useRef } from 'react';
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
  SlidersHorizontal,
  Smartphone,
  LayoutGrid,
  AlertTriangle,
  MessageSquareCode,
  MessageCircle,
  HardDriveDownload,
  Database,
  ArrowLeftRight,
} from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader as UiCardHeader,
  CardTitle,
  SimpleTooltip,
  TooltipProvider,
} from '../../components/shadcn';
import { cn } from '../../lib/utils';
import { DeleteRecordsTab } from './DeleteRecordsTab';
import { PaymentGatewayTab } from './PaymentGatewayTab';
import { UserManagementTab } from './UserManagementTab';
import { RoleManagementTab } from './RoleManagementTab';
import { PermissionManagementTab } from './PermissionManagementTab';
import { AcademicSessionTab } from './AcademicSessionTab';
import { SmsGatewayTab } from './SmsGatewayTab';
import { WhatsAppApiTab } from './WhatsAppApiTab';
import { BackupRestoreTab } from './BackupRestoreTab';
import { DatabaseManagementTab } from './DatabaseManagementTab';
import { DataExportImportTab } from './DataExportImportTab';
import { SCHOOL_NAME } from '../../config/branding';

type SettingsSection =
  | 'branding'
  | 'sessions'
  | 'users'
  | 'roles'
  | 'permissions'
  | 'payments'
  | 'sms'
  | 'whatsapp'
  | 'data-transfer'
  | 'backup'
  | 'database'
  | 'danger';

const SECTION_META: Record<SettingsSection, { title: string; subtitle: string; icon: React.ReactNode }> = {
  branding: {
    title: 'Branding & Session',
    subtitle: 'School identity, contact details, session year, logo & signatures',
    icon: <School className="w-5 h-5" />,
  },
  sessions: {
    title: 'Academic Sessions',
    subtitle: 'Create, switch, lock and manage academic years',
    icon: <CalendarDays className="w-5 h-5" />,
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
    title: 'Payment Gateway',
    subtitle: 'Manual Bank/UPI QR and online Razorpay / Cashfree / PhonePe setup',
    icon: <CreditCard className="w-5 h-5" />,
  },
  sms: {
    title: 'SMS Gateway',
    subtitle: 'Encrypted SMS provider config, DLT templates & live test sender',
    icon: <MessageSquareCode className="w-5 h-5" />,
  },
  whatsapp: {
    title: 'WhatsApp API',
    subtitle: 'Meta Cloud API / Gupshup / Wati credentials & event alerts',
    icon: <MessageCircle className="w-5 h-5" />,
  },
  'data-transfer': {
    title: 'Data Export / Import',
    subtitle: 'Export CSV / JSON bundles and bulk-import Excel records',
    icon: <ArrowLeftRight className="w-5 h-5" />,
  },
  backup: {
    title: 'Backup & Restore',
    subtitle: 'Compressed PostgreSQL snapshots, schedules & safe restore',
    icon: <HardDriveDownload className="w-5 h-5" />,
  },
  database: {
    title: 'Database Manager',
    subtitle: 'Live health latency, disk usage, tables & cache maintenance',
    icon: <Database className="w-5 h-5" />,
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
  if (val === 'sessions' || val === 'academic-sessions') return 'sessions';
  if (val === 'users') return 'users';
  if (val === 'roles') return 'roles';
  if (val === 'permissions') return 'permissions';
  if (val === 'payments' || val === 'payment-gateway') return 'payments';
  if (val === 'sms' || val === 'sms-gateway') return 'sms';
  if (val === 'whatsapp' || val === 'whatsapp-api') return 'whatsapp';
  if (val === 'data-transfer' || val === 'export' || val === 'import') return 'data-transfer';
  if (val === 'backup' || val === 'backups') return 'backup';
  if (val === 'database' || val === 'db') return 'database';
  if (val === 'delete' || val === 'danger') return 'danger';
  return null;
};

interface HubCardDef {
  id: string;
  title: string;
  icon: React.ReactNode;
  iconGrad: string;
  spotlightColor: string;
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
  const { user } = useAuth();
  const isSuperAdmin = String(user?.role || '').toUpperCase() === 'SUPER_ADMIN';
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection = normalizeSectionParam(
    searchParams.get('section') || searchParams.get('tab')
  );

  const [loadingSettings, setLoadingSettings] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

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
    () => {
      const list: HubCardDef[] = [
        {
          id: 'branding',
          title: 'Branding & Session',
          icon: <SettingsIcon className="w-[18px] h-[18px]" />,
          iconGrad: 'from-indigo-600 to-violet-600',
          spotlightColor: 'rgba(99, 102, 241, 0.14)',
          accentBar: 'from-indigo-500 via-violet-500 to-purple-500',
          badge: currentYear,
          badgeVariant: 'default',
          internalSection: 'branding',
        },
        {
          id: 'sessions',
          title: 'Academic Sessions',
          icon: <CalendarDays className="w-[18px] h-[18px]" />,
          iconGrad: 'from-blue-600 to-cyan-600',
          spotlightColor: 'rgba(37, 99, 235, 0.14)',
          accentBar: 'from-blue-500 via-sky-500 to-cyan-500',
          badge: 'Years',
          badgeVariant: 'info',
          internalSection: 'sessions',
        },
        {
          id: 'users',
          title: 'User Management',
          icon: <Users className="w-[18px] h-[18px]" />,
          iconGrad: 'from-sky-500 to-indigo-600',
          spotlightColor: 'rgba(14, 165, 233, 0.14)',
          accentBar: 'from-sky-500 via-blue-500 to-indigo-500',
          badge: totalUsers ? `${totalUsers}` : null,
          badgeVariant: 'info',
          internalSection: 'users',
        },
        {
          id: 'roles',
          title: 'Role Management',
          icon: <Shield className="w-[18px] h-[18px]" />,
          iconGrad: 'from-violet-600 to-fuchsia-600',
          spotlightColor: 'rgba(139, 92, 246, 0.14)',
          accentBar: 'from-violet-500 via-purple-500 to-fuchsia-500',
          badge: '9',
          badgeVariant: 'default',
          internalSection: 'roles',
        },
        {
          id: 'permissions',
          title: 'Permissions',
          icon: <ShieldCheck className="w-[18px] h-[18px]" />,
          iconGrad: 'from-fuchsia-600 to-pink-600',
          spotlightColor: 'rgba(217, 70, 239, 0.14)',
          accentBar: 'from-fuchsia-500 via-pink-500 to-rose-500',
          badge: 'RBAC',
          badgeVariant: 'success',
          internalSection: 'permissions',
        },
        {
          id: 'payments',
          title: 'Payment Gateway',
          icon: <CreditCard className="w-[18px] h-[18px]" />,
          iconGrad: 'from-emerald-500 to-teal-600',
          spotlightColor: 'rgba(16, 185, 129, 0.14)',
          accentBar: 'from-emerald-500 via-teal-500 to-cyan-500',
          badge: hasPaymentConfig ? 'Ready' : 'Pending',
          badgeVariant: hasPaymentConfig ? 'success' : 'warning',
          internalSection: 'payments',
        },
        {
          id: 'sms',
          title: 'SMS Gateway',
          icon: <MessageSquareCode className="w-[18px] h-[18px]" />,
          iconGrad: 'from-sky-500 to-blue-600',
          spotlightColor: 'rgba(14, 165, 233, 0.14)',
          accentBar: 'from-sky-500 via-blue-500 to-indigo-500',
          badge: 'DLT',
          badgeVariant: 'info',
          internalSection: 'sms',
        },
        {
          id: 'whatsapp',
          title: 'WhatsApp API',
          icon: <MessageCircle className="w-[18px] h-[18px]" />,
          iconGrad: 'from-green-500 to-emerald-600',
          spotlightColor: 'rgba(34, 197, 94, 0.14)',
          accentBar: 'from-green-500 via-emerald-500 to-teal-500',
          badge: 'Meta',
          badgeVariant: 'success',
          internalSection: 'whatsapp',
        },
        {
          id: 'data-transfer',
          title: 'Export / Import',
          icon: <ArrowLeftRight className="w-[18px] h-[18px]" />,
          iconGrad: 'from-indigo-500 to-blue-600',
          spotlightColor: 'rgba(99, 102, 241, 0.14)',
          accentBar: 'from-indigo-500 via-blue-500 to-sky-500',
          badge: 'CSV/XLS',
          badgeVariant: 'default',
          internalSection: 'data-transfer',
        },
        ...(isSuperAdmin
          ? [
              {
                id: 'backup',
                title: 'Backup & Restore',
                icon: <HardDriveDownload className="w-[18px] h-[18px]" />,
                iconGrad: 'from-slate-700 to-indigo-700',
                spotlightColor: 'rgba(71, 85, 105, 0.14)',
                accentBar: 'from-slate-600 via-indigo-500 to-sky-500',
                badge: 'Admin',
                badgeVariant: 'secondary' as const,
                internalSection: 'backup' as SettingsSection,
              },
              {
                id: 'database',
                title: 'Database Manager',
                icon: <Database className="w-[18px] h-[18px]" />,
                iconGrad: 'from-purple-600 to-indigo-700',
                spotlightColor: 'rgba(126, 34, 206, 0.14)',
                accentBar: 'from-purple-500 via-indigo-500 to-blue-500',
                badge: 'Postgres',
                badgeVariant: 'default' as const,
                internalSection: 'database' as SettingsSection,
              },
            ]
          : []),
        {
          id: 'website',
          title: 'Website Admin',
          icon: <Globe className="w-[18px] h-[18px]" />,
          iconGrad: 'from-cyan-500 to-blue-600',
          spotlightColor: 'rgba(6, 182, 212, 0.14)',
          accentBar: 'from-cyan-500 via-sky-500 to-blue-500',
          isExternal: true,
          route: '/settings/website',
        },
        {
          id: 'ui-controls',
          title: 'Dashboard Controls',
          icon: <SlidersHorizontal className="w-[18px] h-[18px]" />,
          iconGrad: 'from-amber-500 to-orange-600',
          spotlightColor: 'rgba(245, 158, 11, 0.14)',
          accentBar: 'from-amber-500 via-orange-500 to-red-500',
          isExternal: true,
          route: '/settings/ui-controls',
        },
        {
          id: 'app-icons',
          title: 'App Module Icons',
          icon: <LayoutGrid className="w-[18px] h-[18px]" />,
          iconGrad: 'from-orange-500 to-amber-600',
          spotlightColor: 'rgba(249, 115, 22, 0.14)',
          accentBar: 'from-orange-500 via-amber-500 to-yellow-500',
          isExternal: true,
          route: '/settings/app-module-icons',
        },
        {
          id: 'app-installs',
          title: 'App Monitoring',
          icon: <Smartphone className="w-[18px] h-[18px]" />,
          iconGrad: 'from-teal-500 to-emerald-600',
          spotlightColor: 'rgba(20, 184, 166, 0.14)',
          accentBar: 'from-teal-500 via-emerald-500 to-green-500',
          isExternal: true,
          route: '/app-installs',
        },
        {
          id: 'danger',
          title: 'Danger Zone',
          icon: <Trash2 className="w-[18px] h-[18px]" />,
          iconGrad: 'from-rose-600 to-red-600',
          spotlightColor: 'rgba(225, 29, 72, 0.14)',
          accentBar: 'from-rose-500 via-red-500 to-orange-500',
          badge: 'Caution',
          badgeVariant: 'danger',
          isDanger: true,
          internalSection: 'danger',
        },
      ];
      return list;
    },
    [currentYear, totalUsers, hasPaymentConfig, isSuperAdmin]
  );

  const handleCardSelect = (card: HubCardDef) => {
    if (card.isExternal && card.route) {
      navigate(card.route);
    } else if (card.internalSection) {
      openSection(card.internalSection);
    }
  };

  if (loadingSettings) return <LoadingSpinner size="lg" className="h-[50vh]" />;

  const activeMeta = activeSection ? SECTION_META[activeSection] : null;

  return (
    <TooltipProvider delayDuration={180}>
      <div className="relative flex flex-col h-full min-h-0 bg-[#F8FAFC] text-slate-900 font-sans overflow-hidden">
        {/* Crisp Subtle Dot Grid Canvas (Linear / Vercel style) */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.42]"
          style={{
            backgroundImage: 'radial-gradient(#cbd5e1 0.85px, transparent 0.85px)',
            backgroundSize: '22px 22px',
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/4 h-72 w-[38rem] rounded-full bg-indigo-400/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 right-1/4 h-64 w-[34rem] rounded-full bg-fuchsia-400/10 blur-3xl"
        />

        <PageHeader
          title={activeMeta ? activeMeta.title : 'Settings & Administration'}
          icon={activeMeta ? activeMeta.icon : <Shield className="w-5 h-5" />}
          action={
            <div className="flex items-center gap-2">
              {activeSection && (
                <SimpleTooltip content="Return to all settings cards" side="bottom">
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
                </SimpleTooltip>
              )}
              <SimpleTooltip content="Reload live counts & config" side="bottom">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    fetchSettings();
                    fetchUserCount();
                    toast.success('Settings refreshed', {
                      description: `${totalUsers} users synced`,
                    });
                  }}
                  className="bg-white text-indigo-700 border-transparent hover:bg-indigo-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Refresh</span>
                </Button>
              </SimpleTooltip>
            </div>
          }
        />

        <div className="relative flex-1 min-h-0 flex flex-col p-4 sm:p-5 lg:p-6 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            {/* ── COMPACT 5×2 PREMIUM CARD HUB ── */}
            {!activeSection ? (
              <motion.div
                key="settings-hub"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="flex-1 min-h-0 overflow-y-auto pb-4"
              >
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4 max-w-[1320px]">
                  {hubCards.map((card, idx) => (
                    <SpotlightSettingsCard
                      key={card.id}
                      card={card}
                      index={idx}
                      onClick={() => handleCardSelect(card)}
                    />
                  ))}
                </div>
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
                <div className="shrink-0 bg-white/90 backdrop-blur rounded-xl border border-slate-200/80 px-4 py-2.5 flex items-center justify-between gap-3 shadow-2xs">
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
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm flex items-center justify-center shrink-0">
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
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm flex items-center justify-center shrink-0">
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

                  {activeSection === 'sessions' && (
                    <AcademicSessionTab
                      onActiveYearChange={(yr) => setCurrentYear(yr)}
                    />
                  )}

                  {activeSection === 'permissions' && (
                    <PermissionManagementTab
                      initialSubTab={permSubTab}
                      highlightedRole={permHighlightRole}
                    />
                  )}

                  {activeSection === 'payments' && <PaymentGatewayTab />}

                  {activeSection === 'sms' && <SmsGatewayTab />}

                  {activeSection === 'whatsapp' && <WhatsAppApiTab />}

                  {activeSection === 'data-transfer' && <DataExportImportTab />}

                  {activeSection === 'backup' && <BackupRestoreTab />}

                  {activeSection === 'database' && <DatabaseManagementTab />}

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
    </TooltipProvider>
  );
};

/* ───────────────────────── Compact Spotlight Card (Minimal & Crisp) ───────────────────────── */

const SpotlightSettingsCard: React.FC<{
  card: HubCardDef;
  index: number;
  onClick: () => void;
}> = ({ card, index, onClick }) => {
  const ref = useRef<HTMLButtonElement>(null);
  const [spot, setSpot] = useState({ x: 0, y: 0, active: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
  };

  return (
    <motion.button
      ref={ref}
      type="button"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_OUT, delay: Math.min(index * 0.025, 0.2) }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.975 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
      onClick={onClick}
      className={cn(
        'group relative text-left bg-white/95 backdrop-blur rounded-2xl border overflow-hidden flex flex-col cursor-pointer transition-all duration-200',
        card.isDanger
          ? 'border-rose-200/90 hover:border-rose-400 shadow-[0_2px_10px_-4px_rgba(225,29,72,0.12)] hover:shadow-[0_14px_30px_-14px_rgba(225,29,72,0.3)]'
          : 'border-slate-200/85 hover:border-indigo-300 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.08)] hover:shadow-[0_14px_30px_-14px_rgba(79,70,229,0.24)]'
      )}
    >
      {/* Pointer-tracking Spotlight Glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(180px circle at ${spot.x}px ${spot.y}px, ${card.spotlightColor}, transparent 72%)`,
        }}
      />

      {/* Crisp Top Gradient Accent Line */}
      <div className={cn('relative h-[3px] w-full bg-gradient-to-r', card.accentBar)} />

      <div className="relative p-4 flex flex-col gap-3">
        {/* Top Row: Large 3D Glossy Squircle Icon + Live Badge / Corner Arrow */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="relative shrink-0">
            {/* Soft Color-Matched Ambient Glow Under Icon */}
            <div
              aria-hidden
              className="absolute -inset-1 rounded-[18px] opacity-55 blur-md transition-opacity duration-300 group-hover:opacity-90"
              style={{
                background: card.spotlightColor.replace('0.14', '0.45'),
              }}
            />
            {/* 3D Glass Squircle Body */}
            <div
              className={cn(
                'relative w-14 h-14 rounded-2xl bg-gradient-to-br text-white flex items-center justify-center ring-1 ring-inset ring-white/35 shadow-[0_10px_22px_-8px_rgba(15,23,42,0.35),inset_0_-3px_6px_rgba(0,0,0,0.16)] overflow-hidden transition-all duration-300 ease-out group-hover:scale-110 group-hover:-rotate-2',
                card.iconGrad
              )}
            >
              {/* Glossy Top Specular Sheen */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 via-white/10 to-transparent"
              />
              {/* Bottom Inner Soft Reflection */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-white/30"
              />
              {React.cloneElement(card.icon as React.ReactElement<any>, {
                className: 'relative z-10 w-7 h-7 drop-shadow-[0_2px_4px_rgba(15,23,42,0.28)]',
                strokeWidth: 2,
              })}
            </div>
          </div>

          {card.badge ? (
            <Badge
              variant={card.badgeVariant || 'default'}
              className="tabular-nums px-2 py-0.5 text-[10px] mt-0.5"
            >
              {card.isDanger && <AlertTriangle className="w-2.5 h-2.5" />}
              {card.badge}
            </Badge>
          ) : (
            <span className="mt-0.5 w-6 h-6 rounded-lg bg-slate-50 border border-slate-100 text-slate-400 group-hover:bg-indigo-50 group-hover:border-indigo-200 group-hover:text-indigo-600 flex items-center justify-center transition-all duration-200">
              {card.isExternal ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </span>
          )}
        </div>

        {/* Clean Bold Title + Hover Arrow */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <h3
            className={cn(
              'text-[13px] sm:text-[13.5px] font-bold tracking-tight leading-tight truncate transition-colors',
              card.isDanger
                ? 'text-rose-700 group-hover:text-rose-800'
                : 'text-slate-900 group-hover:text-indigo-700'
            )}
          >
            {card.title}
          </h3>
          {card.badge && (
            <span
              className={cn(
                'shrink-0 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200',
                card.isDanger ? 'text-rose-500' : 'text-indigo-500'
              )}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </div>
    </motion.button>
  );
};

/* ───────────────────────── Form Helpers ───────────────────────── */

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
