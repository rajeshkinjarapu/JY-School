import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '../../hooks/useAuth';
import { login as loginApi } from '../../api/auth';
import api from '../../api/axios';
import { useNavigate, Link, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Eye, EyeOff, Lock, User, LogIn, MessageCircle,
  GraduationCap, Users, CalendarCheck, Coins, ClipboardCheck, Megaphone,
  CalendarClock, Bus, Smartphone, BookOpen,
  ShieldCheck, Database, Cloud,
} from 'lucide-react';
import type { TenantBranding } from '../../types';
import { SCHOOL_SHORT_NAME, setDocumentFavicon } from '../../config/branding';
import { getPhotoUrl } from '../../utils/photo';

const loginSchema = z.object({
  email: z.string().min(1, 'Username or Email is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const ADMIN_WHATSAPP_NUMBER = '919502924437';
const ADMIN_WHATSAPP_MESSAGE = encodeURIComponent(
  `Hello ${SCHOOL_SHORT_NAME} Administrator, I am contacting you from the ${SCHOOL_SHORT_NAME} website login page. I need assistance with my ERP login account.`
);
const ADMIN_WHATSAPP_URL = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${ADMIN_WHATSAPP_MESSAGE}`;

const NAVY = '#0b2b5e';
const NAVY_LIGHT = '#123a80';
const GOLD = '#f5c542';

const FEATURES = [
  { icon: GraduationCap, label: 'Academic\nManagement' },
  { icon: Users, label: 'Student & Staff\nInformation' },
  { icon: CalendarCheck, label: 'Attendance\nManagement' },
  { icon: Coins, label: 'Fees & Finance\nManagement' },
  { icon: ClipboardCheck, label: 'Examinations\n& Reports' },
  { icon: Megaphone, label: 'Communication\n(Parents & Teachers)' },
  { icon: CalendarClock, label: 'Timetable\n& Scheduling' },
  { icon: Bus, label: 'Transport\nManagement' },
  { icon: BookOpen, label: 'Homework &\nStudy Portal' },
  { icon: Smartphone, label: 'Mobile Apps\n(All Roles)' },
];

const SECURE_ITEMS = [
  { icon: ShieldCheck, label: 'SSL Secured' },
  { icon: Database, label: 'Data Protected' },
  { icon: Cloud, label: 'Real-time Sync' },
];

export const LoginPage: React.FC = () => {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const { schoolSlug } = useParams<{ schoolSlug?: string }>();
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isDemoPortal =
    import.meta.env.VITE_DEMO_MODE === 'true' ||
    (typeof window !== 'undefined' &&
      (window.location.port === '19997' || window.location.hostname.toLowerCase().includes('demo')));

  const [activeTenant, setActiveTenant] = useState<TenantBranding | null>(null);
  const requestedSlug = (schoolSlug || searchParams.get('school') || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
  const [tenantLoading, setTenantLoading] = useState<boolean>(Boolean(requestedSlug && !isDemoPortal));
  const [tenantNotFound, setTenantNotFound] = useState<string | null>(null);
  const isDemoTenantActive = Boolean(
    activeTenant && !activeTenant.isPrimary && activeTenant.schoolCode === 'DEMO'
  );
  const isTenantPortalRequested = Boolean(requestedSlug && !isDemoPortal);
  const showQuickDemoLogin = isDemoPortal || isDemoTenantActive || requestedSlug === 'DEMO';

  useEffect(() => {
    try {
      const lockMsg = sessionStorage.getItem('tenant_lock_notice');
      if (lockMsg) {
        toast.error(lockMsg, { duration: 6000 });
        sessionStorage.removeItem('tenant_lock_notice');
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (activeTenant && !activeTenant.isPrimary && activeTenant.schoolName) {
      document.title = activeTenant.schoolName;
      setDocumentFavicon(activeTenant.logoUrl ? getPhotoUrl(activeTenant.logoUrl) : '/logo.png');
    } else if (isDemoPortal || requestedSlug === 'DEMO') {
      document.title = 'RAJESH INTERNATIONAL ACADEMY';
      setDocumentFavicon('/logo.png');
    } else if (requestedSlug) {
      document.title = requestedSlug;
      setDocumentFavicon('/logo.png');
    } else if (!tenantLoading) {
      document.title = 'JY School';
      setDocumentFavicon('/logo.png');
    }
  }, [activeTenant, requestedSlug, isDemoPortal, tenantLoading]);

  useEffect(() => {
    if (isDemoPortal) {
      setActiveTenant(null);
      setTenantLoading(false);
      setTenantNotFound(null);
      return;
    }

    let cancelled = false;
    const rawSlug = (schoolSlug || searchParams.get('school') || '').trim();

    const resolveBranding = async () => {
      if (rawSlug) {
        const clean = rawSlug.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
        if (!clean) {
          if (!cancelled) {
            setActiveTenant(null);
            setTenantLoading(false);
            setTenantNotFound(null);
          }
          return;
        }
        if (!cancelled) {
          setTenantLoading(true);
          setTenantNotFound(null);
        }
        try {
          const res: any = await api.get(`/api/saas/tenant-info/${encodeURIComponent(clean)}`);
          const tenant: TenantBranding | undefined = res?.data?.tenant || res?.tenant;
          if (!cancelled) {
            if (tenant) {
              setActiveTenant(tenant);
              setTenantNotFound(null);
            } else {
              setActiveTenant(null);
              setTenantNotFound(clean);
              toast.error(`School portal "${clean}" not found`);
            }
          }
        } catch {
          if (!cancelled) {
            setActiveTenant(null);
            setTenantNotFound(clean);
            toast.error(`School portal "${clean}" not found`);
          }
        } finally {
          if (!cancelled) setTenantLoading(false);
        }
        return;
      }

      // Automatic Subdomain / Custom Domain Detection (no School Code entry needed)
      const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
      const isRawIpOrLocal = !host || host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host);
      if (isRawIpOrLocal) {
        if (!cancelled) {
          setActiveTenant(null);
          setTenantLoading(false);
          setTenantNotFound(null);
          localStorage.removeItem('tenant_branding');
        }
        return;
      }

      if (!cancelled) setTenantLoading(true);
      try {
        const res: any = await api.get(`/api/saas/tenant-by-host?host=${encodeURIComponent(host)}`);
        const tenant: TenantBranding | undefined = res?.data?.tenant || res?.tenant;
        if (!cancelled) {
          setActiveTenant(tenant || null);
          if (!tenant) localStorage.removeItem('tenant_branding');
        }
      } catch {
        if (!cancelled) {
          setActiveTenant(null);
          localStorage.removeItem('tenant_branding');
        }
      } finally {
        if (!cancelled) setTenantLoading(false);
      }
    };

    resolveBranding();
    return () => {
      cancelled = true;
    };
  }, [schoolSlug, searchParams, isDemoPortal]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const isSaasMode = localStorage.getItem('saas_portal_mode') === 'true';
    if (requestedSlug) {
      // Only auto-redirect if the active session belongs to the requested school portal
      const sessionCode = (user?.tenant?.schoolCode || '').toUpperCase();
      if (isSaasMode || sessionCode !== requestedSlug) {
        return;
      }
    }
    if (user?.role === 'GROUP_CHAIRMAN') {
      navigate('/chairman', { replace: true });
    } else {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, user, navigate, requestedSlug]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const handleQuickDemoLogin = async (demoEmail: string) => {
    setValue('email', demoEmail);
    setValue('password', 'Demo@123');
    await onSubmit({ email: demoEmail, password: 'Demo@123' });
  };

  const onSubmit = async (values: LoginFormValues) => {
    setIsSubmitting(true);
    try {
      const payload = {
        ...values,
        ...(activeTenant?.schoolCode ? { schoolCode: activeTenant.schoolCode } : {}),
      };
      const response: any = await loginApi(payload);
      const accessToken =
        response?.accessToken ||
        response?.data?.accessToken ||
        response?.data?.data?.accessToken ||
        response?.token;

      const refreshToken =
        response?.refreshToken ||
        response?.data?.refreshToken ||
        response?.data?.data?.refreshToken;

      let authUser =
        response?.user ||
        response?.data?.user ||
        response?.data?.data?.user;

      if (accessToken) {
        if (!authUser) {
          try {
            const meRes: any = await api.get('/api/auth/me');
            authUser = meRes?.data?.data || meRes?.data || meRes;
          } catch (e) {
            console.warn('Failed to fetch user profile after login:', e);
          }
        }

        login(accessToken, refreshToken, authUser || { role: 'STUDENT', name: 'User' });
        toast.success(`Welcome back, ${authUser?.name || 'User'}!`);
        if (authUser?.role === 'GROUP_CHAIRMAN') {
          navigate('/chairman', { replace: true });
        } else {
          navigate('/dashboard', { replace: true });
        }
      } else {
        toast.error(response?.message || 'Login response format error. Please try again.');
      }
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Login failed. Please check your credentials.';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen w-full grid grid-cols-1 lg:grid-cols-[minmax(0,65fr)_minmax(380px,35fr)] font-sans bg-slate-50 lg:overflow-hidden">

      {/* ══════════════════════════════════════════════════════
          LEFT PANEL (65%) — Navy & Gold Brand / School Management
      ══════════════════════════════════════════════════════ */}
      <div
        className="flex flex-col justify-center relative overflow-hidden px-6 sm:px-8 xl:px-12 py-8 lg:py-6 pb-20 lg:pb-24 text-white order-2 lg:order-1 lg:h-full"
        style={{ background: `linear-gradient(135deg, #08193a 0%, ${NAVY} 45%, ${NAVY_LIGHT} 100%)` }}
      >
        {/* Gold ribbon accents */}
        <div
          className="absolute -top-20 -left-24 w-64 h-36 xl:w-80 xl:h-44 rotate-[-38deg] opacity-95 pointer-events-none"
          style={{ background: `linear-gradient(90deg, #fbe38a 0%, ${GOLD} 55%, #d99e12 100%)` }}
        />
        <div
          className="absolute -top-24 right-20 w-32 h-32 xl:w-40 xl:h-40 rotate-[-38deg] opacity-80 pointer-events-none"
          style={{ background: `linear-gradient(90deg, #cfe0ff 0%, #7aa8ff 100%)` }}
        />

        {/* Dotted grid */}
        <div
          className="absolute top-6 right-10 w-24 h-20 xl:top-10 xl:right-14 xl:w-32 xl:h-24 opacity-50 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(#4f8bff 1.6px, transparent 1.6px)', backgroundSize: '13px 13px' }}
        />

        {/* Brand header */}
        <div className="relative z-10 flex items-center gap-4 xl:gap-5">
          <div className="w-16 h-16 xl:w-20 xl:h-20 rounded-full bg-white p-1.5 shrink-0 shadow-lg flex items-center justify-center overflow-hidden">
            {activeTenant && !activeTenant.isPrimary ? (
              getPhotoUrl(activeTenant.logoUrl) ? (
                <img
                  src={getPhotoUrl(activeTenant.logoUrl)}
                  alt={activeTenant.schoolName}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-xl xl:text-2xl font-black tracking-tight" style={{ color: NAVY }}>
                  {(activeTenant.schoolCode || 'SC').slice(0, 4)}
                </span>
              )
            ) : isTenantPortalRequested ? (
              <span className="text-xl xl:text-2xl font-black tracking-tight" style={{ color: NAVY }}>
                {(requestedSlug || 'ERP').slice(0, 4)}
              </span>
            ) : (
              <img
                src={getPhotoUrl(activeTenant?.logoUrl) || '/logo.png'}
                alt={SCHOOL_SHORT_NAME}
                className="w-full h-full object-contain"
              />
            )}
          </div>
          <div className="w-px h-14 xl:h-16 bg-white/40" />
          <div>
            {activeTenant && !activeTenant.isPrimary ? (
              <>
                <div className="text-white/80 text-[11px] xl:text-xs font-bold tracking-[0.2em] uppercase">
                  INSTITUTION CODE: {activeTenant.schoolCode}
                </div>
                <div
                  className="text-xl xl:text-3xl font-black leading-tight tracking-tight mt-0.5"
                  style={{ color: GOLD }}
                >
                  {activeTenant.schoolName}
                </div>
                <div className="flex items-center gap-2.5 text-white/85 text-xs xl:text-sm mt-1">
                  <span className="w-6 h-px bg-white/60" />
                  {activeTenant.tagline ||
                    [activeTenant.boardType, activeTenant.city].filter(Boolean).join(' • ') ||
                    'School ERP & Academic Portal'}
                  <span className="w-6 h-px bg-white/60" />
                </div>
              </>
            ) : isTenantPortalRequested ? (
              <>
                <div className="text-white/80 text-[11px] xl:text-xs font-bold tracking-[0.2em] uppercase">
                  {tenantNotFound ? `CODE: ${tenantNotFound}` : `INSTITUTION CODE: ${requestedSlug}`}
                </div>
                <div
                  className="text-xl xl:text-3xl font-black leading-tight tracking-tight mt-0.5"
                  style={{ color: GOLD }}
                >
                  {tenantNotFound
                    ? 'PORTAL NOT FOUND'
                    : requestedSlug === 'DEMO'
                      ? 'RAJESH INTERNATIONAL ACADEMY'
                      : `${requestedSlug} PORTAL`}
                </div>
                <div className="flex items-center gap-2.5 text-white/85 text-xs xl:text-sm mt-1">
                  <span className="w-6 h-px bg-white/60" />
                  {tenantNotFound ? 'Check school code with administrator' : 'Preparing isolated ERP portal...'}
                  <span className="w-6 h-px bg-white/60" />
                </div>
              </>
            ) : (
              <>
                <div className="text-white text-base xl:text-xl font-bold tracking-wide">
                  {isDemoPortal ? 'RAJESH' : 'SRI VENKATESWARA'}
                </div>
                <div
                  className={`${isDemoPortal ? 'text-xl xl:text-3xl' : 'text-2xl xl:text-4xl'} font-black leading-tight tracking-tight`}
                  style={{ color: GOLD }}
                >
                  {isDemoPortal ? 'INTERNATIONAL ACADEMY' : 'JY SCHOOL'}
                </div>
                <div className="flex items-center gap-2.5 text-white/85 text-xs xl:text-sm mt-1">
                  <span className="w-6 h-px bg-white/60" />
                  School ERP &amp; Academic Portal
                  <span className="w-6 h-px bg-white/60" />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Heading */}
        <div className="relative z-10 mt-4 xl:mt-6">
          <h1 className="text-2xl xl:text-3xl font-black leading-tight">A Complete</h1>
          <h1 className="text-2xl sm:text-3xl xl:text-4xl font-black leading-tight" style={{ color: GOLD }}>
            School Management Solution
          </h1>
          <svg width="200" height="14" viewBox="0 0 230 16" className="mt-1 xl:w-[230px]" fill="none">
            <path d="M3 9 Q 115 -8 227 7" stroke={GOLD} strokeWidth="6" strokeLinecap="round" />
          </svg>
        </div>

        {/* 5×2 Feature cards (10 Cards — 5 per line) */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 xl:gap-3 mt-5 xl:mt-7">
          {FEATURES.map((item) => (
            <div
              key={item.label}
              className="bg-white/10 border border-white/15 rounded-2xl px-2.5 py-3.5 xl:py-5 flex flex-col items-center justify-center text-center gap-2 backdrop-blur-sm hover:bg-white/15 transition-colors"
            >
              <div className="w-9 h-9 xl:w-10 xl:h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                <item.icon className="w-4 h-4 xl:w-5 xl:h-5" style={{ color: GOLD }} strokeWidth={1.8} />
              </div>
              <span className="text-[11px] xl:text-xs font-bold leading-snug whitespace-pre-line">{item.label}</span>
            </div>
          ))}
        </div>

        {/* Bottom waves */}
        <svg
          className="absolute bottom-0 left-0 w-full h-16 xl:h-24 pointer-events-none"
          viewBox="0 0 600 120"
          preserveAspectRatio="none"
        >
          <path d="M0 92 C 150 42, 360 132, 600 62 L600 120 L0 120 Z" fill="#3b82f6" opacity="0.5" />
          <path d="M0 106 C 180 62, 380 140, 600 88 L600 120 L0 120 Z" fill={GOLD} />
        </svg>
      </div>

      {/* ══════════════════════════════════════════════════════
          RIGHT PANEL (35%) — Full-Height Login Card
      ══════════════════════════════════════════════════════ */}
      <div className="bg-[#eef2fb] p-3 sm:p-4 order-1 lg:order-2 lg:h-full flex flex-col">
        <div className="w-full flex-1 bg-white rounded-3xl shadow-2xl ring-1 ring-slate-200/70 px-6 sm:px-8 py-5 xl:py-6 flex flex-col justify-between overflow-y-auto">

          {/* Top Logo + School Name + Welcome */}
          <div className="flex flex-col items-center text-center pt-1">
            <div className="w-14 h-14 xl:w-16 xl:h-16 rounded-full bg-white p-1 shadow ring-1 ring-slate-200 flex items-center justify-center overflow-hidden">
              {activeTenant && !activeTenant.isPrimary ? (
                getPhotoUrl(activeTenant.logoUrl) ? (
                  <img
                    src={getPhotoUrl(activeTenant.logoUrl)}
                    alt={activeTenant.schoolName}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-base font-black tracking-tight" style={{ color: NAVY }}>
                    {(activeTenant.schoolCode || 'SC').slice(0, 4)}
                  </span>
                )
              ) : isTenantPortalRequested ? (
                <span className="text-base font-black tracking-tight" style={{ color: NAVY }}>
                  {(requestedSlug || 'ERP').slice(0, 4)}
                </span>
              ) : (
                <img
                  src={getPhotoUrl(activeTenant?.logoUrl) || '/logo.png'}
                  alt={SCHOOL_SHORT_NAME}
                  className="w-full h-full object-contain"
                />
              )}
            </div>

            {activeTenant && !activeTenant.isPrimary ? (
              <>
                <div
                  className="text-lg sm:text-xl font-black tracking-tight leading-tight text-center mt-2.5"
                  style={{ color: NAVY }}
                >
                  {activeTenant.schoolName}
                </div>
                {activeTenant.city && (
                  <div className="text-xs font-medium text-slate-500 mt-1 text-center">
                    {activeTenant.city}
                  </div>
                )}
              </>
            ) : isTenantPortalRequested ? (
              <>
                <div
                  className="text-lg sm:text-xl font-black tracking-tight leading-tight text-center mt-2.5"
                  style={{ color: NAVY }}
                >
                  {tenantNotFound
                    ? 'Portal Not Found'
                    : requestedSlug === 'DEMO'
                      ? 'RAJESH INTERNATIONAL ACADEMY'
                      : `${requestedSlug} PORTAL`}
                </div>
                {(tenantLoading || tenantNotFound) && (
                  <div className="text-xs font-medium text-slate-500 mt-1 text-center">
                    {tenantLoading ? 'Loading...' : 'School portal not found'}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="text-sm xl:text-base font-black tracking-wide mt-2" style={{ color: NAVY }}>
                  {isDemoPortal ? 'RAJESH' : 'SRI VENKATESWARA'}
                </div>
                <div
                  className={`${isDemoPortal ? 'text-xl xl:text-2xl' : 'text-2xl xl:text-[26px]'} font-black tracking-tight leading-tight text-center`}
                  style={{ color: NAVY }}
                >
                  {isDemoPortal ? 'INTERNATIONAL ACADEMY' : 'JY SCHOOL'}
                </div>
                <div className="flex items-center gap-2.5 mt-1">
                  <span className="w-7 h-px" style={{ background: GOLD }} />
                  <span className="text-slate-500 text-xs">School ERP &amp; Academic Portal</span>
                  <span className="w-7 h-px" style={{ background: GOLD }} />
                </div>
              </>
            )}

            <div className="mt-3">
              <h2 className="text-xl xl:text-2xl font-black leading-tight" style={{ color: NAVY }}>Welcome Back</h2>
              <p className="text-slate-500 text-xs mt-0.5">Sign in to access your school ERP dashboard</p>
            </div>
          </div>

          {/* Center Form Block */}
          <div className="my-auto py-3 w-full max-w-md mx-auto">
            {/* Client Tenant Lifecycle Status Banner (only shown on branded school URLs/subdomains) */}
            {!isDemoPortal && activeTenant && !activeTenant.isPrimary && (
              <div className="mb-3">
                {activeTenant.status === 'SUSPENDED' && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold text-center">
                    This school portal ({activeTenant.schoolCode}) is currently suspended. Contact your School Admin.
                  </div>
                )}

                {activeTenant.status !== 'SUSPENDED' && activeTenant.isExpired && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold text-center space-y-2">
                    <div>
                      {activeTenant.status === 'TRIAL' ? '14-Day Free Trial' : 'Subscription'} for{' '}
                      <strong>{activeTenant.schoolName}</strong> expired. Please renew to log in.
                    </div>
                    <a
                      href={ADMIN_WHATSAPP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Renew via WhatsApp
                    </a>
                  </div>
                )}

                {activeTenant.status === 'TRIAL' && !activeTenant.isExpired && (
                  <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold text-center">
                    14-Day Free Trial Active •{' '}
                    <strong>
                      {(activeTenant.daysRemaining ?? 0) <= 0
                        ? 'Ends today'
                        : `${activeTenant.daysRemaining} day${activeTenant.daysRemaining === 1 ? '' : 's'} remaining`}
                    </strong>
                  </div>
                )}
              </div>
            )}

            {/* Notice when currently signed into another portal */}
            {isAuthenticated && requestedSlug && (localStorage.getItem('saas_portal_mode') === 'true' || (user?.tenant?.schoolCode || '').toUpperCase() !== requestedSlug) && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-semibold text-center">
                Signed in on another portal. Sign in below to switch to{' '}
                <strong>{activeTenant?.schoolName || requestedSlug}</strong>.
              </div>
            )}

            {/* Login Form (Hidden on Live Demo Sandbox since 1-click role buttons log in directly) */}
            {!showQuickDemoLogin && (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">

              {/* Username Field */}
              <div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <User className="h-4 w-4 xl:h-5 xl:w-5 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Username or Email"
                    className={`w-full pl-10 xl:pl-12 pr-4 py-2.5 xl:py-3 border-2 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 outline-none transition-all ${
                      errors.email
                        ? 'border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                        : 'border-slate-200 bg-white focus:border-[#0b2b5e] focus:ring-4 focus:ring-[#0b2b5e]/10'
                    }`}
                    {...register('email')}
                  />
                </div>
                {errors.email && (
                  <p className="text-red-500 text-xs font-semibold mt-1 ml-1">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Password Field */}
              <div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 xl:h-5 xl:w-5 text-slate-400" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    className={`w-full pl-10 xl:pl-12 pr-11 py-2.5 xl:py-3 border-2 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 outline-none transition-all ${
                      errors.password
                        ? 'border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                        : 'border-slate-200 bg-white focus:border-[#0b2b5e] focus:ring-4 focus:ring-[#0b2b5e]/10'
                    }`}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-[#0b2b5e] transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4 xl:h-5 xl:w-5" /> : <Eye className="h-4 w-4 xl:h-5 xl:w-5" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-500 text-xs font-semibold mt-1 ml-1">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-slate-300 cursor-pointer"
                    style={{ accentColor: NAVY }}
                  />
                  <span className="text-xs xl:text-sm font-medium text-slate-700">Remember me</span>
                </label>
                <Link
                  to={
                    (activeTenant && !activeTenant.isPrimary && activeTenant.schoolCode) || requestedSlug
                      ? `/forgot-password?schoolCode=${encodeURIComponent(
                          (activeTenant?.schoolCode || requestedSlug || '').toUpperCase()
                        )}`
                      : '/forgot-password'
                  }
                  className="text-xs xl:text-sm font-bold hover:underline"
                  style={{ color: '#1d4ed8' }}
                >
                  Forgot Password?
                </Link>
              </div>

              {/* Sign In Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-6 rounded-xl text-white font-bold text-sm xl:text-base flex items-center justify-center gap-2 shadow-lg transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed"
                style={{ background: NAVY }}
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin h-4 w-4 xl:h-5 xl:w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Signing In...
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4 xl:w-5 xl:h-5" />
                    <span>Sign In to Dashboard</span>
                  </>
                )}
              </button>
            </form>
            )}

            {/* Demo Portal Quick Login (Legacy Demo URL or SaaS /s/DEMO Isolated Tenant) */}
            {showQuickDemoLogin && (
              <div className="p-5 rounded-2xl bg-slate-50 border-2 border-slate-200 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase text-slate-700">
                    {isDemoTenantActive ? 'Live Sandbox Quick Login' : 'Demo Quick Login'}
                  </span>
                  <span className="text-xs font-bold text-slate-600 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                    1-Click Access
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  {[
                    { label: 'Admin', email: 'admin@demo.school', cls: 'bg-[#0b2b5e] hover:bg-[#123a80] text-white' },
                    { label: 'Principal', email: 'principal@demo.school', cls: 'bg-indigo-600 hover:bg-indigo-700 text-white' },
                    { label: 'Teacher', email: 'teacher@demo.school', cls: 'bg-green-600 hover:bg-green-700 text-white' },
                    { label: 'Student', email: 'student@demo.school', cls: 'bg-blue-600 hover:bg-blue-700 text-white' },
                    { label: 'Accountant', email: 'accountant@demo.school', cls: 'bg-purple-600 hover:bg-purple-700 text-white' },
                    { label: 'Transport', email: 'transport@demo.school', cls: 'bg-teal-600 hover:bg-teal-700 text-white' },
                    { label: 'Security', email: 'security@demo.school', cls: 'bg-orange-600 hover:bg-orange-700 text-white' },
                    { label: 'Chairman', email: 'chairman@demo.school', cls: 'bg-amber-600 hover:bg-amber-700 text-white' },
                  ].map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleQuickDemoLogin(acc.email)}
                      className={`px-4 py-4 rounded-xl text-sm font-extrabold transition shadow-sm ${acc.cls} disabled:opacity-50 truncate cursor-pointer`}
                    >
                      {isSubmitting ? 'Signing in...' : acc.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Security & WhatsApp Support Footer */}
          <div className="w-full max-w-md mx-auto pt-2">
            <div className="flex items-center gap-3">
              <span className="flex-1 h-px bg-slate-200" />
              <span className="text-[10px] font-bold tracking-[0.22em] text-slate-400">SECURE ACCESS</span>
              <span className="flex-1 h-px bg-slate-200" />
            </div>
            <div className="grid grid-cols-3 mt-3 divide-x divide-slate-200">
              {SECURE_ITEMS.map((item) => (
                <div key={item.label} className="flex flex-col items-center gap-1 px-1.5">
                  <item.icon className="w-4 h-4 xl:w-5 xl:h-5" strokeWidth={1.7} style={{ color: NAVY }} />
                  <span className="text-[10px] xl:text-[11px] font-bold text-center leading-tight" style={{ color: NAVY }}>{item.label}</span>
                </div>
              ))}
            </div>

            <div className="mt-3.5 pt-3 border-t border-slate-100 text-center flex items-center justify-center gap-2 flex-wrap">
              {isDemoPortal || isDemoTenantActive || requestedSlug === 'DEMO' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold">
                  Isolated Demo Sandbox • Use any Quick Login above (Pass: Demo@123)
                </span>
              ) : isTenantPortalRequested || (activeTenant && !activeTenant.isPrimary) ? (
                <span className="text-xs text-slate-500">
                  Having trouble logging in? Contact your{' '}
                  <strong className="text-slate-700">{activeTenant?.schoolName || requestedSlug}</strong> Administrator.
                </span>
              ) : (
                <>
                  <span className="text-xs text-slate-500">Having trouble logging in?</span>
                  <a
                    href={ADMIN_WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 text-xs font-bold transition-all"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Contact Administrator (WhatsApp)
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
