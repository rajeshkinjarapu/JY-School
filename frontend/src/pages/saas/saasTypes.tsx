import React from 'react';
import { Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';

export interface SaasPlan {
  id: string;
  code: string;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  maxStudents: number;
  maxStaff: number;
  features: string[];
  accentColor: string;
  isPopular: boolean;
  isActive: boolean;
}

/** Roles whose mobile app layout the SaaS owner can control. */
export type AppLayoutRole =
  | 'TEACHER'
  | 'STUDENT'
  | 'ADMIN'
  | 'ACCOUNTANT'
  | 'TRANSPORT_MANAGER'
  | 'SECURITY'
  | 'FRONT_OFFICE';

/** Where a mobile app feature can be placed. */
export type AppPlacementZone = 'DASHBOARD' | 'BOTTOM_NAV' | 'MORE' | 'HIDDEN';

export interface AppPlacement {
  placement: AppPlacementZone;
  order: number;
}

export interface AppFeatureCatalogItem {
  key: string;
  label: string;
  category: string;
  defaultEnabled: boolean;
  defaultPlacement: AppPlacementZone;
  defaultOrder: number;
}

/** Per-role app layout: role → feature key → placement. */
export type AppLayoutMap = Partial<Record<AppLayoutRole, Record<string, AppPlacement>>>;

export interface SaasSchool {
  id: string;
  schoolCode: string;
  schoolName: string;
  tagline: string;
  boardType: string;
  city: string;
  state: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  customDomain: string;
  logoUrl: string;
  planCode: string;
  status: 'ACTIVE' | 'TRIAL' | 'SUSPENDED';
  maxStudents: number;
  currentStudents: number;
  monthlyFee: number;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  trialEndsAt: string | null;
  subscriptionEndsAt: string | null;
  adminUserId: string | null;
  adminEmail: string;
  isPrimary: boolean;
  /** ERP module keys entitled to this school. `null` means every module is entitled. */
  enabledModules?: string[] | null;
  /** Sidebar route paths explicitly hidden from this school's portal. `null`/empty means nothing is hidden. */
  hiddenSidebarItems?: string[] | null;
  /** Per-role mobile app layout (what appears on the Flutter app dashboard / nav / more menu). */
  appLayout?: AppLayoutMap | null;
  daysRemaining?: number | null;
  isExpired?: boolean;
  isExpiringSoon?: boolean;
  expiryDate?: string | null;
  createdAt: string;
}

export interface SaasInvoice {
  id: string;
  invoiceNo: string;
  schoolId: string;
  schoolName: string;
  planCode: string;
  amount: number;
  billingCycle: string;
  paymentMethod: string;
  transactionRef: string;
  status: 'PAID' | 'PENDING' | 'FAILED';
  periodStart: string;
  periodEnd: string;
  notes: string;
  createdAt: string;
}

export interface SaasActivityLog {
  id: string;
  schoolId: string | null;
  schoolName: string;
  action: string;
  details: string;
  actorName: string;
  createdAt: string;
}

export interface SaasOverviewResponse {
  stats: {
    totalSchools: number;
    activeSchools: number;
    trialSchools: number;
    suspendedSchools: number;
    expiringSoonCount?: number;
    mrr: number;
    arr: number;
    totalPaidRevenue: number;
    totalAllocatedSeats: number;
    totalActiveStudents: number;
  };
  plans: SaasPlan[];
  schools: SaasSchool[];
  invoices: SaasInvoice[];
  activityLogs: SaasActivityLog[];
}

export function formatINR(val: number): string {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function getStatusPill(status: string) {
  if (status === 'ACTIVE') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap bg-emerald-100 text-emerald-800 border border-emerald-300/80 shadow-2xs">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
        Active Paid
      </span>
    );
  }
  if (status === 'TRIAL') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap bg-amber-100 text-amber-800 border border-amber-300/80 shadow-2xs">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
        14-Day Trial
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap bg-rose-100 text-rose-800 border border-rose-300/80 shadow-2xs">
      <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
      Suspended
    </span>
  );
}

export function getPlanBadge(code: string) {
  const upper = (code || 'PRO').toUpperCase();
  if (upper === 'AI') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold whitespace-nowrap bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-2xs">
        <Sparkles className="w-3 h-3 text-amber-200" />
        AI SUITE
      </span>
    );
  }
  if (upper === 'PRO') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold whitespace-nowrap bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-2xs">
        GROWTH PRO
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold whitespace-nowrap bg-gradient-to-r from-sky-500 to-cyan-600 text-white shadow-2xs">
      STARTER
    </span>
  );
}

/**
 * Opens an isolated print preview window for a SaaS subscription invoice receipt.
 */
export function printSaasInvoiceReceipt(inv: SaasInvoice) {
  const win = window.open('', '_blank', 'width=760,height=680');
  if (!win) {
    toast.error('Please allow popups to print receipt');
    return;
  }
  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${inv.invoiceNo} - SaaS Subscription Receipt</title>
        <style>
          body { font-family: 'Segoe UI', system-ui, sans-serif; background: #f8fafc; margin: 0; padding: 32px; color: #1e293b; }
          .card { max-width: 640px; margin: auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; box-shadow: 0 4px 20px rgba(15,23,42,0.06); }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #eff6ff; padding-bottom: 20px; margin-bottom: 24px; }
          .brand { font-size: 20px; font-weight: 800; color: #1e3a8a; }
          .sub { font-size: 12px; color: #64748b; margin-top: 4px; }
          .badge { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
          .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 600; }
          .val { font-size: 14px; font-weight: 600; color: #0f172a; margin-top: 3px; }
          .amountBox { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 18px; display: flex; justify-content: space-between; align-items: center; }
          .amount { font-size: 26px; font-weight: 800; color: #1d4ed8; }
          .footer { margin-top: 28px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px dashed #cbd5e1; padding-top: 16px; }
          @media print { body { background: #fff; padding: 0; } .card { box-shadow: none; border: none; } }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="header">
            <div>
              <div class="brand">Rajesh SaaS Cloud</div>
              <div class="sub">Official Subscription & License Tax Receipt</div>
            </div>
            <span class="badge">${inv.status}</span>
          </div>
          <div class="grid">
            <div><div class="label">Invoice Number</div><div class="val">${inv.invoiceNo}</div></div>
            <div><div class="label">Issued Date</div><div class="val">${formatDate(inv.createdAt)}</div></div>
            <div><div class="label">Institution Name</div><div class="val">${inv.schoolName}</div></div>
            <div><div class="label">Subscription Tier</div><div class="val">${inv.planCode} (${inv.billingCycle})</div></div>
            <div><div class="label">Payment Method</div><div class="val">${inv.paymentMethod} ${inv.transactionRef ? '• ' + inv.transactionRef : ''}</div></div>
            <div><div class="label">Validity Period</div><div class="val">${formatDate(inv.periodStart)} — ${formatDate(inv.periodEnd)}</div></div>
          </div>
          <div class="amountBox">
            <div>
              <div class="label">Total Subscription Amount</div>
              <div class="sub">${inv.notes || 'Cloud ERP License & Support'}</div>
            </div>
            <div class="amount">${formatINR(inv.amount)}</div>
          </div>
          <div class="footer">Thank you for partnering with Rajesh SaaS Cloud Platform.</div>
        </div>
        <script>window.onload = function(){ window.print(); }</script>
      </body>
    </html>
  `);
  win.document.close();
}
