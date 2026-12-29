import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import {
  Trash2, Shield, ShieldCheck, Save, Settings as SettingsIcon, Users,
  School, CalendarDays, Globe, Phone, Mail, MapPin, Award, CheckCircle2,
  CreditCard, RefreshCw, Image as ImageIcon
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { DeleteRecordsTab } from './DeleteRecordsTab';
import { PaymentSettingsTab } from './PaymentSettingsTab';
import { UserManagementTab } from './UserManagementTab';
import { RoleManagementTab } from './RoleManagementTab';
import { PermissionManagementTab } from './PermissionManagementTab';
import { SCHOOL_NAME } from '../../config/branding';

type SettingsSection = 'system' | 'users' | 'roles' | 'permissions' | 'payments' | 'delete';
const VALID_TABS: SettingsSection[] = ['system', 'users', 'roles', 'permissions', 'payments', 'delete'];

// Framer Motion easing for smooth, "live website" style entrances.
const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const tabTransition = { duration: 0.28, ease: EASE_OUT };

export const SettingsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTabParam = searchParams.get('tab') as SettingsSection | null;
  const [activeTab, setActiveTabState] = useState<SettingsSection>(
    initialTabParam && VALID_TABS.includes(initialTabParam) ? initialTabParam : 'system'
  );
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Cross-tab context states
  const [userRoleJump, setUserRoleJump] = useState('');
  const [permSubTab, setPermSubTab] = useState<'web' | 'mobile'>('web');
  const [permHighlightRole, setPermHighlightRole] = useState('');
  const [totalUsers, setTotalUsers] = useState(0);

  const setActiveTab = (tab: SettingsSection) => {
    setActiveTabState(tab);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    const param = searchParams.get('tab') as SettingsSection | null;
    if (param && VALID_TABS.includes(param) && param !== activeTab) {
      setActiveTabState(param);
    }
  }, [searchParams]);

  const { setDynamicTitle } = (useOutletContext() as { setDynamicTitle?: (title: string) => void }) || {};

  useEffect(() => {
    if (setDynamicTitle) {
      const titles: Record<SettingsSection, string> = {
        system: 'School Branding & System Config',
        users: 'User Management',
        roles: 'Role Management',
        permissions: 'Permission Management',
        payments: 'Payment & Bank Setup',
        delete: 'Danger Zone & Record Deletion',
      };
      setDynamicTitle(titles[activeTab]);
    }
  }, [activeTab, setDynamicTitle]);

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
  const [upiSummary, setUpiSummary] = useState('');

  // Exam & Admit Card Policy States (Backed by SchoolSettings)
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
        // Fix raw JSON leak: always prefer clean realWebsite, never display serialized JSON string
        const rawWeb = settings.realWebsite || (settings.website && !String(settings.website).startsWith('{') ? settings.website : '');
        setRealWebsite(rawWeb || '');
        setCurrentYear(settings.currentYear || '2026-2027');
        setLogoUrl(settings.logoUrl || '');
        setPrincipalSignatureUrl(settings.principalSignatureUrl || '');
        setTeacherSignatureUrl(settings.teacherSignatureUrl || '');
        setUpiSummary(settings.upiId || settings.bankName || '');

        setExamGradingSystem(settings.examGradingSystem || 'PERCENTAGE');
        setExamPassMarks(Number(settings.examPassMarks ?? 35));
        setExamGraceMarks(Number(settings.examGraceMarks ?? 5));
        setExamDefaultTiming(settings.examDefaultTiming || '09:30 AM - 12:30 PM');
        setExamAutoPublish(Boolean(settings.examAutoPublish));
        setExamSendSms(settings.examSendSms !== undefined ? Boolean(settings.examSendSms) : true);
        setExamShowRank(settings.examShowRank !== undefined ? Boolean(settings.examShowRank) : true);
        setExamStrictModeration(Boolean(settings.examStrictModeration));
        setExamShowGradesOnAdmitCard(Boolean(settings.examShowGradesOnAdmitCard));
        setExamShowStudentPhoto(settings.examShowStudentPhoto !== undefined ? Boolean(settings.examShowStudentPhoto) : true);
        setExamAdmitCardInstructions(settings.examAdmitCardInstructions || '');
      }

      const dbYears = Array.isArray(yearsRes?.data) ? yearsRes.data : (yearsRes?.data?.data || []);
      const combined = Array.from(
        new Set([
          '2024-2025',
          '2025-2026',
          '2026-2027',
          '2027-2028',
          '2028-2029',
          ...(Array.isArray(dbYears) ? dbYears : []),
          settings?.currentYear,
        ].filter(Boolean))
      ).sort();
      setAcademicYearsList(combined as string[]);
    } catch (e) {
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
      toast.error(error.message || 'Error updating settings');
    } finally {
      setIsSaving(false);
    }
  };

  const navItems = useMemo(() => [
    { id: 'system' as const, label: 'Branding & Session', icon: SettingsIcon, badge: currentYear },
    { id: 'users' as const, label: 'User Management', icon: Users, badge: totalUsers ? `${totalUsers}` : null },
    { id: 'roles' as const, label: 'Role Management', icon: Shield, badge: '9' },
    { id: 'permissions' as const, label: 'Permission Management', icon: ShieldCheck, badge: null },
    { id: 'payments' as const, label: 'Payment & Bank Setup', icon: CreditCard, badge: null },
    { id: 'delete' as const, label: 'Danger Zone', icon: Trash2, badge: null },
  ], [currentYear, totalUsers]);

  if (loadingSettings) return <LoadingSpinner size="lg" className="h-[50vh]" />;

  return (
    <div className="relative flex flex-col h-full min-h-0 bg-[#F5F7FF] text-slate-800 font-sans overflow-hidden">

      {/* Animated ambient background */}
      <motion.div
        aria-hidden
        animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-32 -left-32 w-[460px] h-[460px] rounded-full bg-indigo-400/25 blur-3xl"
      />
      <motion.div
        aria-hidden
        animate={{ x: [0, -40, 0], y: [0, 40, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute top-20 -right-32 w-[420px] h-[420px] rounded-full bg-fuchsia-400/20 blur-3xl"
      />
      <motion.div
        aria-hidden
        animate={{ x: [0, 30, 0], y: [0, -30, 0] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-40 left-1/3 w-[420px] h-[420px] rounded-full bg-amber-300/20 blur-3xl"
      />

      <PageHeader
        title="Settings & Administration"
        icon={<Shield className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <Link
              to="/settings/website"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold transition-all"
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Website CMS</span>
            </Link>
            <motion.button
              type="button"
              onClick={() => { fetchSettings(); fetchUserCount(); toast.success('Settings refreshed'); }}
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

      <div className="relative flex-1 min-h-0 flex flex-col gap-4 p-3 sm:p-4 lg:p-5">

        {/* ── SEGMENTED TABS ── */}
        <motion.nav
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
          className="shrink-0 bg-white/75 backdrop-blur-xl rounded-2xl ring-1 ring-white shadow-[0_10px_40px_-20px_rgba(79,70,229,0.45)] p-1.5 flex gap-1.5 overflow-x-auto scrollbar-none"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isDanger = item.id === 'delete';
            return (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                whileTap={{ scale: 0.97 }}
                className={`relative flex-1 min-w-fit px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors duration-200 ${
                  isActive ? 'text-white' : isDanger ? 'text-rose-600 hover:bg-rose-50' : 'text-slate-600 hover:bg-indigo-50/70 hover:text-indigo-700'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="settings-active-tab"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className={`absolute inset-0 rounded-xl ${
                      isDanger
                        ? 'bg-gradient-to-r from-rose-500 via-pink-500 to-orange-500 shadow-lg shadow-rose-500/30'
                        : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 shadow-lg shadow-indigo-500/30'
                    }`}
                  />
                )}
                <Icon className="relative z-10 w-4 h-4 shrink-0" />
                <span className="relative z-10 text-xs sm:text-sm font-extrabold">{item.label}</span>
                {item.badge && (
                  <span className={`relative z-10 px-2 py-0.5 rounded-full text-[10px] font-black ${
                    isActive ? 'bg-white/25 text-white' : 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </motion.button>
            );
          })}
        </motion.nav>

        {/* ── WORKSPACE ── */}
        <div className="flex-1 min-h-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
              transition={tabTransition}
              className="h-full"
            >

              {/* ── TAB 1: BRANDING & SESSION (fits one screen) ── */}
              {activeTab === 'system' && (
                <form
                  onSubmit={(e) => handleSaveSettings(e, 'Branding & system settings saved!')}
                  className="h-full grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
                >
                  {/* LEFT: School Identity */}
                  <motion.section
                    variants={cardVariants}
                    initial="hidden"
                    animate="show"
                    custom={0}
                    className="lg:col-span-8 flex flex-col bg-white/90 backdrop-blur rounded-2xl ring-1 ring-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(79,70,229,0.4)] transition-shadow duration-300 overflow-hidden"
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
                      className="flex-1 p-5 grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3.5 content-start"
                    >
                      <Field label="School Branding Name *" icon={<School />} color="text-indigo-500">
                        <input type="text" required placeholder={`e.g. ${SCHOOL_NAME}`} value={schoolName}
                          onChange={(e) => setSchoolName(e.target.value)} className={inputCls} />
                      </Field>

                      <Field label="Academic Tagline / Subtitle" icon={<Award />} color="text-fuchsia-500">
                        <input type="text" placeholder="e.g. (IIT-JEE / NEET Foundation – Olympiads)" value={schoolSubtitle}
                          onChange={(e) => setSchoolSubtitle(e.target.value)} className={inputCls} />
                      </Field>

                      <Field label="Active Academic Session" icon={<CalendarDays />} color="text-amber-500">
                        <select value={currentYear} onChange={(e) => setCurrentYear(e.target.value)} className={`${inputCls} cursor-pointer`}>
                          {academicYearsList.map((yr) => <option key={yr} value={yr}>{yr}</option>)}
                        </select>
                      </Field>

                      <Field label="Official Website URL" icon={<Globe />} color="text-sky-500">
                        <input type="text" placeholder="https://yourschool.edu.in" value={realWebsite}
                          onChange={(e) => setRealWebsite(e.target.value)} className={inputCls} />
                      </Field>

                      <Field label="Office Telephone" icon={<Phone />} color="text-emerald-500">
                        <input type="text" placeholder="+91 98765 43210" value={phone}
                          onChange={(e) => setPhone(e.target.value)} className={inputCls} />
                      </Field>

                      <Field label="Office Email" icon={<Mail />} color="text-rose-500">
                        <input type="email" placeholder="admin@yourschool.edu.in" value={email}
                          onChange={(e) => setEmail(e.target.value)} className={inputCls} />
                      </Field>

                      <Field label="Campus Physical Address" icon={<MapPin />} color="text-violet-500" className="md:col-span-2" top>
                        <textarea rows={2} placeholder="Full campus address..." value={address}
                          onChange={(e) => setAddress(e.target.value)} className={`${inputCls} resize-none`} />
                      </Field>
                    </motion.div>
                  </motion.section>

                  {/* RIGHT: Official Logo & Signatures */}
                  <motion.section
                    variants={cardVariants}
                    initial="hidden"
                    animate="show"
                    custom={1}
                    className="lg:col-span-4 flex flex-col bg-white/90 backdrop-blur rounded-2xl ring-1 ring-slate-200/70 shadow-[0_10px_40px_-24px_rgba(15,23,42,0.35)] hover:shadow-[0_20px_50px_-24px_rgba(249,115,22,0.4)] transition-shadow duration-300 overflow-hidden"
                  >
                    <CardHeader
                      gradient="from-amber-500 via-orange-500 to-pink-500"
                      icon={<ImageIcon className="w-5 h-5" />}
                      title="Official Logo & Signatures"
                      subtitle="Printed on Admit Cards, ID Cards & Progress Reports"
                    />

                    <motion.div variants={listVariants} initial="hidden" animate="show" className="flex-1 p-5 flex flex-col gap-3">
                      <AssetField label="School Logo URL" placeholder="/uploads/logo.png or https://..."
                        value={logoUrl} onChange={setLogoUrl} accent="from-amber-400 to-orange-500" />
                      <AssetField label="Principal Signature URL" placeholder="/uploads/principal-sign.png"
                        value={principalSignatureUrl} onChange={setPrincipalSignatureUrl} accent="from-indigo-500 to-violet-500" />
                      <AssetField label="Class Teacher Signature URL" placeholder="/uploads/teacher-sign.png"
                        value={teacherSignatureUrl} onChange={setTeacherSignatureUrl} accent="from-emerald-400 to-teal-500" />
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
                        {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        <span className="relative">{isSaving ? 'Saving...' : 'Save Branding & System Config'}</span>
                      </motion.button>
                    </div>
                  </motion.section>
                </form>
              )}

              {/* ── TAB 2: USER MANAGEMENT ── */}
              {activeTab === 'users' && (
                <UserManagementTab
                  initialRoleFilter={userRoleJump}
                  onUsersCountChange={(cnt) => setTotalUsers(cnt)}
                />
              )}

              {/* ── TAB 3: ROLE MANAGEMENT ── */}
              {activeTab === 'roles' && (
                <RoleManagementTab
                  onViewUsersForRole={(roleKey) => {
                    setUserRoleJump(roleKey);
                    setActiveTab('users');
                  }}
                  onEditWebPermissions={(roleKey) => {
                    setPermSubTab('web');
                    setPermHighlightRole(roleKey);
                    setActiveTab('permissions');
                  }}
                  onEditAppPermissions={() => {
                    setPermSubTab('mobile');
                    setPermHighlightRole('');
                    setActiveTab('permissions');
                  }}
                />
              )}

              {/* ── TAB 4: PERMISSION MANAGEMENT (Web RBAC + Mobile App) ── */}
              {activeTab === 'permissions' && (
                <PermissionManagementTab
                  initialSubTab={permSubTab}
                  highlightedRole={permHighlightRole}
                />
              )}

              {/* ── TAB 5: PAYMENT & UPI SETUP ── */}
              {activeTab === 'payments' && <div className="h-full overflow-auto"><PaymentSettingsTab /></div>}

              {/* ── TAB 6: DANGER ZONE ── */}
              {activeTab === 'delete' && <div className="h-full overflow-auto"><DeleteRecordsTab /></div>}

            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

/* ───────────────────────── UI helpers ───────────────────────── */

const labelCls = 'block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1.5';
const inputCls =
  'w-full pl-10 pr-4 py-2.5 bg-slate-50/80 ring-1 ring-slate-200 rounded-xl text-sm font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none transition-all duration-200 hover:ring-indigo-200 focus:bg-white focus:ring-2 focus:ring-indigo-500/50 focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)]';

const ROLE_STYLES: Record<string, string> = {
  SUPER_ADMIN: 'bg-purple-50 text-purple-700 ring-purple-200',
  ADMIN: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  TEACHER: 'bg-sky-50 text-sky-700 ring-sky-200',
  ACCOUNTANT: 'bg-amber-50 text-amber-800 ring-amber-200',
  STUDENT: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.98 },
  show: (i: number) => ({ opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: EASE_OUT, delay: 0.05 + i * 0.08 } }),
};
const listVariants = { hidden: {}, show: { transition: { staggerChildren: 0.04, delayChildren: 0.15 } } };
const itemVariants = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: EASE_OUT } } };

const CardHeader: React.FC<{ gradient: string; icon: React.ReactNode; title: string; subtitle: string; badge?: string }> = ({
  gradient, icon, title, subtitle, badge,
}) => (
  <div className={`relative overflow-hidden bg-gradient-to-r ${gradient} px-5 py-3.5 flex items-center gap-3 shrink-0`}>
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
  label: string; icon: React.ReactElement; color: string; children: React.ReactNode; className?: string; top?: boolean;
}> = ({ label, icon, color, children, className = '', top }) => (
  <motion.div variants={itemVariants} className={className}>
    <label className={labelCls}>{label}</label>
    <div className="relative">
      {React.cloneElement(icon as React.ReactElement<any>, {
        className: `w-4 h-4 ${color} absolute left-3.5 ${top ? 'top-3' : 'top-1/2 -translate-y-1/2'} pointer-events-none z-10`,
      })}
      {children}
    </div>
  </motion.div>
);

const AssetField: React.FC<{
  label: string; value: string; onChange: (v: string) => void; placeholder: string; accent: string;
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
            <img src={value} alt={label} onError={() => setBroken(true)} className="w-full h-full object-contain p-1" />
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
        <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">{label}</label>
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
