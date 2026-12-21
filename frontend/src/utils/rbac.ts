import api from '../api/axios';

export type AccessLevel = 'Full' | 'Manage' | 'View' | 'None';
export type RbacRole = 'SUPER_ADMIN' | 'ADMIN' | 'ACCOUNTANT' | 'TEACHER' | 'TRANSPORT_MANAGER' | 'SECURITY' | 'FRONT_OFFICE';
export type RbacModuleKey =
  | 'students'
  | 'finance'
  | 'exams'
  | 'questionBank'
  | 'attendance'
  | 'hrSalary'
  | 'transport'
  | 'hostel'
  | 'gatePass'
  | 'frontOffice'
  | 'settings';

export type RbacMatrixMap = Record<RbacModuleKey, Record<RbacRole, AccessLevel>>;

export const RBAC_MODULES: { key: RbacModuleKey; label: string }[] = [
  { key: 'students', label: 'Students & Admissions' },
  { key: 'finance', label: 'Finance & Fee Approvals' },
  { key: 'exams', label: 'Exams, Marks & OMR' },
  { key: 'questionBank', label: 'Question Bank & AI Studio' },
  { key: 'attendance', label: 'Attendance & Homework' },
  { key: 'hrSalary', label: 'HR Salary & Payroll' },
  { key: 'transport', label: 'Transport & Fleet' },
  { key: 'hostel', label: 'Hostel & Mess' },
  { key: 'gatePass', label: 'Gate Pass Verification' },
  { key: 'frontOffice', label: 'Front Office & Reception' },
  { key: 'settings', label: 'Website CMS & Settings' },
];

/**
 * Fine-grained sidebar control: every selectable ERP portal sidebar entry, grouped by the
 * module that owns it. `key` is the sidebar route path (`to`) so it maps 1:1 to a nav link.
 * The SaaS owner can hide individual options per tenant on top of module-level entitlements.
 */
export type SidebarOptionGroupKey = RbacModuleKey | 'core';

export interface SidebarOptionDef {
  key: string;
  label: string;
  group: SidebarOptionGroupKey;
}

export const SIDEBAR_OPTION_CATALOG: SidebarOptionDef[] = [
  // Core navigation (not tied to a purchasable module)
  { key: '/dashboard', label: 'Dashboard', group: 'core' },
  { key: '/announcements', label: 'Announcements', group: 'core' },
  { key: '/messages', label: 'Messages', group: 'core' },
  { key: '/profile', label: 'My Profile', group: 'core' },

  // Students & Admissions
  { key: '/students', label: 'Students', group: 'students' },
  { key: '/students/birthdays', label: 'Birthdays', group: 'students' },
  { key: '/students/promotion', label: 'Promotion', group: 'students' },
  { key: '/admissions', label: 'Admissions', group: 'students' },
  { key: '/admissions/register', label: 'New Admission (Register)', group: 'students' },
  { key: '/teachers', label: 'Teachers', group: 'students' },
  { key: '/teachers/classes', label: 'My Classes (Teacher)', group: 'students' },
  { key: '/teachers/students', label: 'Students (Teacher)', group: 'students' },
  { key: '/classes', label: 'Classes', group: 'students' },
  { key: '/subjects', label: 'Subjects', group: 'students' },
  { key: '/address-collection/admin', label: 'Address Data', group: 'students' },
  { key: '/address-collection/teacher', label: 'Address Data (Teacher)', group: 'students' },
  { key: '/student-feedback/admin', label: 'Student Feedback', group: 'students' },
  { key: '/student-feedback/teacher', label: 'Student Feedback (Teacher)', group: 'students' },

  // Attendance & Homework
  { key: '/attendance', label: 'Student Attendance', group: 'attendance' },
  { key: '/attendance/missing-dates', label: 'Attendance Audit', group: 'attendance' },
  { key: '/homework', label: 'Homework', group: 'attendance' },

  // Exams, Marks & OMR
  { key: '/exams', label: 'Examination', group: 'exams' },
  { key: '/competitive-exams', label: 'Online Exam Module', group: 'exams' },
  { key: '/timetable', label: 'Timetable', group: 'exams' },
  { key: '/reports', label: 'Reports', group: 'exams' },

  // Finance & Fee Approvals
  { key: '/finance', label: 'Finance', group: 'finance' },
  { key: '/collect-payment', label: 'Collect Fees', group: 'finance' },
  { key: '/fee-payment', label: 'Fees Records', group: 'finance' },
  { key: '/fee-reminder', label: 'Dues / Pending', group: 'finance' },
  { key: '/finance/pending-approvals', label: 'Receipts', group: 'finance' },

  // HR Salary & Payroll
  { key: '/hr', label: 'HR & Staff Hub', group: 'hrSalary' },
  { key: '/leave', label: 'Leave', group: 'hrSalary' },
  { key: '/salary', label: 'My Salary', group: 'hrSalary' },
  { key: '/hr/salary', label: 'HR Salary', group: 'hrSalary' },

  // Question Bank & AI Studio
  { key: '/question-bank', label: 'Question Bank', group: 'questionBank' },

  // Transport & Fleet
  { key: '/transport', label: 'Transport', group: 'transport' },

  // Hostel & Mess
  { key: '/hostel', label: 'Hostel & Mess', group: 'hostel' },
  { key: '/hostel/gate-pass', label: 'Hostel Gate Pass', group: 'hostel' },

  // Gate Pass Verification
  { key: '/leave/gate-pass', label: 'Gate Pass', group: 'gatePass' },
  { key: '/gate-pass', label: 'Gate Pass & Visitors', group: 'gatePass' },

  // Front Office & Reception
  { key: '/front-office', label: 'Front Office', group: 'frontOffice' },

  // Website CMS & Settings
  { key: '/office-tools', label: 'Office Tools', group: 'settings' },
  { key: '/id-cards', label: 'ID Cards', group: 'settings' },
  { key: '/staff-management', label: 'Staff Roles', group: 'settings' },
  { key: '/settings/app-permissions', label: 'App Controls', group: 'settings' },
  { key: '/settings/ui-controls', label: 'Dashboard Controls', group: 'settings' },
  { key: '/settings/app-module-icons', label: 'App Module Icons', group: 'settings' },
  { key: '/app-installs', label: 'Mobile App Monitoring', group: 'settings' },
  { key: '/settings/website', label: 'Website Admin', group: 'settings' },
  { key: '/settings', label: 'Settings', group: 'settings' },
];

export const getSidebarOptionGroupLabel = (group: SidebarOptionGroupKey): string =>
  group === 'core' ? 'Core Navigation' : RBAC_MODULES.find((m) => m.key === group)?.label || group;

export const DEFAULT_RBAC_MATRIX: RbacMatrixMap = {
  students:     { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'View',   TEACHER: 'Manage', TRANSPORT_MANAGER: 'View', SECURITY: 'None', FRONT_OFFICE: 'View' },
  finance:      { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'Full',   TEACHER: 'None',   TRANSPORT_MANAGER: 'None', SECURITY: 'None', FRONT_OFFICE: 'View' },
  exams:        { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'None',   TEACHER: 'Manage', TRANSPORT_MANAGER: 'None', SECURITY: 'None', FRONT_OFFICE: 'None' },
  questionBank: { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'None',   TEACHER: 'Manage', TRANSPORT_MANAGER: 'None', SECURITY: 'None', FRONT_OFFICE: 'None' },
  attendance:   { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'View',   TEACHER: 'Full',   TRANSPORT_MANAGER: 'None', SECURITY: 'None', FRONT_OFFICE: 'None' },
  hrSalary:     { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'Manage', TEACHER: 'View',   TRANSPORT_MANAGER: 'None', SECURITY: 'None', FRONT_OFFICE: 'None' },
  transport:    { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'View',   TEACHER: 'None',   TRANSPORT_MANAGER: 'Full', SECURITY: 'None', FRONT_OFFICE: 'None' },
  hostel:       { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'View',   TEACHER: 'View',   TRANSPORT_MANAGER: 'None', SECURITY: 'View', FRONT_OFFICE: 'None' },
  gatePass:     { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'None',   TEACHER: 'Manage', TRANSPORT_MANAGER: 'None', SECURITY: 'Manage', FRONT_OFFICE: 'View' },
  frontOffice:  { SUPER_ADMIN: 'Full', ADMIN: 'Full',   ACCOUNTANT: 'View',   TEACHER: 'View',   TRANSPORT_MANAGER: 'None', SECURITY: 'View', FRONT_OFFICE: 'Full' },
  settings:     { SUPER_ADMIN: 'Full', ADMIN: 'Manage', ACCOUNTANT: 'None',   TEACHER: 'None',   TRANSPORT_MANAGER: 'None', SECURITY: 'None', FRONT_OFFICE: 'None' },
};

const STORAGE_KEY = 'jy_rbac_matrix_v1';

export const getCachedRbacMatrix = (): RbacMatrixMap => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_RBAC_MATRIX, ...parsed };
    }
  } catch {}
  return JSON.parse(JSON.stringify(DEFAULT_RBAC_MATRIX));
};

export const saveRbacMatrixCache = (matrix: RbacMatrixMap) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(matrix));
    window.dispatchEvent(new Event('rbacMatrixUpdated'));
  } catch {}
};

export const syncRbacMatrixFromServer = async (): Promise<RbacMatrixMap> => {
  try {
    const res: any = await api.get('/api/users/rbac-matrix');
    const payload = res?.data?.data !== undefined ? res.data.data : res?.data;
    if (payload?.matrix) {
      saveRbacMatrixCache(payload.matrix);
      return payload.matrix;
    }
  } catch {}
  return getCachedRbacMatrix();
};

export const resolveModuleFromRoutePath = (pathname: string): RbacModuleKey | null => {
  const p = (pathname || '').toLowerCase();
  if (p.startsWith('/leave/gate-pass') || p.startsWith('/gate-pass')) return 'gatePass';
  if (p.startsWith('/students') || p.startsWith('/admissions') || p.startsWith('/classes') || p.startsWith('/subjects') || p.startsWith('/teachers') || p.startsWith('/address-collection')) return 'students';
  if (p.startsWith('/finance') || p.startsWith('/fee-payment') || p.startsWith('/collect-payment') || p.startsWith('/fee-reminder')) return 'finance';
  if (p.startsWith('/question-bank') || p.startsWith('/competitive-question-bank')) return 'questionBank';
  if (p.startsWith('/exams') || p.startsWith('/competitive-exams') || p.startsWith('/online-exams') || p.startsWith('/timetable') || p.startsWith('/answer-key') || p.startsWith('/reports')) return 'exams';
  if (p.startsWith('/attendance') || p.startsWith('/teacher-attendance') || p.startsWith('/homework') || p.startsWith('/holidays')) return 'attendance';
  if (p.startsWith('/hr') || p.startsWith('/salary') || p.startsWith('/leave')) return 'hrSalary';
  if (p.startsWith('/transport')) return 'transport';
  if (p.startsWith('/hostel')) return 'hostel';
  if (p.startsWith('/front-office')) return 'frontOffice';
  if (p.startsWith('/settings') || p.startsWith('/staff-management') || p.startsWith('/office-tools') || p.startsWith('/id-cards')) return 'settings';
  return null;
};

/**
 * A school's SaaS onboarding entitlements decide which ERP modules appear in its portal.
 * `enabledModules` === null means the tenant is unrestricted (primary flagship school or
 * no entitlements configured). The settings module is always-on so an admin can never lock out.
 */
export const isModuleEntitled = (
  enabledModules: string[] | null | undefined,
  modKey: RbacModuleKey
): boolean => {
  if (!enabledModules) return true;
  if (modKey === 'settings') return true;
  return enabledModules.includes(modKey);
};

/**
 * Normalises the entitlements carried on the authenticated user's tenant.
 * Returns `null` when the tenant should be treated as unrestricted.
 */
export const resolveTenantEnabledModules = (
  tenant?: { isPrimary?: boolean; enabledModules?: string[] | null } | null
): string[] | null => {
  if (!tenant || tenant.isPrimary) return null;
  return Array.isArray(tenant.enabledModules) && tenant.enabledModules.length > 0
    ? tenant.enabledModules
    : null;
};

/**
 * Per-tenant sidebar options the SaaS owner explicitly hid (list of sidebar route paths).
 * Returns `null` when the tenant is unrestricted / nothing has been hidden.
 */
export const resolveTenantHiddenSidebarItems = (
  tenant?: { isPrimary?: boolean; hiddenSidebarItems?: string[] | null } | null
): string[] | null => {
  if (!tenant || tenant.isPrimary) return null;
  return Array.isArray(tenant.hiddenSidebarItems) && tenant.hiddenSidebarItems.length > 0
    ? tenant.hiddenSidebarItems
    : null;
};

/** True when a sidebar route path was hidden via SaaS offering / settings. */
export const isSidebarOptionHidden = (
  hidden: string[] | null | undefined,
  route: string
): boolean => {
  if (!hidden || hidden.length === 0) return false;
  return hidden.includes(route);
};
