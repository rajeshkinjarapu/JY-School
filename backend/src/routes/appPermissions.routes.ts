import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { authenticate, authorize } from '../middlewares/auth';
import { Role } from '../types/enums';

const router = Router();

export interface FeatureCatalogItem {
  key: string;
  label: string;
  category: string;
  defaultEnabled: boolean;
}

export const TEACHER_FEATURES: FeatureCatalogItem[] = [
  // Dashboard Grid
  { key: 'mark_attendance', label: 'Mark Attendance', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'my_students', label: 'My Students', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'timetable', label: 'Time Table', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'marks_entry', label: 'Marks Entry', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'results', label: 'Results', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'progress_cards', label: 'Progress Cards', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'fee_reminder', label: 'Fee Reminder', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'homework', label: 'Home Work', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'leave_apply', label: 'Leave Apply', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'talent_test', label: 'Ramanujan Talent Test', category: 'Dashboard Grid', defaultEnabled: true },
  // Bottom Navigation
  { key: 'tab_home', label: 'Home Tab', category: 'Bottom Navigation', defaultEnabled: true },
  { key: 'tab_finance', label: 'Finance Tab', category: 'Bottom Navigation', defaultEnabled: true },
  { key: 'tab_exam', label: 'Exam Tab', category: 'Bottom Navigation', defaultEnabled: true },
  { key: 'tab_quiz', label: 'Quiz Tab', category: 'Bottom Navigation', defaultEnabled: true },
  { key: 'tab_more', label: 'More Tab', category: 'Bottom Navigation', defaultEnabled: true },
  // More & Hubs
  { key: 'teacher_attendance', label: 'My Attendance', category: 'More & Hubs', defaultEnabled: true },
  { key: 'teacher_salary', label: 'My Salary & Payslips', category: 'More & Hubs', defaultEnabled: true },
  { key: 'online_exam', label: 'Online Exam', category: 'More & Hubs', defaultEnabled: true },
  { key: 'competitive_quiz', label: 'Competitive Quiz', category: 'More & Hubs', defaultEnabled: true },
  { key: 'announcements', label: 'Announcements', category: 'More & Hubs', defaultEnabled: true },
  { key: 'messages', label: 'Messages', category: 'More & Hubs', defaultEnabled: true },
  { key: 'student_feedback', label: 'Student Feedback', category: 'More & Hubs', defaultEnabled: true },
  { key: 'gate_pass', label: 'Gate Pass', category: 'More & Hubs', defaultEnabled: true },
];

export const STUDENT_FEATURES: FeatureCatalogItem[] = [
  // Dashboard Grid
  { key: 'my_attendance', label: 'My Attendance', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'timetable', label: 'Time Table', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'homework', label: 'Home Work', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'exam_results', label: 'Exam Results', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'progress_cards', label: 'Progress Cards', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'fee_status', label: 'Fee Status', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'online_exam', label: 'Online Exam', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'competitive_quiz', label: 'Competitive Quiz', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'announcements', label: 'Announcements', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'messages', label: 'Messages', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'leave_apply', label: 'Leave Apply', category: 'Dashboard Grid', defaultEnabled: true },
  { key: 'gate_pass', label: 'Gate Pass', category: 'Dashboard Grid', defaultEnabled: true },
  // Bottom Navigation
  { key: 'tab_home', label: 'Home Tab', category: 'Bottom Navigation', defaultEnabled: true },
  { key: 'tab_exam', label: 'Exam Tab', category: 'Bottom Navigation', defaultEnabled: true },
  { key: 'tab_quiz', label: 'Quiz Tab', category: 'Bottom Navigation', defaultEnabled: true },
  { key: 'tab_more', label: 'More Tab', category: 'Bottom Navigation', defaultEnabled: true },
];

interface AppPermissionsStore {
  defaults: {
    TEACHER: Record<string, boolean>;
    STUDENT: Record<string, boolean>;
  };
  overrides: Record<string, Record<string, boolean>>;
}

const DATA_DIR = path.join(__dirname, '../../data');
const STORE_PATH = path.join(DATA_DIR, 'app-permissions.json');

function buildInitialDefaults(items: FeatureCatalogItem[]): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const item of items) {
    map[item.key] = item.defaultEnabled;
  }
  return map;
}

function readStore(): AppPermissionsStore {
  const defaultStore: AppPermissionsStore = {
    defaults: {
      TEACHER: buildInitialDefaults(TEACHER_FEATURES),
      STUDENT: buildInitialDefaults(STUDENT_FEATURES),
    },
    overrides: {},
  };

  try {
    if (!fs.existsSync(STORE_PATH)) {
      return defaultStore;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AppPermissionsStore>;
    return {
      defaults: {
        TEACHER: { ...defaultStore.defaults.TEACHER, ...(parsed.defaults?.TEACHER || {}) },
        STUDENT: { ...defaultStore.defaults.STUDENT, ...(parsed.defaults?.STUDENT || {}) },
      },
      overrides: parsed.overrides || {},
    };
  } catch {
    return defaultStore;
  }
}

function writeStore(store: AppPermissionsStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

router.use(authenticate);

// Current logged-in user's effective app permissions
router.get('/my', (req: Request, res: Response) => {
  const user = (req as any).user;
  const role = String(user?.role || 'STUDENT').toUpperCase();
  const userId = String(user?.id || '');
  const store = readStore();

  const base = role === 'TEACHER'
    ? store.defaults.TEACHER
    : role === 'STUDENT'
      ? store.defaults.STUDENT
      : {};

  const userOverride = userId && store.overrides[userId] ? store.overrides[userId] : {};
  const features = { ...base, ...userOverride };

  res.json({
    role,
    userId,
    features,
  });
});

// Super Admin / Admin: get full catalog, defaults, and user overrides
router.get('/config', authorize(Role.SUPER_ADMIN, Role.ADMIN), (_req: Request, res: Response) => {
  const store = readStore();
  res.json({
    catalog: {
      TEACHER: TEACHER_FEATURES,
      STUDENT: STUDENT_FEATURES,
    },
    defaults: store.defaults,
    overrides: store.overrides,
  });
});

// Super Admin / Admin: update role-level defaults
router.put('/defaults/:role', authorize(Role.SUPER_ADMIN, Role.ADMIN), (req: Request, res: Response) => {
  const role = String(req.params.role || '').toUpperCase();
  if (role !== 'TEACHER' && role !== 'STUDENT') {
    res.status(400).json({ error: 'Role must be TEACHER or STUDENT' });
    return;
  }
  const features = req.body?.features;
  if (!features || typeof features !== 'object') {
    res.status(400).json({ error: 'features object is required' });
    return;
  }

  const store = readStore();
  store.defaults[role] = {
    ...store.defaults[role],
    ...features,
  };
  writeStore(store);
  res.json({ success: true, role, defaults: store.defaults[role] });
});

// Super Admin / Admin: update per-user overrides
router.put('/user/:userId', authorize(Role.SUPER_ADMIN, Role.ADMIN), (req: Request, res: Response) => {
  const userId = String(req.params.userId || '').trim();
  if (!userId) {
    res.status(400).json({ error: 'userId is required' });
    return;
  }
  const features = req.body?.features;
  if (!features || typeof features !== 'object') {
    res.status(400).json({ error: 'features object is required' });
    return;
  }

  const store = readStore();
  store.overrides[userId] = {
    ...(store.overrides[userId] || {}),
    ...features,
  };
  writeStore(store);
  res.json({ success: true, userId, overrides: store.overrides[userId] });
});

// Super Admin / Admin: reset per-user overrides back to role defaults
router.delete('/user/:userId', authorize(Role.SUPER_ADMIN, Role.ADMIN), (req: Request, res: Response) => {
  const userId = String(req.params.userId || '').trim();
  const store = readStore();
  if (store.overrides[userId]) {
    delete store.overrides[userId];
    writeStore(store);
  }
  res.json({ success: true, userId });
});

export default router;
