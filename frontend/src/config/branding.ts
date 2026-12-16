// Centralized school branding (white-label + multi-tenant runtime config).
// Primary flagship (SVJY) preserves its configured defaults, while any onboarded
// client institution dynamically resolves its own name, address, phone, email, and logo.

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

const SETTINGS_BRANDING_KEY = 'school_settings_branding';

export interface DynamicSchoolBranding {
  isPrimary: boolean;
  schoolCode: string;
  schoolName: string;
  shortName: string;
  tagline: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  websiteUrl: string;
  upiId: string;
  logoUrl: string;
  examCenter: string;
  rollNoSample: string;
}

function readStoredJson<T = any>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function cacheSchoolSettingsBranding(settingsData: any): void {
  if (typeof window === 'undefined' || !settingsData || typeof settingsData !== 'object') return;
  try {
    const user = readStoredJson<any>('user');
    const tenantScope = user?.tenant?.id || user?.tenant?.schoolCode || 'MASTER';
    const payload = {
      tenantScope,
      schoolName: settingsData.schoolName || '',
      schoolSubtitle: settingsData.schoolSubtitle || '',
      address: settingsData.address || '',
      phone: settingsData.phone || '',
      email: settingsData.email || '',
      website: settingsData.realWebsite || settingsData.website || '',
      logoUrl: settingsData.logoUrl || '',
      upiId: settingsData.upiId || '',
      examCenterOverride: settingsData.examCenterOverride || '',
    };
    localStorage.setItem(SETTINGS_BRANDING_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage write errors
  }
}

export function clearSchoolSettingsBrandingCache(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(SETTINGS_BRANDING_KEY);
  } catch {}
}

export function getSchoolBranding(): DynamicSchoolBranding {
  const user = readStoredJson<any>('user');
  const tenant = user?.tenant || readStoredJson<any>('tenant_branding');
  const tenantScope = tenant?.id || tenant?.schoolCode || 'MASTER';
  const storedSettings = readStoredJson<any>(SETTINGS_BRANDING_KEY);
  const settings = storedSettings && storedSettings.tenantScope === tenantScope ? storedSettings : null;

  const isClientTenant = Boolean(tenant && tenant.isPrimary === false);
  const cleanOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  if (isClientTenant) {
    const schoolCode = String(tenant.schoolCode || '').toUpperCase();
    const resolvedName = String(settings?.schoolName || tenant.schoolName || 'School ERP').trim();
    const resolvedCity = String(tenant.city || '').trim();
    const resolvedState = String(tenant.state || '').trim();
    const fallbackAddr = [resolvedCity, resolvedState].filter(Boolean).join(', ');
    const resolvedAddress = String(settings?.address || fallbackAddr || '').trim();

    return {
      isPrimary: false,
      schoolCode,
      schoolName: resolvedName,
      shortName: resolvedName,
      tagline: String(settings?.schoolSubtitle || tenant.tagline || 'Academic & ERP Portal').trim(),
      address: resolvedAddress,
      city: resolvedCity,
      state: resolvedState,
      phone: String(settings?.phone || '').trim(),
      email: String(settings?.email || '').trim(),
      websiteUrl: String(settings?.website || cleanOrigin).trim(),
      upiId: String(settings?.upiId || '').trim(),
      logoUrl: String(settings?.logoUrl || tenant.logoUrl || '').trim(),
      examCenter: String(settings?.examCenterOverride || `${resolvedName} Campus`).trim(),
      rollNoSample: `${schoolCode || 'SCH'}-2026-001`,
    };
  }

  return {
    isPrimary: true,
    schoolCode: String(tenant?.schoolCode || 'SVJY').toUpperCase(),
    schoolName: String(settings?.schoolName || SCHOOL_NAME).trim(),
    shortName: String(SCHOOL_SHORT_NAME).trim(),
    tagline: String(settings?.schoolSubtitle || '(IIT-JEE / NEET Foundation – Olympiads)').trim(),
    address: String(
      settings?.address ||
        (isDemoPortal ? 'Main Campus, Hyderabad' : 'Opp. Hero Showroom, SVL Paradise Campus, Narasannapeta')
    ).trim(),
    city: isDemoPortal ? 'Hyderabad' : 'Narasannapeta',
    state: isDemoPortal ? 'Telangana' : 'Andhra Pradesh',
    phone: String(settings?.phone || (isDemoPortal ? '+91 90000 00000' : '+91 9502924437')).trim(),
    email: String(settings?.email || (isDemoPortal ? 'admin@rajeshacademy.edu.in' : 'admin@jyschool.com')).trim(),
    websiteUrl: String(settings?.website || (isDemoPortal ? cleanOrigin : 'https://jyschool.vercel.app')).trim(),
    upiId: String(settings?.upiId || (isDemoPortal ? 'rajeshacademy@upi' : 'jyschool@upi')).trim(),
    logoUrl: String(settings?.logoUrl || tenant?.logoUrl || '/logo.png').trim(),
    examCenter: String(settings?.examCenterOverride || (isDemoPortal ? 'Main Academy Campus' : 'JY School SVL Paradise Campus')).trim(),
    rollNoSample: isDemoPortal ? 'RIA-2026-001' : 'SVJY-2026-045',
  };
}

export function isClientTenantActive(): boolean {
  return !getSchoolBranding().isPrimary;
}

export function getEffectiveSchoolName(override?: string | null): string {
  const b = getSchoolBranding();
  if (override && String(override).trim()) {
    const val = String(override).trim();
    if (!b.isPrimary && /^(SRI VENKATESWARA JY SCHOOL|JY SCHOOL)$/i.test(val)) {
      return b.schoolName;
    }
    return val;
  }
  return b.schoolName;
}

export function getEffectiveSchoolShortName(override?: string | null): string {
  const b = getSchoolBranding();
  if (override && String(override).trim()) {
    const val = String(override).trim();
    if (!b.isPrimary && /^(SRI VENKATESWARA JY SCHOOL|JY SCHOOL)$/i.test(val)) {
      return b.shortName;
    }
    return val;
  }
  return b.shortName;
}

export function getEffectiveSchoolAddress(override?: string | null): string {
  const b = getSchoolBranding();
  if (override && String(override).trim()) {
    const val = String(override).trim();
    if (!b.isPrimary && /SVL Paradise|Narasannapeta/i.test(val)) {
      return b.address;
    }
    return val;
  }
  return b.address;
}

export function getEffectiveSchoolCity(override?: string | null): string {
  const b = getSchoolBranding();
  if (override && String(override).trim()) {
    const val = String(override).trim();
    if (!b.isPrimary && /^Narasannapeta$/i.test(val)) {
      return b.city;
    }
    return val;
  }
  return b.city;
}

export function getEffectiveSchoolPhone(override?: string | null): string {
  const b = getSchoolBranding();
  if (override && String(override).trim()) {
    return String(override).trim();
  }
  return b.phone;
}

export function setDocumentFavicon(iconUrl?: string | null): void {
  if (typeof document === 'undefined') return;
  const resolved = String(iconUrl || '').trim() || '/logo.png';
  const type = /\.(jpe?g|webp)(\?|$)/i.test(resolved) ? 'image/jpeg' : 'image/png';

  const oldLinks = document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="shortcut icon"]');
  oldLinks.forEach((node) => node.parentNode?.removeChild(node));

  const link = document.createElement('link');
  link.rel = 'icon';
  link.type = type;
  link.href = resolved;
  document.head.appendChild(link);
}

export function getEffectiveWebsiteUrl(override?: string | null): string {
  const b = getSchoolBranding();
  if (override && String(override).trim()) {
    const val = String(override).trim();
    if (!b.isPrimary && val.includes('jyschool.vercel.app')) {
      return b.websiteUrl;
    }
    return val;
  }
  return b.websiteUrl;
}

