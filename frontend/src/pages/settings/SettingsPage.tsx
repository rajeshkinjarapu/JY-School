import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import {
  Trash2, Shield, Save, Settings as SettingsIcon, Users, UserX,
  Eye, EyeOff, School, CalendarDays, Search, Plus, Edit, Key,
  FileText, Globe, Phone, Mail, MapPin, Award, CheckCircle2,
  LayoutGrid, ArrowUpRight, CreditCard, RefreshCw, Image as ImageIcon,
  ClipboardCheck, Clock, ShieldAlert
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { Link, useOutletContext } from 'react-router-dom';
import { DeleteRecordsTab } from './DeleteRecordsTab';
import { PaymentSettingsTab } from './PaymentSettingsTab';
import { SCHOOL_NAME, SCHOOL_SHORT_NAME } from '../../config/branding';

type SettingsSection = 'system' | 'users' | 'payments' | 'delete';

// Framer Motion easing for smooth, "live website" style entrances.
const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const tabTransition = { duration: 0.28, ease: EASE_OUT };

export const SettingsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SettingsSection>('system');
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const { setDynamicTitle } = (useOutletContext() as { setDynamicTitle?: (title: string) => void }) || {};

  useEffect(() => {
    if (setDynamicTitle) {
      const titles: Record<SettingsSection, string> = {
        system: 'School Branding & System Config',
        users: 'Roles & User Access',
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

  // Users Management States
  const [users, setUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [usersPage, setUsersPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  // User Form Modal States
  const [showModal, setShowModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState('ADMIN');
  const [formPhone, setFormPhone] = useState('');
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [showFormPasswordText, setShowFormPasswordText] = useState(false);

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

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res: any = await api.get('/api/users', {
        params: {
          page: usersPage,
          limit: 8,
          search: userSearch,
          role: userRoleFilter,
        },
      });
      setUsers(Array.isArray(res.data) ? res.data : (res.data?.data || []));
      setTotalUsers((res.data as any)?.meta?.total || 0);
    } catch (e) {
      console.error(e);
      toast.error('Failed to load users directory');
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchSettings();
    fetchUsers();
  }, []);

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    }
  }, [activeTab, usersPage, userRoleFilter]);

  useEffect(() => {
    if (activeTab !== 'users') return;
    const timer = setTimeout(() => {
      setUsersPage(1);
      fetchUsers();
    }, 400);
    return () => clearTimeout(timer);
  }, [userSearch]);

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

  const handleOpenCreateModal = () => {
    setSelectedUser(null);
    setFormName('');
    setFormEmail('');
    setFormPassword('');
    setFormRole('ADMIN');
    setFormPhone('');
    setShowFormPasswordText(false);
    setShowModal(true);
  };

  const handleOpenEditModal = (user: any) => {
    setSelectedUser(user);
    setFormName(user.name);
    setFormEmail(user.email);
    setFormPassword(user.plainPassword || (user.role === 'STUDENT' ? 'Student2026' : ''));
    setFormRole(user.role);
    setFormPhone(user.phone || '');
    setShowFormPasswordText(true);
    setShowModal(true);
  };

  const handleExportPasswordsPDF = async () => {
    setIsExportingPDF(true);
    try {
      const res: any = await api.get('/api/students/export-credentials');
      const students: any[] = res.data?.data || res.data || [];
      if (!students.length) {
        toast.error('No student credentials found to export');
        return;
      }

      const { default: jsPDF } = await import('jspdf');
      const autoTableModule: any = await import('jspdf-autotable');
      const autoTable = autoTableModule.default || autoTableModule;

      const doc = new jsPDF();
      const title = schoolName || SCHOOL_SHORT_NAME;

      doc.setFontSize(18);
      doc.setTextColor(30, 27, 75);
      doc.text(title, 14, 15);

      doc.setFontSize(12);
      doc.setTextColor(100);
      doc.text('Student Login Credentials Report (Class-wise)', 14, 23);
      doc.setFontSize(9);
      doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN')}`, 14, 28);

      const grouped: { [key: string]: any[] } = {};
      students.forEach(st => {
        const cls = st.className || 'Unassigned';
        if (!grouped[cls]) grouped[cls] = [];
        grouped[cls].push(st);
      });

      let startY = 35;

      Object.keys(grouped).forEach((className) => {
        if (startY > 250) {
          doc.addPage();
          startY = 15;
        }

        doc.setFontSize(12);
        doc.setTextColor(37, 99, 235);
        doc.setFont('helvetica', 'bold');
        doc.text(`Class: ${className}`, 14, startY);
        startY += 4;

        const tableData = grouped[className].map((st, idx) => [
          idx + 1,
          st.name,
          st.loginId,
          st.password,
        ]);

        autoTable(doc, {
          startY: startY,
          head: [['S.No', 'Student Name', 'Login Details (ID)', 'Password']],
          body: tableData,
          theme: 'grid',
          headStyles: { fillColor: [30, 27, 75], textColor: [255, 255, 255], fontStyle: 'bold' },
          styles: { fontSize: 9, cellPadding: 3 },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          margin: { left: 14, right: 14 },
        });

        startY = (doc as any).lastAutoTable.finalY + 10;
      });

      doc.save(`Student_Passwords_${new Date().toISOString().slice(0, 10)}.pdf`);
      toast.success('Students credentials PDF downloaded successfully!');
    } catch (e: any) {
      console.error(e);
      toast.error('Failed to export PDF');
    } finally {
      setIsExportingPDF(false);
    }
  };

  const handleSaveUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingUser(true);
    try {
      const payload: any = {
        name: formName,
        email: formEmail,
        role: formRole,
        phone: formPhone || null,
      };
      if (formPassword) payload.password = formPassword;

      if (selectedUser) {
        await api.put(`/api/users/${selectedUser.id}`, payload);
        toast.success('User updated successfully!');
      } else {
        if (!formPassword) {
          toast.error('Password is required for new user account');
          setIsSavingUser(false);
          return;
        }
        await api.post('/api/users', payload);
        toast.success('New user account registered successfully!');
      }
      setShowModal(false);
      fetchUsers();
    } catch (error: any) {
      toast.error(error.message || 'Error saving user details');
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Are you sure you want to deactivate this user account?')) return;
    try {
      await api.delete(`/api/users/${userId}`);
      toast.success('User account deactivated successfully');
      fetchUsers();
    } catch (error: any) {
      toast.error(error.message || 'Failed to deactivate user');
    }
  };

  const handleHardDeleteUser = async (userId: string) => {
    if (!window.confirm('WARNING: Are you sure you want to PERMANENTLY DELETE this user? This cannot be undone!')) return;
    try {
      await api.delete(`/api/users/${userId}?hard=true`);
      toast.success('User permanently deleted');
      fetchUsers();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete user');
    }
  };

  const navItems = useMemo(() => [
    { id: 'system' as const, label: 'Branding & Session', desc: 'School identity, contact & assets', icon: SettingsIcon, badge: currentYear },
    { id: 'users' as const, label: 'Roles & User Access', desc: 'Accounts, logins & PDF passwords', icon: Users, badge: totalUsers ? `${totalUsers}` : null },
    { id: 'payments' as const, label: 'Payment & Bank Setup', desc: 'Bank details, UPI ID & QR code', icon: CreditCard, badge: null },
    { id: 'delete' as const, label: 'Danger Zone', desc: 'Permanent record cleanup', icon: Trash2, badge: null },
  ], [currentYear, examPassMarks, totalUsers]);

  if (loadingSettings) return <LoadingSpinner size="lg" className="h-[50vh]" />;

  return (
    <div className="relative flex flex-col min-h-full bg-gradient-to-br from-slate-100 via-indigo-50/50 to-blue-50/60 text-slate-800 font-sans overflow-hidden">

      {/* Decorative ambient glow — subtle "live" background depth */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-indigo-400/25 blur-3xl" />
      <div className="pointer-events-none absolute top-32 -right-24 w-[380px] h-[380px] rounded-full bg-blue-400/20 blur-3xl" />

      {/* Unified Top Bar */}
      <PageHeader
        title="Settings & Administration"
        icon={<Shield className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/settings/website"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold transition-all"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Website CMS</span>
            </Link>
            <motion.button
              type="button"
              onClick={() => {
                fetchSettings();
                fetchUsers();
                toast.success('Settings refreshed');
              }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-xs font-extrabold shadow-sm transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </motion.button>
          </div>
        }
      />

      <div className="relative p-3 sm:p-5 lg:p-6 w-full space-y-5">

        {/* ── HORIZONTAL SEGMENTED NAVIGATION BAR (FULL-WIDTH MODERN DESIGN) ── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE_OUT }}
          className="bg-white/85 backdrop-blur-xl rounded-2xl border border-white/60 ring-1 ring-slate-200/70 shadow-[0_12px_40px_-18px_rgba(79,70,229,0.4)] p-2 flex items-center gap-2 overflow-x-auto scrollbar-none"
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
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                className={`relative flex-1 min-w-fit px-4 py-2.5 rounded-xl flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap transition-colors duration-200 ${
                  isActive
                    ? 'text-white'
                    : isDanger
                    ? 'text-rose-700 hover:bg-rose-50'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-indigo-700'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="settings-active-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className={`absolute inset-0 rounded-xl ${
                      isDanger
                        ? 'bg-gradient-to-r from-rose-600 to-pink-600 shadow-md shadow-rose-500/30'
                        : 'bg-gradient-to-r from-indigo-600 to-blue-600 shadow-md shadow-indigo-500/30'
                    }`}
                  />
                )}
                <Icon className={`relative z-10 w-4 h-4 shrink-0 ${isActive ? 'text-white' : isDanger ? 'text-rose-500' : 'text-indigo-600'}`} />
                <span className="relative z-10 text-xs sm:text-sm font-extrabold">{item.label}</span>
                {item.badge && (
                  <span className={`relative z-10 px-2 py-0.5 rounded-full text-[10px] font-black ${
                    isActive ? 'bg-white/25 text-white' : 'bg-indigo-50 text-indigo-700 border border-indigo-200/70'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </motion.button>
            );
          })}
        </motion.div>

        {/* ── FULL-WIDTH SETTINGS WORKSPACE ── */}
        <div className="w-full">
          <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={tabTransition}
            className="w-full space-y-5"
          >

            {/* ── TAB 1: BRANDING, CONTACT & ASSETS (2-COLUMN STUDIO WITH LIVE PREVIEW) ── */}
            {activeTab === 'system' && (
              <motion.form
                onSubmit={(e) => handleSaveSettings(e, 'Branding & system settings saved!')}
                className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
              >
                {/* LEFT 8 COLS: Forms */}
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.04 }}
                  className="lg:col-span-8 space-y-5"
                >
                {/* School Branding & Session Card */}
                <div className="group bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_24px_-16px_rgba(15,23,42,0.25)] hover:shadow-[0_18px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/80 transition-all duration-300 overflow-hidden">
                  <div className="relative overflow-hidden bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-500 px-6 py-4 flex items-center justify-between">
                    <div className="pointer-events-none absolute -top-10 -right-6 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
                    <div className="relative flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 text-white flex items-center justify-center backdrop-blur-sm group-hover:scale-105 transition-transform duration-300">
                        <School className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-base sm:text-lg font-black text-white">School Identity &amp; Academic Session</h2>
                        <p className="text-xs text-white/80 font-medium">Appears across Report Cards, Admit Cards, Receipts &amp; Certificates</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                        School Branding Name *
                      </label>
                      <div className="relative">
                        <School className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          placeholder={`e.g. ${SCHOOL_NAME}`}
                          value={schoolName}
                          onChange={(e) => setSchoolName(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                        Academic Tagline / Subtitle
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. (IIT-JEE / NEET Foundation – Olympiads)"
                        value={schoolSubtitle}
                        onChange={(e) => setSchoolSubtitle(e.target.value)}
                        className="w-full px-4 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:bg-white transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                        Active Academic Session
                      </label>
                      <div className="relative">
                        <CalendarDays className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <select
                          value={currentYear}
                          onChange={(e) => setCurrentYear(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-sm font-extrabold text-slate-800 focus:bg-white transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none cursor-pointer"
                        >
                          {academicYearsList.map(yr => (
                            <option key={yr} value={yr}>{yr}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                        Official Website URL
                      </label>
                      <div className="relative">
                        <Globe className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="https://yourschool.edu.in"
                          value={realWebsite}
                          onChange={(e) => setRealWebsite(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                        Office Telephone
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="+91 98765 43210"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:bg-white transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                        Office Email
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          placeholder="admin@yourschool.edu.in"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                        />
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                        Campus Physical Address
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-indigo-500 absolute left-3.5 top-3" />
                        <textarea
                          rows={2}
                          placeholder="Full campus address..."
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none resize-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Institution Logo & Signatures Card */}
                <div className="group bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_24px_-16px_rgba(15,23,42,0.25)] hover:shadow-[0_18px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/80 transition-all duration-300 overflow-hidden">
                  <div className="relative overflow-hidden bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 px-6 py-4 flex items-center gap-3">
                    <div className="pointer-events-none absolute -top-10 -right-6 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
                    <div className="relative w-11 h-11 rounded-2xl bg-white/15 border border-white/25 text-white flex items-center justify-center backdrop-blur-sm group-hover:scale-105 transition-transform duration-300">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <div className="relative">
                      <h3 className="text-base font-black text-white">Official Logo &amp; Signature URLs</h3>
                      <p className="text-xs text-white/85 font-medium">Printed on Admit Cards, ID Cards &amp; Official Progress Reports</p>
                    </div>
                  </div>

                  <div className="p-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                        School Logo URL
                      </label>
                      <input
                        type="text"
                        placeholder="/uploads/logo.png or https://..."
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                        Principal Signature URL
                      </label>
                      <input
                        type="text"
                        placeholder="/uploads/principal-sign.png"
                        value={principalSignatureUrl}
                        onChange={(e) => setPrincipalSignatureUrl(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                        Class Teacher Signature URL
                      </label>
                      <input
                        type="text"
                        placeholder="/uploads/teacher-sign.png"
                        value={teacherSignatureUrl}
                        onChange={(e) => setTeacherSignatureUrl(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex justify-end">
                    <motion.button
                      type="submit"
                      disabled={isSaving}
                      whileHover={isSaving ? undefined : { scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 px-7 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:opacity-95 text-white text-xs sm:text-sm font-extrabold rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSaving ? 'Saving...' : 'Save Branding & System Config'}</span>
                    </motion.button>
                  </div>
                  </div>
                </div>
                </motion.div>

                {/* RIGHT 4 COLS: Live Institution Identity Card Preview */}
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.12 }}
                  className="lg:col-span-4 lg:sticky lg:top-4 space-y-4"
                >
                  <div className="group bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_24px_-16px_rgba(15,23,42,0.25)] hover:shadow-[0_18px_50px_-24px_rgba(79,70,229,0.35)] hover:border-indigo-200/80 transition-all duration-300 overflow-hidden">
                    <div className="px-5 py-3 border-b border-indigo-100/70 bg-gradient-to-r from-indigo-600 to-blue-600 flex items-center justify-between">
                      <span className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-white/90">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                        </span>
                        Live Brand Card
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white border border-white/25 text-[10px] font-black backdrop-blur-sm">
                        {currentYear}
                      </span>
                    </div>
                    <div className="p-5 space-y-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200 p-1.5 flex items-center justify-center shrink-0 overflow-hidden group-hover:scale-105 transition-transform duration-300">
                          <img
                            src={logoUrl || '/logo.png'}
                            alt="School Logo"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                            {schoolName || SCHOOL_NAME}
                          </h3>
                          <p className="text-[11px] font-semibold text-indigo-600 mt-0.5 truncate">
                            {schoolSubtitle || 'Academic Excellence'}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2 text-xs">
                        <div className="flex items-center gap-2 text-slate-700">
                          <Phone className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span className="font-semibold truncate">{phone || 'Not configured'}</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-700">
                          <Mail className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span className="font-semibold truncate">{email || 'Not configured'}</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-700">
                          <Globe className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span className="font-semibold truncate">{realWebsite || 'Not configured'}</span>
                        </div>
                        <div className="flex items-start gap-2 text-slate-700">
                          <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                          <span className="font-medium leading-snug">{address || 'Campus address not set'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.form>
            )}

            {/* ── TAB 3: ROLES, USERS & CREDENTIALS ── */}
            {activeTab === 'users' && (
              <div className="space-y-4 animate-fade-in">
                {/* Action Header */}
                <div className="bg-white/85 backdrop-blur-xl p-4 rounded-2xl border border-indigo-100/80 shadow-[0_8px_30px_-16px_rgba(79,70,229,0.22)] flex flex-col lg:flex-row gap-3 justify-between items-center">
                  <div className="relative w-full lg:w-80">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search by name, email or ID..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 focus:bg-white transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 w-full lg:w-auto justify-end">
                    <select
                      value={userRoleFilter}
                      onChange={(e) => {
                        setUsersPage(1);
                        setUserRoleFilter(e.target.value);
                      }}
                      className="bg-[#F8FAFF] border border-indigo-100 rounded-xl px-3.5 py-2 text-xs font-extrabold text-slate-700 outline-none transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
                    >
                      <option value="">All Roles</option>
                      <option value="SUPER_ADMIN">Super Admin</option>
                      <option value="ADMIN">Admin</option>
                      <option value="TEACHER">Teacher</option>
                      <option value="ACCOUNTANT">Accountant</option>
                      <option value="STUDENT">Student</option>
                    </select>

                    <motion.button
                      type="button"
                      onClick={handleExportPasswordsPDF}
                      disabled={isExportingPDF}
                      whileHover={isExportingPDF ? undefined : { scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      className="bg-[#ECFDF5] hover:bg-[#D1FAE5] text-emerald-700 border border-emerald-200 font-extrabold py-2 px-4 rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <FileText className="w-4 h-4" />
                      <span>{isExportingPDF ? 'Exporting PDF...' : 'Export Passwords PDF'}</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      onClick={handleOpenCreateModal}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      className="bg-gradient-to-r from-[#4F46E5] to-[#6D28D9] hover:opacity-95 text-white font-extrabold py-2 px-4 rounded-xl text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Create User</span>
                    </motion.button>
                  </div>
                </div>

                {/* User Table list */}
                {loadingUsers ? (
                  <div className="flex justify-center items-center h-64 bg-white rounded-[24px] border border-slate-200/80">
                    <LoadingSpinner size="lg" />
                  </div>
                ) : (
                  <div className="bg-white border border-indigo-100/80 rounded-2xl shadow-[0_10px_40px_-22px_rgba(79,70,229,0.28)] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs sm:text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-gradient-to-r from-indigo-50 via-blue-50 to-sky-50 border-b border-slate-200 text-[#1E293B] font-black text-[11px] uppercase tracking-wider">
                            <th className="px-5 py-3.5">Name</th>
                            <th className="px-5 py-3.5">Login Details</th>
                            <th className="px-5 py-3.5">Password</th>
                            <th className="px-5 py-3.5">Role</th>
                            <th className="px-5 py-3.5">Status</th>
                            <th className="px-5 py-3.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {users.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-12 text-center text-slate-400 font-bold text-xs">
                                No matching users found.
                              </td>
                            </tr>
                          ) : (
                            users.map((user, rowIdx) => (
                              <motion.tr
                                key={user.id}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.3, ease: EASE_OUT, delay: Math.min(rowIdx * 0.03, 0.25) }}
                                className="hover:bg-indigo-50/50 transition-colors"
                              >
                                <td className="px-5 py-3.5 font-extrabold text-slate-900">{user.name}</td>
                                <td className="px-5 py-3.5 text-xs text-slate-600 font-semibold">{user.email}</td>
                                <td className="px-5 py-3.5">
                                  <span className="font-mono font-bold text-indigo-800 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 text-xs">
                                    {user.plainPassword || (user.role === 'STUDENT' ? 'Student2026' : '••••••••')}
                                  </span>
                                </td>
                                <td className="px-5 py-3.5">
                                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                                    user.role === 'SUPER_ADMIN' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                    user.role === 'ADMIN' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                                    user.role === 'TEACHER' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                    user.role === 'ACCOUNTANT' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                                    'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  }`}>
                                    {user.role}
                                  </span>
                                </td>
                                <td className="px-5 py-3.5">
                                  <span className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${user.isActive ? 'text-emerald-600' : 'text-rose-600'}`}>
                                    <span className={`w-2 h-2 rounded-full ${user.isActive ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                    <span>{user.isActive ? 'Active' : 'Inactive'}</span>
                                  </span>
                                </td>
                                <td className="px-5 py-3.5 text-right">
                                  <div className="flex justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditModal(user)}
                                      className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-all cursor-pointer"
                                      title="Edit User"
                                    >
                                      <Edit className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteUser(user.id)}
                                      disabled={!user.isActive}
                                      className="p-2 rounded-xl text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-all cursor-pointer disabled:opacity-30"
                                      title="Deactivate User"
                                    >
                                      <UserX className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleHardDeleteUser(user.id)}
                                      className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                                      title="Permanent Delete"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </motion.tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination */}
                    {totalUsers > 8 && (
                      <div className="flex items-center justify-between px-5 py-3.5 bg-[#F8FAFF] border-t border-indigo-100">
                        <button
                          type="button"
                          disabled={usersPage === 1}
                          onClick={() => setUsersPage(p => Math.max(1, p - 1))}
                          className="px-3.5 py-1.5 bg-white border border-indigo-100 rounded-xl text-xs font-extrabold text-slate-700 disabled:opacity-50 hover:bg-indigo-50 transition-colors cursor-pointer"
                        >
                          Previous
                        </button>
                        <span className="text-xs font-extrabold text-slate-500">
                          Page {usersPage} of {Math.ceil(totalUsers / 8)} ({totalUsers} Total)
                        </span>
                        <button
                          type="button"
                          disabled={usersPage * 8 >= totalUsers}
                          onClick={() => setUsersPage(p => p + 1)}
                          className="px-3.5 py-1.5 bg-white border border-indigo-100 rounded-xl text-xs font-extrabold text-slate-700 disabled:opacity-50 hover:bg-indigo-50 transition-colors cursor-pointer"
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ── TAB 4: PAYMENT & UPI SETUP ── */}
            {activeTab === 'payments' && (
              <div className="animate-fade-in">
                <PaymentSettingsTab />
              </div>
            )}

            {/* ── TAB 5: DANGER ZONE ── */}
            {activeTab === 'delete' && (
              <div className="animate-fade-in">
                <DeleteRecordsTab />
              </div>
            )}

          </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ── USER FORM MODAL (LIGHT THEME) ── */}
      <AnimatePresence>
      {showModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-indigo-950/40 backdrop-blur-sm"
        >
          <div className="fixed inset-0" onClick={() => setShowModal(false)} />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.24, ease: EASE_OUT }}
            className="relative w-full max-w-md bg-white rounded-3xl shadow-[0_40px_80px_-20px_rgba(30,27,75,0.45)] p-6 sm:p-7 border border-indigo-100 z-10"
          >
            <div className="mb-5 pb-3 border-b border-slate-100">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/25">
                  <Shield className="w-4 h-4" />
                </span>
                <span>{selectedUser ? 'Edit User Account' : 'Create User Account'}</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                Configure profile details, login ID, and role access
              </p>
            </div>

            <form onSubmit={handleSaveUserSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                  placeholder="e.g. Principal John Doe"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                  Login ID (Email / Student ID)
                </label>
                <input
                  type="text"
                  required
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                  placeholder="e.g. principal@yourschool.edu.in"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                  Password {selectedUser && <span className="text-slate-400 font-normal normal-case">(Leave blank to keep existing)</span>}
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showFormPasswordText ? 'text' : 'password'}
                    required={!selectedUser}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-800 focus:bg-white transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    placeholder="e.g. Student2026"
                  />
                  <button
                    type="button"
                    onClick={() => setShowFormPasswordText(!showFormPasswordText)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-indigo-600 cursor-pointer"
                  >
                    {showFormPasswordText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                    Security Role
                  </label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-xs font-extrabold text-slate-800 focus:bg-white transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 outline-none cursor-pointer"
                  >
                    <option value="SUPER_ADMIN">Super Admin</option>
                    <option value="ADMIN">Admin</option>
                    <option value="TEACHER">Teacher</option>
                    <option value="ACCOUNTANT">Accountant</option>
                    <option value="STUDENT">Student</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                    Phone (Optional)
                  </label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8FAFF] border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white transition-colors duration-200 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    placeholder="+91-XXXXXXXXXX"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingUser}
                  className="flex-1 py-2.5 bg-gradient-to-r from-[#4F46E5] to-[#6D28D9] hover:opacity-95 text-white text-xs font-extrabold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingUser ? 'Saving...' : 'Save User'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
};

export default SettingsPage;
