// Centralized school branding (white-label config).
// To rebrand for another school, set VITE_SCHOOL_NAME / VITE_SCHOOL_SHORT_NAME
// in the .env file — no need to edit individual pages.

const env = import.meta.env as Record<string, string | undefined>;
const isDemoPortal =
  env.VITE_DEMO_MODE === 'true' ||
  (typeof window !== 'undefined' &&
    (window.location.port === '19997' || window.location.hostname.toLowerCase().includes('demo')));

export const SCHOOL_NAME =
  (env.VITE_SCHOOL_NAME || '').trim() ||
  (isDemoPortal ? 'RAJESH INTERNATIONAL ACADEMY' : 'SRI VENKATESWARA JY SCHOOL');

export const SCHOOL_SHORT_NAME =
  (env.VITE_SCHOOL_SHORT_NAME || '').trim() ||
  (isDemoPortal ? 'RAJESH ACADEMY' : 'JY SCHOOL');
