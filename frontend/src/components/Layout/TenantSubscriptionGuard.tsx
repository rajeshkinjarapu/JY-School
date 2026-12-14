import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Crown,
  Lock,
  LogOut,
  MessageCircle,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getMe } from '../../api/auth';
import toast from 'react-hot-toast';

const PLATFORM_WHATSAPP_NUMBER = '919502924437';

function formatShortDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export const TenantSubscriptionBanner: React.FC = () => {
  const { user } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const tenant = user?.tenant;
  if (!tenant || tenant.isPrimary || tenant.isExpired || tenant.status === 'SUSPENDED') {
    return null;
  }

  const isTrial = tenant.status === 'TRIAL';
  const showExpiringNotice = tenant.status === 'ACTIVE' && tenant.isExpiringSoon;

  if (!isTrial && !showExpiringNotice) {
    return null;
  }

  if (dismissed && !tenant.isExpiringSoon) {
    return null;
  }

  const days = tenant.daysRemaining ?? 0;
  const urgent = days <= 3;

  const waMessage = encodeURIComponent(
    `Hello JY School ERP Team, we would like to upgrade/renew subscription for ${tenant.schoolName} (School Code: ${tenant.schoolCode}, Plan: ${tenant.planCode}).`
  );
  const waUrl = `https://wa.me/${PLATFORM_WHATSAPP_NUMBER}?text=${waMessage}`;

  return (
    <>
      <div
        className={`print:hidden px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs font-medium ${
          urgent
            ? 'bg-amber-50 border-amber-200 text-amber-900'
            : 'bg-indigo-50/90 border-indigo-200 text-indigo-900'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center justify-center w-6 h-6 rounded-lg shrink-0 ${
              urgent ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'
            }`}
          >
            {isTrial ? <Sparkles className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
          </span>
          <span className="truncate">
            {isTrial ? (
              <>
                <strong>14-Day Free Trial:</strong>{' '}
                {days <= 0
                  ? 'Ends today'
                  : `${days} day${days === 1 ? '' : 's'} remaining`}{' '}
                (Valid till {formatShortDate(tenant.trialEndsAt)}) • Plan:{' '}
                <strong>{tenant.planCode}</strong>
              </>
            ) : (
              <>
                <strong>Renewal Reminder:</strong> Your subscription renews in{' '}
                <strong>
                  {days} day{days === 1 ? '' : 's'}
                </strong>{' '}
                (Ends {formatShortDate(tenant.subscriptionEndsAt)})
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowUpgradeModal(true)}
            className={`px-3 py-1 rounded-lg font-bold text-xs transition cursor-pointer ${
              urgent
                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            {isTrial ? 'Activate Paid Plan' : 'Renew Now'}
          </button>
          {!urgent && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="p-1 rounded-lg hover:bg-indigo-100 text-indigo-500 cursor-pointer"
              title="Dismiss for now"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-[#EFF6FF] border-b border-blue-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Activate Full Subscription</h3>
              </div>
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm text-slate-700">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Institution:</span>
                  <span className="font-bold text-slate-900">{tenant.schoolName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">School Code:</span>
                  <span className="font-mono font-bold text-indigo-700">{tenant.schoolCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Selected Tier:</span>
                  <span className="font-bold text-slate-900">{tenant.planCode || 'PRO'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Trial Ends:</span>
                  <span className="font-semibold text-amber-700">{formatShortDate(tenant.trialEndsAt)}</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-xs text-slate-600 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  All students, staff, fee receipts, and exams entered during your 14-day trial stay 100% preserved when you activate.
                </span>
              </div>

              <div className="flex gap-2">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-center flex items-center justify-center gap-2 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Billing Team
                </a>
                <button
                  type="button"
                  onClick={() => setShowUpgradeModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const TenantSubscriptionLockScreen: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, updateUser, logout } = useAuth();
  const [checking, setChecking] = useState(false);

  const tenant = user?.tenant;
  const isLocked = Boolean(tenant && !tenant.isPrimary && (tenant.status === 'SUSPENDED' || tenant.isExpired));

  if (!isLocked || !tenant) {
    return <>{children}</>;
  }

  const isSuspended = tenant.status === 'SUSPENDED';
  const waMessage = encodeURIComponent(
    `Hello JY School ERP Team, our school portal (${tenant.schoolName} - Code: ${tenant.schoolCode}) is ${
      isSuspended ? 'suspended' : 'expired'
    }. Please help us renew and reactivate access.`
  );
  const waUrl = `https://wa.me/${PLATFORM_WHATSAPP_NUMBER}?text=${waMessage}`;

  const handleRecheck = async () => {
    try {
      setChecking(true);
      const res: any = await getMe();
      const freshUser = res?.data || res;
      if (freshUser) {
        updateUser(freshUser);
        const freshTenant = freshUser.tenant;
        if (freshTenant && freshTenant.status !== 'SUSPENDED' && !freshTenant.isExpired) {
          toast.success('Subscription active! Restoring access...');
        } else {
          toast.error('Subscription is still inactive or expired.');
        }
      }
    } catch {
      toast.error('Unable to verify subscription right now.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#F4F7FC] flex items-center justify-center p-4 sm:p-8">
      <div className="bg-white rounded-3xl border border-rose-200 shadow-xl max-w-lg w-full p-6 sm:p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 mx-auto">
          {isSuspended ? <Lock className="w-8 h-8" /> : <AlertTriangle className="w-8 h-8" />}
        </div>

        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            {isSuspended
              ? 'Account Suspended'
              : tenant.status === 'TRIAL'
              ? '14-Day Free Trial Expired'
              : 'Subscription Expired'}
          </span>
          <h2 className="mt-3 text-2xl font-extrabold text-slate-900">{tenant.schoolName}</h2>
          <p className="text-sm text-slate-600 mt-1.5">
            {isSuspended
              ? 'Portal access for this institution has been temporarily paused by the platform administrator.'
              : `Your ${tenant.status === 'TRIAL' ? '14-day trial' : 'subscription'} ended on ${formatShortDate(
                  tenant.expiryDate
                )}. Renew your plan to unlock full ERP access.`}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm space-y-2 text-left">
          <div className="flex justify-between">
            <span className="text-slate-500">School Code</span>
            <span className="font-mono font-bold text-slate-900">{tenant.schoolCode}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Current Plan</span>
            <span className="font-bold text-indigo-700">{tenant.planCode || 'PRO'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Data Safety</span>
            <span className="font-semibold text-emerald-700">100% Preserved &amp; Safe</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition shadow-sm"
          >
            <MessageCircle className="w-4 h-4" />
            Renew via WhatsApp
          </a>
          <button
            type="button"
            onClick={handleRecheck}
            disabled={checking}
            className="py-2.5 px-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            {checking ? 'Checking...' : 'Check Status'}
          </button>
          <button
            type="button"
            onClick={logout}
            className="py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};
