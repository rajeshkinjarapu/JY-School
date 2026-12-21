import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LoadingSpinner } from '../components/UI/LoadingSpinner';
import type { Role } from '../types';
import { getCachedRbacMatrix, resolveModuleFromRoutePath, isModuleEntitled, resolveTenantEnabledModules, resolveTenantHiddenSidebarItems, isSidebarOptionHidden, SIDEBAR_OPTION_CATALOG, type RbacRole } from '../utils/rbac';

interface ProtectedRouteProps {
  children: React.ReactElement;
  allowedRoles?: Role[];
}

const MANAGED_STAFF_ROLES: RbacRole[] = ['ADMIN', 'ACCOUNTANT', 'TEACHER', 'TRANSPORT_MANAGER', 'SECURITY', 'FRONT_OFFICE'];

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
}) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();
  const [matrix, setMatrix] = useState(getCachedRbacMatrix);

  useEffect(() => {
    const handleRefresh = () => setMatrix(getCachedRbacMatrix());
    window.addEventListener('rbacMatrixUpdated', handleRefresh);
    return () => window.removeEventListener('rbacMatrixUpdated', handleRefresh);
  }, []);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const isSaasPortalHost =
    typeof window !== 'undefined' &&
    ['royalkuberaa.online', 'www.royalkuberaa.online'].includes(
      window.location.hostname.toLowerCase()
    );

  if (!isAuthenticated || !user) {
    if (location.pathname === '/admissions/register') {
      return <Navigate to="/apply" replace />;
    }
    if (location.pathname.startsWith('/saas-admin') || (location.pathname === '/' && isSaasPortalHost)) {
      return <Navigate to="/saas-login" state={{ from: location }} replace />;
    }
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (location.pathname.startsWith('/saas-admin')) {
    const isClientTenantUser = Boolean(user.tenant && !user.tenant.isPrimary);
    const isOwnerRole = user.role === 'SUPER_ADMIN' || user.role === 'GROUP_CHAIRMAN';
    if (!isOwnerRole || isClientTenantUser) {
      return <Navigate to="/dashboard" replace />;
    }
    return children;
  }

  // Modules the school did not purchase during SaaS onboarding are unreachable for every user
  const modKey = resolveModuleFromRoutePath(location.pathname);
  const enabledModules = resolveTenantEnabledModules(user.tenant);
  if (modKey && !isModuleEntitled(enabledModules, modKey)) {
    return <Navigate to="/dashboard" replace />;
  }

  // Sidebar options the SaaS owner explicitly hid for this tenant are also unreachable by URL
  const hiddenSidebarItems = resolveTenantHiddenSidebarItems(user.tenant);
  if (
    SIDEBAR_OPTION_CATALOG.some((o) => o.key === location.pathname) &&
    isSidebarOptionHidden(hiddenSidebarItems, location.pathname)
  ) {
    return <Navigate to="/dashboard" replace />;
  }

  if (user.role === 'SUPER_ADMIN') {
    return children;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  if (modKey && MANAGED_STAFF_ROLES.includes(user.role as RbacRole)) {
    const level = matrix[modKey]?.[user.role as RbacRole];
    if (level === 'None') {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
};
export default ProtectedRoute;
