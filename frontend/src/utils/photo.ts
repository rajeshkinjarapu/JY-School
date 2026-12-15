const getBackendBaseUrl = (): string => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const isLocal = host === 'localhost' || host === '127.0.0.1';
    if (!isLocal && window.location.protocol === 'https:') {
      return '';
    }
    if (!isLocal && host) {
      return `http://${host}:19998`;
    }
  }
  return 'http://localhost:5000';
};

const getActiveTenantSchoolCode = (): string => {
  if (typeof window === 'undefined') return '';
  try {
    const rawUser = localStorage.getItem('user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed?.tenant && !parsed.tenant.isPrimary && parsed.tenant.schoolCode) {
        return String(parsed.tenant.schoolCode).trim().toUpperCase();
      }
    }
    const rawTenant = localStorage.getItem('tenant_branding');
    if (rawTenant) {
      const parsed = JSON.parse(rawTenant);
      if (parsed && !parsed.isPrimary && parsed.schoolCode) {
        return String(parsed.schoolCode).trim().toUpperCase();
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return '';
};

const appendTenantCodeToUserPhoto = (url: string): string => {
  if (!url.includes('/api/users/') || !url.includes('/photo') || url.includes('schoolCode=')) {
    return url;
  }
  const schoolCode = getActiveTenantSchoolCode();
  if (!schoolCode) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}schoolCode=${encodeURIComponent(schoolCode)}`;
};

export const getPhotoUrl = (photoUrl?: string | null): string | undefined => {
  if (!photoUrl) return undefined;

  const trimmed = photoUrl.trim().replace(/\\/g, '/');
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return undefined;

  if (trimmed.startsWith('data:')) {
    return trimmed;
  }

  const backendUrl = getBackendBaseUrl().replace(/\/+$/, '');

  // Rewrite any saved localhost URL to the active backend URL
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(trimmed)) {
    const rewritten = trimmed.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, '');
    const full = `${backendUrl}${rewritten.startsWith('/') ? '' : '/'}${rewritten}`;
    return appendTenantCodeToUserPhoto(full);
  }

  // If it's an external HTTP link, return it as is
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return appendTenantCodeToUserPhoto(trimmed);
  }

  // If it's a relative path (e.g. /api/users/... or /uploads/...), prepend the backend URL
  const resolved = trimmed.startsWith('/') ? `${backendUrl}${trimmed}` : `${backendUrl}/${trimmed}`;
  return appendTenantCodeToUserPhoto(resolved);
};
