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
  CheckCircle2, MessageCircle, Calendar, TrendingUp,
  Smartphone, BarChart3, DollarSign, FileText,
} from 'lucide-react';
import { SCHOOL_NAME, SCHOOL_SHORT_NAME } from '../../config/branding';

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

const FEATURES = [
  { icon: GraduationCap, text: 'Academic\nManagement', color: 'bg-blue-600' },
  { icon: Users, text: 'Student & Staff\nInformation', color: 'bg-blue-600' },
  { icon: Calendar, text: 'Attendance &\nTimetable', color: 'bg-blue-600' },
  { icon: DollarSign, text: 'Fees & Finance\nManagement', color: 'bg-blue-600' },
  { icon: FileText, text: 'Examinations &\nResult Analysis', color: 'bg-blue-600' },
  { icon: MessageCircle, text: 'Communication\n(Parents & Teachers)', color: 'bg-blue-600' },
  { icon: Smartphone, text: 'Mobile Apps\n(Teacher | Parent | Student)', color: 'bg-blue-600' },
];

const STATS = [
  { icon: Users, value: '500+', label: 'Students' },
  { icon: Users, value: '34+', label: 'Faculty' },
  { icon: BookOpen, value: 'Smart', label: 'Classes' },
  { icon: TrendingUp, value: 'Digital', label: 'Learning' },
  { icon: BarChart3, value: 'Real-time', label: 'Analytics' },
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
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-[55%_45%] font-sans overflow-hidden">
      
      {/* ══════════════════════════════════════════════════════
          LEFT PANEL — Modern Colorful School Design
      ══════════════════════════════════════════════════════ */}
      <div className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-sky-400 via-blue-400 to-indigo-500">
        
        {/* Animated Background */}
        <div className="absolute inset-0">
          {/* Sky with floating clouds */}
          <div className="absolute top-10 left-20 w-32 h-16 bg-white/60 rounded-full blur-xl animate-float" />
          <div className="absolute top-24 right-32 w-40 h-20 bg-white/50 rounded-full blur-xl animate-float animation-delay-2000" />
          <div className="absolute top-40 left-1/3 w-24 h-12 bg-white/40 rounded-full blur-lg animate-float animation-delay-4000" />
          
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-blue-400/20 to-indigo-500/30" />
        </div>

        {/* Decorative Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {/* Sun */}
          <div className="absolute top-8 right-12 w-20 h-20 bg-gradient-to-br from-yellow-300 to-orange-400 rounded-full shadow-2xl animate-pulse" style={{ boxShadow: '0 0 60px rgba(251, 191, 36, 0.6)' }} />
          
          {/* Palm Trees */}
          <div className="absolute bottom-0 left-8 text-8xl transform -rotate-12">🌴</div>
          <div className="absolute bottom-0 right-16 text-7xl transform rotate-12">🌴</div>
          
          {/* Flying birds */}
          <div className="absolute top-16 left-1/3 text-2xl animate-bounce animation-delay-1000">🕊️</div>
          <div className="absolute top-28 right-1/4 text-xl animate-bounce animation-delay-3000">🕊️</div>
        </div>

        {/* Content Overlay */}
        <div className="relative z-10 w-full flex flex-col p-8">
          
          {/* Top Header */}
          <div className="flex items-center gap-4 mb-6 bg-white/90 backdrop-blur-sm rounded-2xl p-4 shadow-2xl">
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-orange-100 to-yellow-50 p-2 shadow-lg ring-2 ring-orange-200">
              <img src="/logo.png" alt="JY School" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="text-orange-600 text-xs font-black tracking-widest">SRI VENKATESWARA</div>
              <div className="bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 bg-clip-text text-transparent text-4xl font-black">
                JY SCHOOL
              </div>
              <div className="text-gray-600 text-xs font-semibold">School ERP & Academic Portal</div>
            </div>
          </div>

          {/* Main School Building Illustration */}
          <div className="relative mb-6 bg-gradient-to-b from-sky-200/80 to-blue-100/80 backdrop-blur-sm rounded-3xl p-6 shadow-2xl overflow-hidden">
            {/* Building */}
            <div className="relative">
              <div className="flex justify-center items-end gap-4">
                {/* Left Wing */}
                <div className="w-24 h-32 bg-gradient-to-b from-orange-300 to-orange-400 rounded-t-lg shadow-lg relative">
                  <div className="absolute inset-2 grid grid-cols-2 gap-1 mt-2">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="bg-sky-200 rounded-sm border border-orange-200" />
                    ))}
                  </div>
                </div>
                
                {/* Main Building */}
                <div className="w-40 h-48 bg-gradient-to-b from-orange-400 to-orange-500 rounded-t-lg shadow-2xl relative">
                  {/* School Name Banner */}
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500 text-white font-black text-sm px-6 py-2 rounded-full shadow-xl whitespace-nowrap">
                    JY SCHOOL
                  </div>
                  {/* Windows */}
                  <div className="grid grid-cols-3 gap-2 p-3 mt-8">
                    {[...Array(9)].map((_, i) => (
                      <div key={i} className="bg-sky-100 rounded-sm h-6 border-2 border-orange-300" />
                    ))}
                  </div>
                  {/* Door */}
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-16 bg-gradient-to-b from-amber-700 to-amber-800 rounded-t-lg" />
                </div>
                
                {/* Right Wing */}
                <div className="w-24 h-32 bg-gradient-to-b from-orange-300 to-orange-400 rounded-t-lg shadow-lg relative">
                  <div className="absolute inset-2 grid grid-cols-2 gap-1 mt-2">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="bg-sky-200 rounded-sm border border-orange-200" />
                    ))}
                  </div>
                </div>
              </div>
              
              {/* Students */}
              <div className="flex justify-center gap-6 -mt-2 relative z-10">
                {/* Student Girl */}
                <div className="flex flex-col items-center">
                  <div className="text-6xl">👩‍🎓</div>
                  <div className="w-16 h-20 bg-gradient-to-b from-white to-blue-100 rounded-b-lg shadow-md flex items-center justify-center">
                    <div className="bg-yellow-400 w-3 h-12 rounded-sm transform -rotate-6" />
                  </div>
                </div>
                
                {/* Student Boy */}
                <div className="flex flex-col items-center">
                  <div className="text-6xl">👨‍🎓</div>
                  <div className="w-16 h-20 bg-gradient-to-b from-white to-blue-100 rounded-b-lg shadow-md flex items-center justify-center">
                    <div className="bg-yellow-400 w-3 h-12 rounded-sm transform rotate-6" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Features List - Colorful Cards */}
          <div className="grid grid-cols-1 gap-3 mb-6">
            {FEATURES.map((feature, idx) => (
              <div
                key={idx}
                className="group bg-white/90 backdrop-blur-sm hover:bg-white rounded-xl p-3 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className={`bg-gradient-to-br ${
                    idx === 0 ? 'from-blue-500 to-blue-600' :
                    idx === 1 ? 'from-purple-500 to-purple-600' :
                    idx === 2 ? 'from-pink-500 to-pink-600' :
                    idx === 3 ? 'from-orange-500 to-orange-600' :
                    idx === 4 ? 'from-green-500 to-green-600' :
                    idx === 5 ? 'from-yellow-500 to-yellow-600' :
                    'from-cyan-500 to-cyan-600'
                  } rounded-lg p-2.5 shadow-md group-hover:scale-110 group-hover:rotate-6 transition-transform`}>
                    <feature.icon className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-gray-800 font-bold text-sm whitespace-pre-line leading-snug">
                    {feature.text}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Stats Bar */}
          <div className="bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 backdrop-blur-sm rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-around">
              {STATS.map((stat, idx) => (
                <div key={idx} className="text-center group cursor-pointer transform hover:scale-110 transition-transform">
                  <div className="flex items-center justify-center mb-1">
                    <div className="bg-white rounded-full p-2 shadow-lg group-hover:rotate-12 transition-transform">
                      <stat.icon className="w-5 h-5 text-orange-600" />
                    </div>
                  </div>
                  <div className="text-white font-black text-lg drop-shadow-lg">{stat.value}</div>
                  <div className="text-yellow-100 text-xs font-bold uppercase tracking-wide">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Wave Decoration */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 120" className="w-full">
            <path d="M0,60 C360,100 720,20 1080,60 C1260,80 1360,100 1440,100 L1440,120 L0,120 Z" fill="rgba(251, 146, 60, 0.3)" />
            <path d="M0,80 C360,40 720,100 1080,60 C1260,40 1360,80 1440,80 L1440,120 L0,120 Z" fill="rgba(234, 88, 12, 0.4)" />
          </svg>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════
          RIGHT PANEL — Login Form (Exact Design Match)
      ══════════════════════════════════════════════════════ */}
      <div className="flex flex-col items-center justify-center relative px-6 py-12 bg-gradient-to-br from-purple-50 via-white to-blue-50 overflow-hidden">
        
        {/* Decorative Background Elements */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* Top right decoration */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-purple-100 to-transparent rounded-full blur-3xl opacity-40" />
          {/* Bottom left decoration */}
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-gradient-to-tr from-blue-100 to-transparent rounded-full blur-3xl opacity-40" />
          {/* Graduation cap icon top right */}
          <div className="absolute top-12 right-12 text-gray-200 opacity-30">
            <GraduationCap className="w-32 h-32" />
          </div>
        </div>

        {/* Login Card */}
        <div className="w-full max-w-md relative z-10">
          
          {/* School Logo and Name */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-24 h-24 rounded-full bg-white shadow-xl p-3 mb-4 ring-4 ring-purple-100">
              <img src="/logo.png" alt="JY School" className="w-full h-full object-contain" />
            </div>
            <div className="text-center">
              <div className="text-blue-900 text-sm font-bold tracking-wide">SRI VENKATESWARA</div>
              <div className="text-blue-900 text-3xl font-black tracking-tight">JY SCHOOL</div>
              <div className="h-px w-64 bg-gradient-to-r from-transparent via-gray-300 to-transparent my-2" />
              <div className="text-gray-600 text-xs font-medium">School ERP & Academic Portal</div>
            </div>
          </div>

          {/* Welcome Back */}
          <div className="text-center mb-6">
            <h2 className="text-3xl font-black text-gray-900">Welcome Back</h2>
            <p className="text-gray-600 text-sm mt-1">Sign in to access your school ERP dashboard</p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            
            {/* Username Field */}
            <div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Username or Email"
                  className={`w-full pl-10 pr-4 py-3.5 border-2 rounded-xl text-sm font-medium text-gray-800 placeholder-gray-400 outline-none transition-all ${
                    errors.email
                      ? 'border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                      : 'border-gray-200 bg-gray-50 focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-100'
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
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password"
                  className={`w-full pl-10 pr-12 py-3.5 border-2 rounded-xl text-sm font-medium text-gray-800 placeholder-gray-400 outline-none transition-all ${
                    errors.password
                      ? 'border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                      : 'border-gray-200 bg-gray-50 focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-100'
                  }`}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-purple-600 transition-colors"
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
                  className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                />
                <span className="text-sm font-medium text-gray-700">Remember me</span>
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
              className="w-full py-4 px-6 rounded-xl text-white font-black text-base bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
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

          {/* Secure Access Section */}
          <div className="mt-8">
            <div className="text-center text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">
              SECURE ACCESS
            </div>
            <div className="flex items-center justify-center gap-8">
              <div className="flex flex-col items-center gap-1">
                <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-purple-600" />
                </div>
                <div className="text-xs font-semibold text-gray-600">SSL Secured</div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                  <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" />
                  </svg>
                </div>
                <div className="text-xs font-semibold text-gray-600">Data Protected</div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center">
                  <svg className="w-6 h-6 text-indigo-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.5 2A2.5 2.5 0 003 4.5v3A2.5 2.5 0 005.5 10h9A2.5 2.5 0 0017 7.5v-3A2.5 2.5 0 0014.5 2h-9zM10 6a1 1 0 100 2 1 1 0 000-2z" />
                  </svg>
                </div>
                <div className="text-xs font-semibold text-gray-600">Real-time Sync</div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="w-12 h-12 rounded-xl bg-pink-100 flex items-center justify-center">
                  <svg className="w-6 h-6 text-pink-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" />
                  </svg>
                </div>
                <div className="text-xs font-semibold text-gray-600">Role Based Access</div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-6 text-center space-y-3">
            <p className="text-xs text-gray-500">
              Having trouble logging in?
            </p>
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
