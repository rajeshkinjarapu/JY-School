import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '../../hooks/useAuth';
import { login as loginApi } from '../../api/auth';
import api from '../../api/axios';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Eye, EyeOff, Lock, User, ArrowRight, MessageCircle,
  Users, BookOpen, TrendingUp,
} from 'lucide-react';
import { SCHOOL_SHORT_NAME } from '../../config/branding';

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

const HIGHLIGHTS = [
  { icon: Users, text: '500+ Students' },
  { icon: BookOpen, text: 'Smart Classes' },
  { icon: TrendingUp, text: 'Real-time Analytics' },
];

export const LoginPage: React.FC = () => {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isDemoPortal =
    import.meta.env.VITE_DEMO_MODE === 'true' ||
    (typeof window !== 'undefined' && window.location.port === '19997');

  useEffect(() => {
    if (isAuthenticated) {
      if (user?.role === 'GROUP_CHAIRMAN') {
        navigate('/chairman', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate]);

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
      const response: any = await loginApi(values);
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
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 font-sans bg-slate-50">

      {/* ══════════════════════════════════════════════════════
          LEFT PANEL — School Details / Brand (Beautiful & Simple)
      ══════════════════════════════════════════════════════ */}
      <div className="hidden lg:flex flex-col justify-between relative overflow-hidden bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 p-10 text-white">

        {/* Soft light accents */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-20 -left-20 w-80 h-80 bg-white/15 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-72 h-72 bg-cyan-200/20 rounded-full blur-3xl" />
        </div>

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-white p-2 shadow-lg ring-4 ring-white/40 shrink-0">
            <img src="/logo.png" alt={SCHOOL_SHORT_NAME} className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="text-white/90 text-xs font-bold tracking-[0.2em]">SRI VENKATESWARA</div>
            <div className="text-3xl font-black leading-none">JY SCHOOL</div>
            <div className="text-white/80 text-[11px] font-semibold tracking-wide mt-1">
              School ERP &amp; Academic Portal
            </div>
          </div>
        </div>

        {/* Campus Showcase */}
        <div className="relative z-10 rounded-3xl overflow-hidden shadow-2xl ring-1 ring-white/30 bg-white/10">
          <img
            src="/login-campus-showcase.svg"
            alt={`${SCHOOL_SHORT_NAME} campus`}
            className="w-full h-56 object-cover"
          />
        </div>

        {/* Description + Highlights */}
        <div className="relative z-10">
          <h1 className="text-2xl font-black leading-snug">
            A Complete <span className="text-amber-300">Digital Ecosystem</span> for Modern Education
          </h1>
          <p className="text-white/85 text-sm mt-2 leading-relaxed">
            Manage academics, attendance, fees, examinations and communication — all in one secure platform.
          </p>
          <div className="flex flex-wrap gap-2 mt-5">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.text}
                className="flex items-center gap-2 bg-white/15 backdrop-blur border border-white/25 rounded-full px-3 py-1.5"
              >
                <item.icon className="w-4 h-4 text-amber-300" />
                <span className="text-xs font-bold">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════
          RIGHT PANEL — Login Form
      ══════════════════════════════════════════════════════ */}
      <div className="flex items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-md">

          {/* Login Card */}
          <div className="bg-white rounded-2xl shadow-xl ring-1 ring-slate-200 p-8">

            {/* School Logo and Name */}
            <div className="flex flex-col items-center mb-6">
              <div className="w-20 h-20 rounded-full bg-white p-2 shadow ring-1 ring-slate-200 mb-3">
                <img src="/logo.png" alt={SCHOOL_SHORT_NAME} className="w-full h-full object-contain" />
              </div>
              <div className="text-center">
                <div className="text-blue-900 text-xs font-bold tracking-wide">SRI VENKATESWARA</div>
                <div className="text-blue-900 text-2xl font-black tracking-tight">JY SCHOOL</div>
                <div className="text-slate-500 text-xs mt-0.5">School ERP &amp; Academic Portal</div>
              </div>
            </div>

            {/* Welcome Back */}
            <div className="text-center mb-6">
              <h2 className="text-2xl font-black text-slate-900">Welcome Back</h2>
              <p className="text-slate-500 text-sm mt-1">Sign in to access your dashboard</p>
            </div>

            {/* Login Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

              {/* Username Field */}
              <div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Username or Email"
                    className={`w-full pl-10 pr-4 py-3 border-2 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 outline-none transition-all ${
                      errors.email
                        ? 'border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                        : 'border-slate-200 bg-slate-50 focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-100'
                    }`}
                    {...register('email')}
                  />
                </div>
                {errors.email && (
                  <p className="text-red-500 text-xs font-semibold mt-1.5 ml-1">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Password Field */}
              <div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    className={`w-full pl-10 pr-12 py-3 border-2 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 outline-none transition-all ${
                      errors.password
                        ? 'border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                        : 'border-slate-200 bg-slate-50 focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-100'
                    }`}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-purple-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-500 text-xs font-semibold mt-1.5 ml-1">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                  />
                  <span className="text-sm font-medium text-slate-700">Remember me</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm font-bold text-purple-600 hover:text-purple-800 hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>

              {/* Sign In Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-6 rounded-xl text-white font-black text-base bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Signing In...
                  </>
                ) : (
                  <>
                    <ArrowRight className="w-5 h-5" />
                    <span>Sign In to Dashboard</span>
                  </>
                )}
              </button>
            </form>

            {/* Demo Portal Quick Login */}
            {isDemoPortal && (
              <div className="mt-6 p-4 rounded-2xl bg-purple-50 border-2 border-purple-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-purple-800">Demo Quick Login</span>
                  <span className="text-xs font-bold text-purple-600 bg-white px-2 py-1 rounded-full">Pass: Demo@123</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Admin', email: 'admin@demo.school', cls: 'bg-purple-600 hover:bg-purple-700 text-white' },
                    { label: 'Teacher', email: 'teacher@demo.school', cls: 'bg-green-600 hover:bg-green-700 text-white' },
                    { label: 'Student', email: 'student@demo.school', cls: 'bg-blue-600 hover:bg-blue-700 text-white' },
                    { label: 'Security', email: 'security@demo.school', cls: 'bg-orange-600 hover:bg-orange-700 text-white' },
                  ].map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleQuickDemoLogin(acc.email)}
                      className={`px-3 py-2 rounded-lg text-xs font-extrabold transition ${acc.cls} disabled:opacity-50`}
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="mt-6 text-center space-y-3">
            <p className="text-xs text-slate-500">Having trouble logging in?</p>
            <a
              href={ADMIN_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 text-xs font-bold transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              Contact Administrator (WhatsApp)
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
