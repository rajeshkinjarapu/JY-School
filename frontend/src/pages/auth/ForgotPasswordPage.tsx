import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { forgotPassword } from '../../api/auth';
import api from '../../api/axios';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Mail, KeyRound, CheckCircle2, Smartphone, ShieldCheck, Lock } from 'lucide-react';

const emailSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

type EmailFormValues = z.infer<typeof emailSchema>;

export const ForgotPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const schoolCode = (searchParams.get('schoolCode') || searchParams.get('school') || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');

  const [mode, setMode] = useState<'sms' | 'email'>('sms');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sentEmail, setSentEmail] = useState('');

  // SMS OTP State
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const emailForm = useForm<EmailFormValues>({
    resolver: zodResolver(emailSchema),
  });

  const onEmailSubmit = async (values: EmailFormValues) => {
    setIsSubmitting(true);
    try {
      await forgotPassword(values.email, schoolCode || undefined);
      setSentEmail(values.email);
      setIsSuccess(true);
      toast.success('Reset link sent to your email!');
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || 'Error requesting password reset.';
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      toast.error('Please enter a valid 10-digit mobile number');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await api.post('/api/auth/forgot-password/send-otp', { phone: digits });
      setOtpSent(true);
      toast.success(res.data?.message || 'OTP sent via SMS!');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to send OTP.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetWithOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim().length < 4) {
      toast.error('Please enter the SMS OTP');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await api.post('/api/auth/forgot-password/reset-otp', {
        phone: phone.replace(/\D/g, ''),
        otp: otp.trim(),
        newPassword,
      });
      toast.success(res.data?.message || 'Password reset successfully!');
      setIsSuccess(true);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to reset password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const backLoginPath = schoolCode ? `/s/${encodeURIComponent(schoolCode)}` : '/login';

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-950 items-center justify-center p-6">
      <div className="w-full max-w-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl shadow-xl p-8 space-y-6">
        <Link
          to={backLoginPath}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-gray-950 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Login
        </Link>

        {!isSuccess ? (
          <>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary-50 dark:bg-primary-950/30 text-primary-600 dark:text-primary-400 mb-4">
                <KeyRound className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Forgot Password?
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                {mode === 'sms'
                  ? 'Reset your password using an SMS OTP sent to your registered mobile number.'
                  : "Enter your email address and we'll send you a link to reset your password."}
              </p>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMode('sms');
                  setOtpSent(false);
                }}
                className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-all ${
                  mode === 'sms'
                    ? 'bg-white dark:bg-gray-900 text-primary-600 dark:text-primary-400 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                SMS OTP
              </button>
              <button
                type="button"
                onClick={() => setMode('email')}
                className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-all ${
                  mode === 'email'
                    ? 'bg-white dark:bg-gray-900 text-primary-600 dark:text-primary-400 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                Email Link
              </button>
            </div>

            {mode === 'sms' ? (
              !otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="label">Registered Mobile Number</label>
                    <div className="relative">
                      <Smartphone className="absolute left-3.5 top-3.5 w-5 h-5 text-gray-400" />
                      <input
                        type="tel"
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="10-digit mobile number"
                        className="input pl-11"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-primary w-full py-3"
                  >
                    {isSubmitting ? 'Sending OTP...' : 'Send SMS OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetWithOtp} className="space-y-4">
                  <div>
                    <label className="label">Enter SMS OTP</label>
                    <div className="relative">
                      <ShieldCheck className="absolute left-3.5 top-3.5 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="6-digit OTP"
                        className="input pl-11 tracking-widest font-semibold"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label">New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 w-5 h-5 text-gray-400" />
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="input pl-11"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label">Confirm New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 w-5 h-5 text-gray-400" />
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="input pl-11"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-primary w-full py-3"
                  >
                    {isSubmitting ? 'Resetting...' : 'Reset Password'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOtpSent(false)}
                    className="w-full text-xs font-semibold text-gray-500 hover:text-primary-600 transition-colors"
                  >
                    Change mobile number / Resend OTP
                  </button>
                </form>
              )
            ) : (
              <form onSubmit={emailForm.handleSubmit(onEmailSubmit)} className="space-y-4">
                <div>
                  <label className="label">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 w-5 h-5 text-gray-400" />
                    <input
                      type="email"
                      placeholder="name@school.com"
                      className="input pl-11"
                      {...emailForm.register('email')}
                    />
                  </div>
                  {emailForm.formState.errors.email && (
                    <p className="text-xs text-red-500 mt-1.5">
                      {emailForm.formState.errors.email.message}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary w-full py-3"
                >
                  {isSubmitting ? 'Sending Link...' : 'Send Reset Link'}
                </button>
              </form>
            )}
          </>
        ) : (
          <div className="text-center space-y-6 py-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {mode === 'sms' ? 'Password Updated!' : 'Check your email'}
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                {mode === 'sms' ? (
                  'Your password has been reset successfully. You can now sign in with your new password.'
                ) : (
                  <>
                    We've sent a password reset link to <br />
                    <span className="font-medium text-gray-900 dark:text-white">{sentEmail}</span>
                  </>
                )}
              </p>
            </div>
            <Link to={backLoginPath} className="btn-primary w-full py-3 inline-flex justify-center">
              Go to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
