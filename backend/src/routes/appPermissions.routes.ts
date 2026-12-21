import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { authenticate, authorize } from '../middlewares/auth';
import { Role } from '../types/enums';
import { getCurrentDbKey } from '../utils/prisma';

const router = Router();

export type AppPermissionRole =
  | 'TEACHER'
  | 'STUDENT'
  | 'ADMIN'
  | 'ACCOUNTANT'
  | 'TRANSPORT_MANAGER'
  | 'SECURITY'
  | 'FRONT_OFFICE';

export type PlacementZone = 'DASHBOARD' | 'BOTTOM_NAV' | 'MORE' | 'HIDDEN';

export interface FeaturePlacement {
  placement: PlacementZone;
  order: number;
}

const SUPPORTED_ROLES: AppPermissionRole[] = [
  'TEACHER',
  'STUDENT',
  'ADMIN',
  'ACCOUNTANT',
  'TRANSPORT_MANAGER',
  'SECURITY',
  'FRONT_OFFICE',
];

const VALID_PLACEMENTS: PlacementZone[] = ['DASHBOARD', 'BOTTOM_NAV', 'MORE', 'HIDDEN'];

export interface FeatureCatalogItem {
  key: string;
  label: string;
  category: string;
  defaultEnabled: boolean;
  defaultPlacement: PlacementZone;
  defaultOrder: number;
}

function item(
  key: string,
  label: string,
  defaultPlacement: PlacementZone,
  defaultOrder: number,
  defaultEnabled = true
): FeatureCatalogItem {
  const category =
    defaultPlacement === 'BOTTOM_NAV'
      ? 'Bottom Navigation'
      : defaultPlacement === 'MORE'
        ? 'More & Hubs'
        : 'Dashboard Grid';
  return { key, label, category, defaultEnabled, defaultPlacement, defaultOrder };
}

export const TEACHER_FEATURES: FeatureCatalogItem[] = [
  // Dashboard Grid
  item('mark_attendance', 'Mark Attendance', 'DASHBOARD', 1),
  item('my_students', 'My Students', 'DASHBOARD', 2),
  item('timetable', 'Time Table', 'DASHBOARD', 3),
  item('marks_entry', 'Marks Entry', 'DASHBOARD', 4),
  item('results', 'Results', 'DASHBOARD', 5),
  item('progress_cards', 'Progress Cards', 'DASHBOARD', 6),
  item('fee_reminder', 'Fee Reminder', 'DASHBOARD', 7),
  item('homework', 'Home Work', 'DASHBOARD', 8),
  item('leave_apply', 'Leave Apply', 'DASHBOARD', 9),
  item('talent_test', 'Ramanujan Talent Test', 'DASHBOARD', 10),
  item('online_exam', 'Online Exam', 'DASHBOARD', 11),
  item('teacher_salary', 'My Salary & Payslips', 'DASHBOARD', 12),
  // Bottom Navigation
  item('tab_home', 'Home Tab', 'BOTTOM_NAV', 1),
  item('tab_finance', 'Finance Tab', 'BOTTOM_NAV', 2),
  item('tab_exam', 'Exam Tab', 'BOTTOM_NAV', 3),
  item('tab_quiz', 'Quiz Tab', 'BOTTOM_NAV', 4),
  item('tab_more', 'More Tab', 'BOTTOM_NAV', 5),
  // More & Hubs
  item('admissions', 'Admissions', 'MORE', 1),
  item('question_papers', 'Question Papers', 'MORE', 2),
  item('answer_keys', 'Answer Keys', 'MORE', 3),
  item('teacher_attendance', 'My Attendance', 'MORE', 4),
  item('subjects', 'Subjects', 'MORE', 5),
  item('address_data', 'Address Data', 'MORE', 6),
  item('student_feedback', 'Student Feedback', 'MORE', 7),
  item('gate_pass', 'Gate Pass', 'MORE', 8),
  item('school_events', 'School Events', 'MORE', 9),
  item('transport', 'Transport', 'MORE', 10),
  item('competitive_quiz', 'Competitive Quiz', 'MORE', 11),
  item('announcements', 'Announcements', 'MORE', 12),
  item('messages', 'Messages', 'MORE', 13),
];

export const STUDENT_FEATURES: FeatureCatalogItem[] = [
  // Dashboard Grid
  item('my_attendance', 'My Attendance', 'DASHBOARD', 1),
  item('fee_status', 'Fee Status', 'DASHBOARD', 2),
  item('exam_results', 'Exam Results', 'DASHBOARD', 3),
  item('timetable', 'Time Table', 'DASHBOARD', 4),
  // Bottom Navigation
  item('tab_home', 'Home Tab', 'BOTTOM_NAV', 1),
  item('tab_exam', 'Exam Tab', 'BOTTOM_NAV', 2),
  item('tab_transport', 'Transport Tab', 'BOTTOM_NAV', 4),
  item('tab_more', 'More Tab', 'BOTTOM_NAV', 5),
  // More & Hubs
  item('gate_pass', 'Gate Pass', 'MORE', 1),
  item('leave_apply', 'Leave Apply', 'MORE', 2),
  item('messages', 'Messages', 'MORE', 3),
  item('online_exam', 'Online Exam', 'MORE', 4),
  item('homework', 'Home Work', 'MORE', 5),
  item('progress_cards', 'Progress Cards', 'MORE', 6),
  item('competitive_quiz', 'Competitive Quiz', 'MORE', 7),
  item('announcements', 'Announcements', 'MORE', 8),
  item('school_events', 'School Events', 'MORE', 9),
  item('transport', 'Transport', 'MORE', 10),
];

export const ADMIN_FEATURES: FeatureCatalogItem[] = [
  // Dashboard Grid
  item('fees_collect', 'Collect Fee / Finance', 'DASHBOARD', 1),
  item('exams', 'Exams & Results', 'DASHBOARD', 2),
  item('student_fees', 'Student Fee Balances', 'DASHBOARD', 3),
  item('progress_cards', 'Progress Cards', 'DASHBOARD', 4),
  item('leave_approvals', 'Leave Approvals', 'DASHBOARD', 5),
  // Bottom Navigation
  item('tab_home', 'Home Tab', 'BOTTOM_NAV', 1),
  item('tab_exam', 'Exam Tab', 'BOTTOM_NAV', 2),
  item('tab_finance', 'Finance Tab', 'BOTTOM_NAV', 3),
  item('tab_transport', 'Transport Tab', 'BOTTOM_NAV', 4),
  item('tab_more', 'More Tab', 'BOTTOM_NAV', 5),
  // More & Modules
  item('students', 'Students Directory', 'MORE', 1),
  item('teachers', 'Teachers Directory', 'MORE', 2),
  item('classes', 'Classes & Sections', 'MORE', 3),
  item('admissions', 'Admissions', 'MORE', 4),
  item('fee_installments', 'Installment Reports', 'MORE', 5),
  item('transactions', 'Transactions', 'MORE', 6),
  item('fee_reminder', 'Fee Reminder', 'MORE', 7),
  item('results', 'Results', 'MORE', 8),
  item('question_papers', 'Question Papers', 'MORE', 9),
  item('answer_keys', 'Answer Keys', 'MORE', 10),
  item('marks_entry', 'Marks Entry', 'MORE', 11),
  item('online_exam', 'Online Exam', 'MORE', 12),
  item('talent_test', 'Ramanujan Talent Test', 'MORE', 13),
  item('attendance', 'Attendance', 'MORE', 14),
  item('homework', 'Home Work', 'MORE', 15),
  item('subjects', 'Subjects', 'MORE', 16),
  item('address_data', 'Address Data', 'MORE', 17),
  item('student_feedback', 'Student Feedback', 'MORE', 18),
  item('gate_pass', 'Gate Pass', 'MORE', 19),
  item('timetable', 'Time Table', 'MORE', 20),
  item('app_installs', 'App Installs Monitor', 'MORE', 21),
  item('school_events', 'School Events', 'MORE', 22),
  item('transport', 'Transport', 'MORE', 23),
  item('salary', 'Salary & Payroll', 'MORE', 24),
];

export const ACCOUNTANT_FEATURES: FeatureCatalogItem[] = [
  item('fees_collect', 'Collect Payment', 'DASHBOARD', 1),
  item('student_fees', 'Student Fee Search', 'DASHBOARD', 2),
  item('fee_installments', 'Installments Report', 'DASHBOARD', 3),
  item('transactions', 'Transactions Ledger', 'DASHBOARD', 4),
  item('fee_reminder', 'Fee Reminders', 'DASHBOARD', 5),
  item('salary', 'Staff Salary', 'MORE', 1),
  item('tab_home', 'Home Tab', 'BOTTOM_NAV', 1),
  item('tab_finance', 'Finance Tab', 'BOTTOM_NAV', 2),
  item('tab_more', 'More Tab', 'BOTTOM_NAV', 3),
];

export const TRANSPORT_MANAGER_FEATURES: FeatureCatalogItem[] = [
  item('transport', 'Bus Routes & Stops', 'DASHBOARD', 1),
  item('fee_reminder', 'Transport Fee Dues', 'DASHBOARD', 2),
  item('leave_approvals', 'Leave Approvals', 'DASHBOARD', 3),
  item('announcements', 'Announcements', 'MORE', 1),
  item('messages', 'Messages', 'MORE', 2),
  item('leave_apply', 'Leave Apply', 'MORE', 3),
  item('tab_home', 'Home Tab', 'BOTTOM_NAV', 1),
  item('tab_transport', 'Transport Tab', 'BOTTOM_NAV', 2),
  item('tab_more', 'More Tab', 'BOTTOM_NAV', 3),
];

export const SECURITY_FEATURES: FeatureCatalogItem[] = [
  item('gate_pass', 'Gate Pass Scanner & Approvals', 'DASHBOARD', 1),
  item('students', 'Students Lookup', 'DASHBOARD', 2),
  item('announcements', 'Announcements', 'MORE', 1),
  item('leave_apply', 'Leave Apply', 'MORE', 2),
  item('tab_home', 'Home Tab', 'BOTTOM_NAV', 1),
  item('tab_more', 'More Tab', 'BOTTOM_NAV', 2),
];

export const FRONT_OFFICE_FEATURES: FeatureCatalogItem[] = [
  // Bottom Navigation
  item('tab_home', 'Home Tab', 'BOTTOM_NAV', 1),
  item('tab_more', 'More Tab', 'BOTTOM_NAV', 2),
  // More & Modules
  item('front_office_dashboard', 'Front Office Dashboard', 'MORE', 1),
  item('admission_enquiry', 'Admission Enquiry', 'MORE', 2),
  item('visitor_book', 'Visitor Book', 'MORE', 3),
  item('phone_call_log', 'Phone Call Log', 'MORE', 4),
  item('postal_receive', 'Postal Receive', 'MORE', 5),
  item('postal_dispatch', 'Postal Dispatch', 'MORE', 6),
  item('complaint_register', 'Complaint Register', 'MORE', 7),
  item('front_office_setup', 'Front Office Setup', 'MORE', 8),
];

const ROLE_CATALOG_MAP: Record<AppPermissionRole, FeatureCatalogItem[]> = {
  TEACHER: TEACHER_FEATURES,
  STUDENT: STUDENT_FEATURES,
  ADMIN: ADMIN_FEATURES,
  ACCOUNTANT: ACCOUNTANT_FEATURES,
  TRANSPORT_MANAGER: TRANSPORT_MANAGER_FEATURES,
  SECURITY: SECURITY_FEATURES,
  FRONT_OFFICE: FRONT_OFFICE_FEATURES,
};

interface AppPermissionsStore {
  defaults: Record<AppPermissionRole, Record<string, boolean>>;
  overrides: Record<string, Record<string, boolean>>;
  layoutDefaults: Record<AppPermissionRole, Record<string, FeaturePlacement>>;
  layoutOverrides: Record<string, Record<string, FeaturePlacement>>;
}

const DATA_DIR = path.join(__dirname, '../../data');
const getStorePath = (): string => {
  const dbKey = getCurrentDbKey();
  if (dbKey === 'MASTER') return path.join(DATA_DIR, 'app-permissions.json');
  const safeKey = dbKey.replace(/[^a-zA-Z0-9_-]/g, '_');
  return path.join(DATA_DIR, `app-permissions-${safeKey}.json`);
};

function buildInitialDefaults(items: FeatureCatalogItem[]): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const it of items) {
    map[it.key] = it.defaultEnabled;
  }
  return map;
}

function buildInitialLayoutDefaults(items: FeatureCatalogItem[]): Record<string, FeaturePlacement> {
  const map: Record<string, FeaturePlacement> = {};
  for (const it of items) {
    map[it.key] = { placement: it.defaultPlacement, order: it.defaultOrder };
  }
  return map;
}

function sanitizeLayoutMap(raw: any): Record<string, FeaturePlacement> {
  if (!raw || typeof raw !== 'object') return {};
  const clean: Record<string, FeaturePlacement> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!v || typeof v !== 'object') continue;
    const p = String((v as any).placement || '').toUpperCase() as PlacementZone;
    const o = Number((v as any).order ?? 999);
    if (VALID_PLACEMENTS.includes(p)) {
      clean[k] = { placement: p, order: Number.isFinite(o) ? o : 999 };
    }
  }
  return clean;
}

function readStore(): AppPermissionsStore {
  const defaultStore: AppPermissionsStore = {
    defaults: {
      TEACHER: buildInitialDefaults(TEACHER_FEATURES),
      STUDENT: buildInitialDefaults(STUDENT_FEATURES),
      ADMIN: buildInitialDefaults(ADMIN_FEATURES),
      ACCOUNTANT: buildInitialDefaults(ACCOUNTANT_FEATURES),
      TRANSPORT_MANAGER: buildInitialDefaults(TRANSPORT_MANAGER_FEATURES),
      SECURITY: buildInitialDefaults(SECURITY_FEATURES),
      FRONT_OFFICE: buildInitialDefaults(FRONT_OFFICE_FEATURES),
    },
    overrides: {},
    layoutDefaults: {
      TEACHER: buildInitialLayoutDefaults(TEACHER_FEATURES),
      STUDENT: buildInitialLayoutDefaults(STUDENT_FEATURES),
      ADMIN: buildInitialLayoutDefaults(ADMIN_FEATURES),
      ACCOUNTANT: buildInitialLayoutDefaults(ACCOUNTANT_FEATURES),
      TRANSPORT_MANAGER: buildInitialLayoutDefaults(TRANSPORT_MANAGER_FEATURES),
      SECURITY: buildInitialLayoutDefaults(SECURITY_FEATURES),
      FRONT_OFFICE: buildInitialLayoutDefaults(FRONT_OFFICE_FEATURES),
    },
    layoutOverrides: {},
  };

  try {
    const storePath = getStorePath();
    if (!fs.existsSync(storePath)) {
      return defaultStore;
    }
    const raw = fs.readFileSync(storePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AppPermissionsStore>;
    const mergedDefaults = { ...defaultStore.defaults };
    const mergedLayoutDefaults = { ...defaultStore.layoutDefaults };
    for (const r of SUPPORTED_ROLES) {
      mergedDefaults[r] = {
        ...defaultStore.defaults[r],
        ...(parsed.defaults?.[r] || {}),
      };
      mergedLayoutDefaults[r] = {
        ...defaultStore.layoutDefaults[r],
        ...sanitizeLayoutMap(parsed.layoutDefaults?.[r]),
      };
    }
    return {
      defaults: mergedDefaults,
      overrides: parsed.overrides || {},
      layoutDefaults: mergedLayoutDefaults,
      layoutOverrides: parsed.layoutOverrides || {},
    };
  } catch {
    return defaultStore;
  }
}

function writeStore(store: AppPermissionsStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(getStorePath(), JSON.stringify(store, null, 2), 'utf8');
}

/**
 * Role → feature catalog. Used by the SaaS control-plane to render the per-tenant
 * "Mobile App Layout" editor so the platform owner can decide what appears where.
 */
export function getAppFeatureCatalog(): Record<AppPermissionRole, FeatureCatalogItem[]> {
  return ROLE_CATALOG_MAP;
}

/**
 * Merges SaaS-controlled per-role placement/order into the CURRENT tenant's app-permissions
 * store. Must be invoked inside runWithTenantDb(tenantDb) so getStorePath() resolves to that
 * school's file. The Flutter app reads the result via GET /api/app-permissions/my.
 */
export function applyTenantAppLayout(perRole: Record<string, Record<string, any>>): void {
  if (!perRole || typeof perRole !== 'object') return;
  const store = readStore();
  for (const role of SUPPORTED_ROLES) {
    const roleLayout = perRole[role];
    if (roleLayout && typeof roleLayout === 'object') {
      store.layoutDefaults[role] = {
        ...store.layoutDefaults[role],
        ...sanitizeLayoutMap(roleLayout),
      };
    }
  }
  writeStore(store);
}

router.use(authenticate);

// Current logged-in user's effective app permissions + layout placement/order
router.get('/my', (req: Request, res: Response) => {
  const user = (req as any).user;
  const role = String(user?.role || 'STUDENT').toUpperCase();
  const userId = String(user?.id || '');
  const store = readStore();

  const isSupported = SUPPORTED_ROLES.includes(role as AppPermissionRole);
  const base = isSupported ? store.defaults[role as AppPermissionRole] : {};
  const baseLayout = isSupported ? store.layoutDefaults[role as AppPermissionRole] : {};

  const userOverride = userId && store.overrides[userId] ? store.overrides[userId] : {};
  const userLayoutOverride = userId && store.layoutOverrides[userId] ? store.layoutOverrides[userId] : {};

  const features = { ...base, ...userOverride };
  const layout = { ...baseLayout, ...userLayoutOverride };

  res.json({
    role,
    userId,
    features,
    layout,
  });
});

// Super Admin / Admin: get full catalog, defaults, overrides, and layouts
router.get('/config', authorize(Role.SUPER_ADMIN, Role.ADMIN), (_req: Request, res: Response) => {
  const store = readStore();
  res.json({
    catalog: ROLE_CATALOG_MAP,
    defaults: store.defaults,
    overrides: store.overrides,
    layoutDefaults: store.layoutDefaults,
    layoutOverrides: store.layoutOverrides,
  });
});

// Super Admin / Admin: update role-level defaults + layout
router.put('/defaults/:role', authorize(Role.SUPER_ADMIN, Role.ADMIN), (req: Request, res: Response) => {
  const role = String(req.params.role || '').toUpperCase() as AppPermissionRole;
  if (!SUPPORTED_ROLES.includes(role)) {
    res.status(400).json({ error: `Role must be one of: ${SUPPORTED_ROLES.join(', ')}` });
    return;
  }
  const features = req.body?.features;
  const layout = req.body?.layout;
  if (!features && !layout) {
    res.status(400).json({ error: 'features or layout object is required' });
    return;
  }

  const store = readStore();
  if (features && typeof features === 'object') {
    store.defaults[role] = {
      ...store.defaults[role],
      ...features,
    };
  }
  if (layout && typeof layout === 'object') {
    store.layoutDefaults[role] = {
      ...store.layoutDefaults[role],
      ...sanitizeLayoutMap(layout),
    };
  }
  writeStore(store);
  res.json({
    success: true,
    role,
    defaults: store.defaults[role],
    layoutDefaults: store.layoutDefaults[role],
  });
});

// Super Admin / Admin: update per-user overrides + layout
router.put('/user/:userId', authorize(Role.SUPER_ADMIN, Role.ADMIN), (req: Request, res: Response) => {
  const userId = String(req.params.userId || '').trim();
  if (!userId) {
    res.status(400).json({ error: 'userId is required' });
    return;
  }
  const features = req.body?.features;
  const layout = req.body?.layout;
  if (!features && !layout) {
    res.status(400).json({ error: 'features or layout object is required' });
    return;
  }

  const store = readStore();
  if (features && typeof features === 'object') {
    store.overrides[userId] = {
      ...(store.overrides[userId] || {}),
      ...features,
    };
  }
  if (layout && typeof layout === 'object') {
    store.layoutOverrides[userId] = {
      ...(store.layoutOverrides[userId] || {}),
      ...sanitizeLayoutMap(layout),
    };
  }
  writeStore(store);
  res.json({
    success: true,
    userId,
    overrides: store.overrides[userId] || {},
    layoutOverrides: store.layoutOverrides[userId] || {},
  });
});

// Super Admin / Admin: reset per-user overrides + layout back to role defaults
router.delete('/user/:userId', authorize(Role.SUPER_ADMIN, Role.ADMIN), (req: Request, res: Response) => {
  const userId = String(req.params.userId || '').trim();
  const store = readStore();
  let changed = false;
  if (store.overrides[userId]) {
    delete store.overrides[userId];
    changed = true;
  }
  if (store.layoutOverrides[userId]) {
    delete store.layoutOverrides[userId];
    changed = true;
  }
  if (changed) writeStore(store);
  res.json({ success: true, userId });
});

export default router;
