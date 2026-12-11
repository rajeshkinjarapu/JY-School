// Centralized school branding (white-label config).
// To rebrand for another school, set SCHOOL_NAME / SCHOOL_SHORT_NAME
// environment variables — no need to edit individual controllers.

export const SCHOOL_NAME =
  (process.env.SCHOOL_NAME || '').trim() || 'SRI VENKATESWARA JY SCHOOL';

export const SCHOOL_SHORT_NAME =
  (process.env.SCHOOL_SHORT_NAME || '').trim() || 'JY SCHOOL';
