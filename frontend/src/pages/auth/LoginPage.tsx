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
          LEFT PANEL — School Building Image with Features
      ══════════════════════════════════════════════════════ */}
      <div className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900">
        
        {/* Background Image with Overlay */}
        <div className="absolute inset-0">
          {/* Sky Blue Gradient Background */}
          <div className="absolute inset-0 bg-gradient-to-b from-sky-400 via-sky-300 to-blue-50" />
          
          {/* School Building Image */}
          <div className="absolute inset-0 flex items-center justify-center pt-32">
            <div className="relative w-full max-w-2xl px-8">
              {/* Building Placeholder - Replace with actual image */}
              <div className="relative">
                {/* School Building */}
                <div className="bg-gradient-to-b from-orange-100 to-orange-50 rounded-t-lg shadow-2xl" style={{ height: '300px' }}>
                  <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-orange-400 to-red-500 text-white font-black text-2xl px-8 py-3 rounded-lg shadow-lg">
                    JY SCHOOL
                  </div>
                  {/* Windows Pattern */}
                  <div className="grid grid-cols-6 gap-3 p-6 mt-16">
                    {[...Array(18)].map((_, i) => (
                      <div key={i} className="bg-sky-200 rounded-sm h-8 border-2 border-orange-200" />
                    ))}
                  </div>
                </div>
                
                {/* Students Image Overlay */}
                <div className="absolute -bottom-10 left-8 right-8 flex justify-center gap-4">
                  {/* Student 1 (Girl) */}
                  <div className="relative">
                    <div className="w-40 h-48 bg-gradient-to-b from-white to-blue-100 rounded-t-full flex items-end justify-center overflow-hidden">
                      <div className="text-6xl">👧</div>
                    </div>
                    <div className="absolute top-12 left-1/2 -translate-x-1/2 bg-yellow-400 rounded-sm w-6 h-20 -rotate-12" />
                  </div>
                  
                  {/* Student 2 (Boy) */}
                  <div className="relative mt-4">
                    <div className="w-40 h-48 bg-gradient-to-b from-white to-blue-100 rounded-t-full flex items-end justify-center overflow-hidden">
                      <div className="text-6xl">👦</div>
                    </div>
                    <div className="absolute top-12 left-1/2 -translate-x-1/2 bg-yellow-400 rounded-sm w-6 h-20 rotate-12" />
                  </div>
                </div>
              </div>
              
              {/* Decorative Wave */}
              <div className="absolute -bottom-32 left-0 right-0">
                <svg viewBox="0 0 1200 120" className="w-full">
                  <path d="M0,60 C300,100 900,20 1200,60 L1200,120 L0,120 Z" fill="url(#wave-gradient)" />
                  <defs>
                    <linearGradient id="wave-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#f59e0b" />
                      <stop offset="50%" stopColor="#eab308" />
                      <stop offset="100%" stopColor="#f59e0b" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>
          </div>
          
          {/* Decorative Elements - Palm Trees */}
          <div className="absolute top-8 right-12 text-6xl opacity-80">🌴</div>
          <div className="absolute top-20 right-32 text-5xl opacity-70">🌴</div>
        </div>

        {/* Content Overlay */}
        <div className="relative z-10 w-full flex flex-col p-8">
          
          {/* Top Header */}
          <div className="flex items-center gap-4 mb-8">
            <div className="w-20 h-20 rounded-full bg-white p-2 shadow-xl flex items-center justify-center">
              <img src="/logo.png" alt="JY School" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="text-white text-sm font-bold tracking-wider">SRI VENKATESWARA</div>
              <div className="text-yellow-400 text-4xl font-black tracking-tight">JY SCHOOL</div>
              <div className="text-white text-xs font-medium tracking-wide">— SCHOOL ERP & ACADEMIC PORTAL —</div>
            </div>
          </div>

          {/* Main Tagline */}
          <div className="mb-8">
            <div className="text-white text-3xl font-bold leading-tight">
              A Complete
            </div>
            <div className="text-yellow-400 text-4xl font-black leading-tight">
              Digital Ecosystem
            </div>
            <div className="text-white text-3xl font-bold leading-tight">
              for Modern Education
            </div>
            <div className="mt-2">
              <svg width="200" height="8" viewBox="0 0 200 8">
                <path d="M0,4 Q50,0 100,4 T200,4" stroke="#fbbf24" strokeWidth="4" fill="none" />
              </svg>
            </div>
          </div>

          {/* Features List */}
          <div className="space-y-3 mb-auto">
            {FEATURES.map((feature, idx) => (
              <div key={idx} className="flex items-center gap-3 group cursor-pointer">
                <div className={`${feature.color} rounded-lg p-2.5 shadow-lg group-hover:scale-110 transition-transform`}>
                  <feature.icon className="w-5 h-5 text-white" />
                </div>
                <div className="text-white font-semibold text-sm whitespace-pre-line leading-tight">
                  {feature.text}
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Stats Bar */}
          <div className="bg-blue-900/50 backdrop-blur-sm rounded-2xl p-4 mt-8">
            <div className="flex items-center justify-around">
              {STATS.map((stat, idx) => (
                <div key={idx} className="text-center">
                  <div className="flex items-center justify-center mb-1">
                    <div className="bg-yellow-400 rounded-full p-2">
                      <stat.icon className="w-5 h-5 text-blue-900" />
                    </div>
                  </div>
                  <div className="text-yellow-400 font-black text-xl">{stat.value}</div>
                  <div className="text-white text-xs font-semibold">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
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
