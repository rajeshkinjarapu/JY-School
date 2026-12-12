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
  Eye, EyeOff, Lock, User, ArrowRight,
  GraduationCap, Shield, Users, BookOpen, Award,
  CheckCircle2, MessageCircle, Bus, Sparkles, Zap, Target, TrendingUp,
} from 'lucide-react';
import { SCHOOL_NAME, SCHOOL_SHORT_NAME } from '../../config/branding';

const loginSchema = z.object({
  email: z.string().min(1, 'Username or Email is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

// Direct WhatsApp helpline link for Administrator (pre-filled website message)
const ADMIN_WHATSAPP_NUMBER = '919502924437';
const ADMIN_WHATSAPP_MESSAGE = encodeURIComponent(
  `Hello ${SCHOOL_SHORT_NAME} Administrator, I am contacting you from the ${SCHOOL_SHORT_NAME} website login page. I need assistance with my ERP login account.`
);
const ADMIN_WHATSAPP_URL = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${ADMIN_WHATSAPP_MESSAGE}`;

const FEATURE_CARDS = [
  {
    icon: Zap,
    emoji: '⚡',
    title: 'Smart Learning',
    desc: 'AI-powered personalized education',
    gradient: 'from-blue-500 to-cyan-500',
    stats: '50+ Courses',
    glow: 'group-hover:shadow-blue-500/50'
  },
  {
    icon: Target,
    emoji: '🎯',
    title: 'Real-time Analytics',
    desc: 'Track progress instantly',
    gradient: 'from-purple-500 to-pink-500',
    stats: 'Live Updates',
    glow: 'group-hover:shadow-purple-500/50'
  },
  {
    icon: Award,
    emoji: '🏆',
    title: 'Exam Portal',
    desc: 'Online tests & OMR scanning',
    gradient: 'from-emerald-500 to-teal-500',
    stats: '100% Digital',
    glow: 'group-hover:shadow-emerald-500/50'
  },
  {
    icon: Bus,
    emoji: '🚌',
    title: 'Transport & Safety',
    desc: 'GPS tracking & alerts',
    gradient: 'from-orange-500 to-red-500',
    stats: '24/7 Active',
    glow: 'group-hover:shadow-orange-500/50'
  },
];

const STATS = [
  { value: "500+", label: "Students", emoji: "👨‍🎓", color: "from-blue-400 to-cyan-400" },
  { value: "34+", label: "Teachers", emoji: "👨‍🏫", color: "from-purple-400 to-pink-400" },
  { value: "24+", label: "Smart Classes", emoji: "🎓", color: "from-emerald-400 to-teal-400" }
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
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 font-sans bg-[#F8FAFC] overflow-x-hidden">
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          33% { transform: translateY(-20px) rotate(5deg); }
          66% { transform: translateY(-10px) rotate(-5deg); }
        }
        
        @keyframes float-delayed {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          33% { transform: translateY(-15px) rotate(-3deg); }
          66% { transform: translateY(-25px) rotate(3deg); }
        }
        
        @keyframes shimmer {
          0% { background-position: -1000px 0; }
          100% { background-position: 1000px 0; }
        }
        
        @keyframes pulse-ring {
          0% { transform: scale(0.95); opacity: 1; }
          50% { transform: scale(1.05); opacity: 0.5; }
          100% { transform: scale(0.95); opacity: 1; }
        }
        
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes fadeInRight {
          from { opacity: 0; transform: translateX(-30px); }
          to { opacity: 1; transform: translateX(0); }
        }
        
        @keyframes gradientShift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        
        .animate-float {
          animation: float 20s ease-in-out infinite;
        }
        
        .animate-float-delayed {
          animation: float-delayed 25s ease-in-out infinite;
        }
        
        .animate-shimmer {
          animation: shimmer 3s linear infinite;
        }
        
        .animate-pulse-ring {
          animation: pulse-ring 2s ease-in-out infinite;
        }
        
        .animate-fade-in-up {
          animation: fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        
        .animate-fade-in-right {
          animation: fadeInRight 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        
        .animate-gradient {
          animation: gradientShift 8s ease infinite;
          background-size: 200% 200%;
        }
        
        .stagger-1 { animation-delay: 0.1s; }
        .stagger-2 { animation-delay: 0.2s; }
        .stagger-3 { animation-delay: 0.3s; }
        .stagger-4 { animation-delay: 0.4s; }
        .stagger-5 { animation-delay: 0.5s; }
        .stagger-6 { animation-delay: 0.6s; }
      `}</style>

      {/* ══════════════════════════════════════════════════════
          LEFT PANEL — Premium Professional Design
      ══════════════════════════════════════════════════════ */}
      <div className="hidden lg:flex flex-col justify-between relative p-8 xl:p-12 overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950">
        
        {/* Advanced Background Effects */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* Animated Mesh Gradient */}
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(76,29,149,0.4),transparent_50%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(59,130,246,0.3),transparent_50%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,rgba(236,72,153,0.3),transparent_50%)]" />
          </div>
          
          {/* Animated Grid Pattern */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,black,transparent)]" />
          
          {/* Floating Orbs with Blur */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500 rounded-full filter blur-[128px] opacity-20 animate-float" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-500 rounded-full filter blur-[128px] opacity-20 animate-float-delayed" />
          <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-pink-500 rounded-full filter blur-[120px] opacity-15 animate-float" style={{ animationDelay: '3s' }} />
        </div>

        {/* Content Container */}
        <div className="relative z-10 w-full max-w-3xl mx-auto flex flex-col justify-between h-full">
          
          {/* Top Brand Header */}
          <div className="animate-fade-in-right">
            <div className="flex items-center justify-between gap-4 p-5 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 shadow-2xl hover:bg-white/10 transition-all duration-500">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-2xl blur-lg opacity-60 animate-pulse-ring" />
                  <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-white to-indigo-100 p-2 flex items-center justify-center shadow-xl">
                    <img src="/logo.png" alt={SCHOOL_SHORT_NAME} className="w-full h-full object-contain" />
                  </div>
                </div>
                <div>
                  <h2 className="text-white font-black text-xl tracking-tight leading-tight">
                    {SCHOOL_NAME}
                  </h2>
                  <p className="text-indigo-300 text-xs font-bold tracking-wider uppercase mt-0.5 flex items-center gap-1.5">
                    <Shield className="w-3 h-3" />
                    School ERP &amp; Academic Portal
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <div className="inline-flex items-center gap-2 bg-emerald-500/20 backdrop-blur-sm border border-emerald-400/30 rounded-full px-3 py-1.5 shadow-lg">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
                  </span>
                  <span className="text-emerald-300 text-xs font-black tracking-wide">LIVE</span>
                </div>
                <span className="text-[10px] font-semibold text-slate-400 tracking-widest">AY 2026–27</span>
              </div>
            </div>
          </div>

          {/* Center Hero Section */}
          <div className="space-y-8">
            {/* Hero Text */}
            <div className="space-y-6">
              {/* Animated Badge */}
              <div className="animate-fade-in-up stagger-1">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-white/10 backdrop-blur-xl">
                  <div className="relative">
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-ping absolute" />
                    <div className="w-2 h-2 bg-emerald-400 rounded-full" />
                  </div>
                  <span className="text-sm font-semibold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                    Live • 24/7 Access • Real-time Sync
                  </span>
                </div>
              </div>

              {/* Main Heading with Gradient Animation */}
              <div className="animate-fade-in-up stagger-2">
                <h1 className="text-5xl xl:text-6xl font-black leading-[1.1]">
                  <span className="block text-transparent bg-clip-text bg-gradient-to-r from-white via-white to-white/80">
                    Transform Your
                  </span>
                  <span className="block text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 mt-2 animate-gradient">
                    Education Journey
                  </span>
                  <span className="block text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 mt-2 animate-gradient" style={{ animationDelay: '1s' }}>
                    Every Single Day
                  </span>
                </h1>
              </div>

              {/* Description */}
              <div className="animate-fade-in-up stagger-3">
                <p className="text-lg text-slate-300 leading-relaxed max-w-2xl">
                  Empowering <span className="text-white font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">500+ students</span>, 
                  <span className="text-white font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent"> 34+ faculty</span>, and 
                  <span className="text-white font-bold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent"> countless parents</span> with 
                  our next-generation digital learning ecosystem.
                </p>
              </div>
            </div>

            {/* Animated Stats */}
            <div className="grid grid-cols-3 gap-4 animate-fade-in-up stagger-4">
              {STATS.map((stat, idx) => (
                <div key={idx} className="relative group cursor-pointer">
                  <div className={`absolute inset-0 bg-gradient-to-r ${stat.color} opacity-0 group-hover:opacity-20 blur-xl transition-all duration-500`} />
                  <div className="relative p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:bg-white/10 hover:border-white/20 transition-all duration-500 hover:scale-105 hover:-translate-y-1">
                    <div className="text-4xl mb-3 group-hover:scale-110 transition-transform duration-300">{stat.emoji}</div>
                    <div className={`text-3xl font-black bg-gradient-to-r ${stat.color} bg-clip-text text-transparent mb-1`}>
                      {stat.value}
                    </div>
                    <div className="text-xs text-slate-400 font-semibold uppercase tracking-wide">
                      {stat.label}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Premium Feature Cards */}
            <div className="grid grid-cols-2 gap-4 animate-fade-in-up stagger-5">
              {FEATURE_CARDS.map((feature, idx) => (
                <div 
                  key={idx}
                  className={`group relative p-5 rounded-2xl bg-gradient-to-br from-white/5 to-white/10 border border-white/10 hover:border-white/20 backdrop-blur-xl transition-all duration-500 hover:scale-105 hover:-translate-y-1 cursor-pointer shadow-lg hover:shadow-2xl ${feature.glow}`}
                >
                  {/* Glow effect on hover */}
                  <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 bg-gradient-to-r ${feature.gradient} blur-xl transition-opacity duration-500 -z-10`} />
                  
                  <div className="relative z-10">
                    {/* Icon with gradient background */}
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center text-2xl mb-3 shadow-lg group-hover:scale-110 group-hover:rotate-6 transition-all duration-300`}>
                      {feature.emoji}
                    </div>
                    
                    {/* Title */}
                    <h3 className="text-white font-black text-base mb-2 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-indigo-200 transition-all">
                      {feature.title}
                    </h3>
                    
                    {/* Description */}
                    <p className="text-slate-400 text-sm leading-relaxed mb-3">
                      {feature.desc}
                    </p>
                    
                    {/* Stats badge */}
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 group-hover:bg-white/10 transition-colors">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-xs text-slate-300 font-semibold">{feature.stats}</span>
                    </div>
                  </div>
                  
                  {/* Arrow on hover */}
                  <div className="absolute top-5 right-5 opacity-0 group-hover:opacity-100 transition-all duration-300 group-hover:translate-x-1">
                    <ArrowRight className="w-5 h-5 text-white" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Quote */}
          <div className="animate-fade-in-up stagger-6">
            <div className="relative p-6 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden hover:bg-white/10 transition-all duration-500">
              {/* Decorative corners */}
              <div className="absolute top-0 left-0 w-20 h-20 bg-gradient-to-br from-indigo-500/20 to-transparent rounded-br-full" />
              <div className="absolute bottom-0 right-0 w-20 h-20 bg-gradient-to-tl from-purple-500/20 to-transparent rounded-tl-full" />
              
              <div className="relative z-10 flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shrink-0 shadow-lg text-2xl">
                  "
                </div>
                <div className="flex-1">
                  <p className="text-slate-200 text-sm font-medium leading-relaxed italic mb-2">
                    "Education is the most powerful weapon which you can use to change the world."
                  </p>
                  <p className="text-slate-400 text-xs font-semibold flex items-center gap-2">
                    — Nelson Mandela
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-[10px]">
                      <TrendingUp className="w-3 h-3" />
                      Inspiration
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════
          RIGHT PANEL — Bright Light Theme Login Card (UNCHANGED)
      ══════════════════════════════════════════════════════ */}
      <div className="flex flex-col items-center justify-center relative px-5 sm:px-8 py-8 bg-gradient-to-br from-[#F8FAFF] via-[#F1F5FF] to-[#EEF2FF] overflow-hidden">
        {/* Soft pastel orbs */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            className="absolute -top-36 -right-36 w-80 h-80 rounded-full opacity-60"
            style={{ background: 'radial-gradient(circle, #DBEAFE, transparent 70%)' }}
          />
          <div
            className="absolute -bottom-36 -left-24 w-80 h-80 rounded-full opacity-60"
            style={{ background: 'radial-gradient(circle, #E0E7FF, transparent 70%)' }}
          />
        </div>

        {/* Mobile Brand Header (strictly hidden on desktop) */}
        <div className="flex lg:hidden items-center gap-3 mb-6 relative z-10 animate-fade-in-up">
          <div className="w-12 h-12 rounded-2xl bg-white border border-indigo-100 shadow-md p-1.5 flex items-center justify-center shrink-0">
            <img src="/logo.png" alt={SCHOOL_SHORT_NAME} className="w-full h-full object-contain" />
          </div>
          <div>
            <h2 className="text-slate-800 font-black text-lg leading-tight">{SCHOOL_SHORT_NAME}</h2>
            <p className="text-slate-500 text-xs font-semibold">School ERP Portal</p>
          </div>
        </div>

        {/* Centered Login Card */}
        <div className="w-full max-w-[430px] relative z-10 animate-fade-in-up stagger-2">
          <div className="bg-white rounded-3xl border border-indigo-100/90 shadow-[0_24px_60px_-15px_rgba(37,99,235,0.14)] overflow-hidden">
            {/* Top vibrant accent bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600" />

            <div className="p-7 sm:p-8">
              {/* Header */}
              <div className="flex flex-col items-center text-center mb-7">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 mb-3.5 transition-transform duration-300 hover:scale-105">
                  <GraduationCap className="w-7 h-7 text-white" />
                </div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">Welcome Back</h2>
                <p className="text-slate-500 text-xs sm:text-sm font-medium mt-1">
                  Sign in to access your {SCHOOL_SHORT_NAME} ERP dashboard
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {/* Username or Email */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5 tracking-wider uppercase">
                    Username or Email
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <User className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type="text"
                      placeholder="Enter your username or email"
                      className={`w-full box-border pl-10 pr-4 py-3 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 outline-none transition-all duration-200 border ${
                        errors.email
                          ? 'border-rose-300 bg-rose-50 focus:border-rose-400 focus:ring-4 focus:ring-rose-500/10'
                          : 'border-slate-200 bg-slate-50 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10'
                      }`}
                      {...register('email')}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-rose-500 text-[11px] font-semibold mt-1.5 ml-1">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5 tracking-wider uppercase">
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Lock className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      className={`w-full box-border pl-10 pr-11 py-3 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 outline-none transition-all duration-200 border ${
                        errors.password
                          ? 'border-rose-300 bg-rose-50 focus:border-rose-400 focus:ring-4 focus:ring-rose-500/10'
                          : 'border-slate-200 bg-slate-50 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10'
                      }`}
                      {...register('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-rose-500 text-[11px] font-semibold mt-1.5 ml-1">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                {/* Remember me + Forgot Password */}
                <div className="flex items-center justify-between pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded text-indigo-600 border-slate-300 accent-indigo-600 cursor-pointer"
                    />
                    <span className="text-xs sm:text-sm font-medium text-slate-600">Remember me</span>
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs sm:text-sm font-bold text-indigo-600 hover:text-indigo-800 hover:underline transition-colors"
                  >
                    Forgot Password?
                  </Link>
                </div>

                {/* Sign In Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-6 rounded-xl text-white font-black text-sm bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:via-indigo-700 hover:to-violet-700 shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Signing In...
                    </>
                  ) : (
                    <>
                      <span>Sign In to Dashboard</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* One-Click Sales Demo Accounts (Visible ONLY on Demo Sandbox Portal) */}
              {isDemoPortal && (
                <div className="mt-5 p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-indigo-800 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      Live Demo Sandbox (One-Click Login)
                    </span>
                    <span className="text-[10px] font-bold text-indigo-600 bg-white px-2 py-0.5 rounded-full border border-indigo-200">
                      Pass: Demo@123
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Admin Demo', email: 'admin@demo.school', cls: 'bg-white hover:bg-indigo-600 hover:text-white text-indigo-800 border-indigo-200' },
                      { label: 'Teacher Demo', email: 'teacher@demo.school', cls: 'bg-white hover:bg-emerald-600 hover:text-white text-emerald-800 border-emerald-200' },
                      { label: 'Student Demo', email: 'student@demo.school', cls: 'bg-white hover:bg-sky-600 hover:text-white text-sky-800 border-sky-200' },
                      { label: 'Security Demo', email: 'security@demo.school', cls: 'bg-white hover:bg-amber-600 hover:text-white text-amber-800 border-amber-200' },
                    ].map((acc) => (
                      <button
                        key={acc.email}
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleQuickDemoLogin(acc.email)}
                        className={`px-3 py-2 rounded-xl border text-xs font-extrabold transition cursor-pointer disabled:opacity-50 ${acc.cls}`}
                      >
                        {acc.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Divider */}
              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-100" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Secure Access
                  </span>
                </div>
              </div>

              {/* Trust Badges */}
              <div className="flex items-center justify-center gap-5 mb-5">
                <div className="flex items-center gap-1.5 text-slate-500">
                  <Shield className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-xs font-semibold">SSL Secured</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-xs font-semibold">Verified System</span>
                </div>
              </div>

              {/* Direct WhatsApp Contact Administrator */}
              <div className="pt-4 border-t border-slate-100 text-center space-y-2.5">
                <p className="text-slate-500 text-xs font-medium">
                  Having trouble logging in?
                </p>
                <a
                  href={ADMIN_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <span>Contact Administrator (WhatsApp)</span>
                </a>
                <p className="text-[11px] text-slate-400 font-medium pt-1">
                  &copy; {new Date().getFullYear()} {SCHOOL_NAME}. All rights reserved.
                </p>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400 font-medium mt-4">
            Protected by {SCHOOL_SHORT_NAME} Security System
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
