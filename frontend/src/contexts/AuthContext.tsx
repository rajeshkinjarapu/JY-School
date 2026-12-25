import React, { createContext, useEffect, useState } from 'react';
import type { User } from '../types';
import { getMe } from '../api/auth';
import { DataCache } from '../services/dataCache';
import { clearReactQueryPersistence } from '../utils/queryClient';
import { clearSchoolSettingsBrandingCache, getSchoolBranding } from '../config/branding';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (accessToken: string, refreshToken: string, user: User, isSaasPortal?: boolean) => void;
  logout: () => void;
  updateUser: (user: User) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Merge profile photo into user.photoUrl if missing
const mergeProfilePhoto = (userData: any): any => {
  if (!userData) return userData;
  // Student: use student.photoUrl if user.photoUrl is empty
  if (userData.role === 'STUDENT' && !userData.photoUrl && userData.student?.photoUrl) {
    return { ...userData, photoUrl: userData.student.photoUrl };
  }
  // Teacher: use teacher.photoUrl if user.photoUrl is empty
  if (userData.role === 'TEACHER' && !userData.photoUrl && userData.teacher?.photoUrl) {
    return { ...userData, photoUrl: userData.teacher.photoUrl };
  }
  return userData;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  // Unblock UI immediately when cached user + token exist; refresh profile silently in background
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    try {
      return !(localStorage.getItem('accessToken') && localStorage.getItem('user'));
    } catch {
      return true;
    }
  });

  const fetchUser = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      if (token) {
        const response = await getMe();
        const userData = response.data || response;
        if (
          userData?.tenant &&
          !userData.tenant.isPrimary &&
          (userData.tenant.status === 'SUSPENDED' || userData.tenant.isExpired)
        ) {
          const lockMsg =
            userData.tenant.status === 'SUSPENDED'
              ? `${userData.tenant.schoolName} subscription is currently suspended. Please contact your School Admin.`
              : `Your subscription or trial for ${userData.tenant.schoolName} has expired. Please renew your plan to continue.`;
          try {
            sessionStorage.setItem('tenant_lock_notice', lockMsg);
          } catch {}
          clearDashboardCaches();
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          localStorage.removeItem('tenant_branding');
          localStorage.removeItem('saas_portal_mode');
          setUser(null);
          const code = userData.tenant.schoolCode;
          if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/s/') && window.location.pathname !== '/login') {
            window.location.href = code ? `/s/${encodeURIComponent(code)}` : '/login';
          }
          return;
        }
        const merged = mergeProfilePhoto(userData);
        setUser(merged);
        localStorage.setItem('user', JSON.stringify(merged));
      }
    } catch (error) {
      console.error('Fetch user error:', error);
      // Keep cached user if offline or network blip
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  const clearDashboardCaches = () => {
    try {
      DataCache.invalidateAll();
      clearReactQueryPersistence();
      clearSchoolSettingsBrandingCache();
      const prefixes = [
        'jy_dashboard_cache_',
        'jy_exams_cache_',
        'sl_',
        'fin_',
      ];
      const exactKeys = [
        'tl_teachers_cache',
        'jy_rbac_matrix_v1',
        'selected_academic_year',
        'jy_classes_cache_exam',
        'jy_students_cache',
      ];
      Object.keys(localStorage).forEach((k) => {
        if (exactKeys.includes(k) || prefixes.some((p) => k.startsWith(p))) {
          localStorage.removeItem(k);
        }
      });
      Object.keys(sessionStorage).forEach((k) => {
        if (k.startsWith('student_profile_')) {
          sessionStorage.removeItem(k);
        }
      });
    } catch {}
  };

  const login = (accessToken: string, refreshToken: string, userData: User, isSaasPortal = false) => {
    clearDashboardCaches();
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    if (isSaasPortal) {
      localStorage.setItem('saas_portal_mode', 'true');
    } else {
      localStorage.removeItem('saas_portal_mode');
    }
    const merged = mergeProfilePhoto(userData);
    setUser(merged);
    localStorage.setItem('user', JSON.stringify(merged));
    if (!isSaasPortal && merged?.tenant && !merged.tenant.isPrimary) {
      localStorage.setItem('tenant_branding', JSON.stringify(merged.tenant));
    } else {
      localStorage.removeItem('tenant_branding');
    }
    window.dispatchEvent(new CustomEvent('authTenantChanged'));
  };

  const logout = () => {
    const activeTenant = user?.tenant;
    const wasSaasPortal = localStorage.getItem('saas_portal_mode') === 'true';
    const rawWebsiteUrl = String(getSchoolBranding().websiteUrl || '').trim();
    clearDashboardCaches();
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    localStorage.removeItem('tenant_branding');
    localStorage.removeItem('saas_portal_mode');
    setUser(null);
    if (wasSaasPortal) {
      window.location.href = '/saas-login';
      return;
    }
    if (activeTenant && !activeTenant.isPrimary && activeTenant.schoolCode) {
      const currentHost =
        typeof window !== 'undefined'
          ? window.location.hostname.toLowerCase().replace(/^www\./, '')
          : '';
      const cleanCustom = (activeTenant.customDomain || '')
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .split('/')[0]
        .replace(/^www\./, '');
      if (cleanCustom && currentHost === cleanCustom) {
        window.location.href = '/login';
      } else {
        window.location.href = `/s/${encodeURIComponent(activeTenant.schoolCode)}`;
      }
      return;
    }
    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    const isExternalWebsite = /^https?:\/\//i.test(rawWebsiteUrl) && rawWebsiteUrl.replace(/\/+$/, '') !== currentOrigin.replace(/\/+$/, '');
    window.location.href = isExternalWebsite ? rawWebsiteUrl : 'https://jyschool.vercel.app';
  };

  const updateUser = (updatedUser: User) => {
    const merged = mergeProfilePhoto(updatedUser);
    setUser(merged);
    localStorage.setItem('user', JSON.stringify(merged));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
