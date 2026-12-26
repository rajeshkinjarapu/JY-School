import React, { useState, useEffect, useRef, memo } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import api from '../../api/axios';
import {
  LayoutDashboard, Users, GraduationCap, School, BookOpen,
  CalendarCheck, AlertCircle, ClipboardList, PenTool, Calendar, CreditCard,
  Megaphone, MessageSquare, BarChart3, Settings, LogOut,
  Shield, FileText, UserCheck, X, ChevronDown, Smartphone, MapPin, Target, Briefcase, Bus, Database, IdCard, UserPlus, Cake, Crown, Wallet, Receipt, Search, BedDouble, Sliders, Grid3x3, Building2, Package, ScanLine
} from 'lucide-react';
import { getPhotoUrl } from '../../utils/photo';
import {
  getCachedRbacMatrix,
  syncRbacMatrixFromServer,
  isModuleEntitled,
  isSidebarOptionHidden,
  resolveModuleFromRoutePath,
  resolveTenantEnabledModules,
  resolveTenantHiddenSidebarItems,
  type RbacMatrixMap,
  type RbacRole,
  type RbacModuleKey,
} from '../../utils/rbac';
import { SCHOOL_SHORT_NAME, getEffectiveSchoolShortName } from '../../config/branding';
import { useGlobalVisuals } from '../../contexts/GlobalVisualsContext';
import { resolveSidebarVisualKey } from '../../config/globalVisualsCatalog';

interface SidebarProps { isOpen: boolean; setIsOpen: (v: boolean) => void; }

const roleLabels: Record<string, string> = {
  GROUP_CHAIRMAN: 'Group Chairman',
  SUPER_ADMIN: 'Super Admin', ADMIN: 'Admin', TEACHER: 'Teacher',
  STUDENT: 'Student', ACCOUNTANT: 'Accountant',
  TRANSPORT_MANAGER: 'Transport Mgr', SECURITY: 'Security', FRONT_OFFICE: 'Front Office',
};

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen }) => {
  const { user, logout } = useAuth();
  const { getItemVisualUrl } = useGlobalVisuals();
  const location = useLocation();
  const navigate = useNavigate();
  const [schoolName, setSchoolName] = useState(() => getEffectiveSchoolShortName());

  const [forceDesktopCollapse, setForceDesktopCollapse] = useState(false);
  const [rbacMatrix, setRbacMatrix] = useState<RbacMatrixMap>(getCachedRbacMatrix);
  const [menuSearch, setMenuSearch] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    setForceDesktopCollapse(
      location.pathname.includes('/question-bank/mcq-generator') ||
      location.pathname.includes('/question-bank/question-paper-generator') ||
      location.pathname.includes('/question-bank/navodaya-generator') ||
      location.pathname.includes('/question-bank/exam-generator') ||
      location.pathname.includes('/competitive-exams/question-bank') ||
      location.pathname.includes('/students/custom-report') ||
      location.pathname.includes('/students/report')
    );
  }, [location.pathname]);

  useEffect(() => {
    const handleToggle = () => setForceDesktopCollapse(v => !v);
    window.addEventListener('toggleDesktopSidebar', handleToggle);
    return () => window.removeEventListener('toggleDesktopSidebar', handleToggle);
  }, []);

  useEffect(() => {
    if (user?.tenant && !user.tenant.isPrimary && user.tenant.schoolName) {
      setSchoolName(user.tenant.schoolName);
    } else {
      api.get('/api/settings').then((r: any) => {
        if (r.data?.schoolName) setSchoolName(r.data.schoolName);
      }).catch(() => {});
    }
    syncRbacMatrixFromServer().then(setRbacMatrix).catch(() => {});
    const onMatrixChange = () => setRbacMatrix(getCachedRbacMatrix());
    window.addEventListener('rbacMatrixUpdated', onMatrixChange);
    return () => window.removeEventListener('rbacMatrixUpdated', onMatrixChange);
  }, []);

  if (!user) return null;

  const role = (user.role || '').toUpperCase();
  const enabledModules = resolveTenantEnabledModules(user?.tenant);
  const hiddenSidebarItems = resolveTenantHiddenSidebarItems(user?.tenant);
  const canAccessModule = (modKey: RbacModuleKey) => {
    if (!isModuleEntitled(enabledModules, modKey)) return false;
    if (role === 'SUPER_ADMIN') return true;
    const lvl = rbacMatrix[modKey]?.[role as RbacRole];
    return lvl !== undefined && lvl !== 'None';
  };
  // Drops any link whose owning module was not purchased during SaaS onboarding,
  // or that the SaaS owner explicitly hid for this tenant.
  const filterEntitled = (list: { to: string }[]) =>
    list.filter((item) => {
      if (isSidebarOptionHidden(hiddenSidebarItems, item.to)) return false;
      const modKey = resolveModuleFromRoutePath(item.to);
      return !modKey || isModuleEntitled(enabledModules, modKey);
    });

  const getLinks = () => {
    const base = [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ];
    if (role === 'GROUP_CHAIRMAN') return filterEntitled([
      { to: '/chairman', label: 'Executive Dashboard', icon: Crown },
      { to: '/finance', label: 'Consolidated Finance', icon: CreditCard },
      { to: '/reports', label: 'Group Analytics', icon: BarChart3 },
      { to: '/teachers', label: 'Faculty Directory', icon: GraduationCap },
      { to: '/students', label: 'Student Directory', icon: Users },
      { to: '/announcements', label: 'Group Broadcasts', icon: Megaphone },
      { to: '/university-demo', label: 'University View', icon: School },
    ]);
    if (role === 'STUDENT') return filterEntitled([...base,
      { to: '/attendance',        label: 'Student Attendance', icon: CalendarCheck },
      { to: '/homework',          label: 'Homework',       icon: BookOpen },
      { to: '/timetable',         label: 'Timetable',      icon: Calendar },
      { to: '/competitive-exams', label: 'Class Tests',    icon: PenTool },
      { to: '/exams',             label: 'Results',        icon: ClipboardList },
      { to: '/announcements',     label: 'Circulars',      icon: Megaphone },
      { to: '/leave',             label: 'Leave Request',  icon: UserCheck },
      { to: '/leave/gate-pass',   label: 'Gatepass',       icon: MapPin },
      { to: '/messages',          label: 'Messages',       icon: MessageSquare },
    ]);
    if (role === 'ACCOUNTANT') return filterEntitled([...base,
      { to: '/collect-payment',           label: 'Collect Fees',   icon: Wallet },
      { to: '/fee-payment',               label: 'Fees Records',   icon: CreditCard },
      { to: '/fee-reminder',              label: 'Dues / Pending', icon: AlertCircle },
      { to: '/finance',                   label: 'Fee Master',     icon: School },
      { to: '/finance/pending-approvals', label: 'Receipts',       icon: Receipt },
      { to: '/reports',                   label: 'Reports',        icon: BarChart3 },
      { to: '/profile',                   label: 'Settings',       icon: Settings },
    ]);
    if (role === 'SECURITY') return filterEntitled([
      { to: '/gate-pass',        label: 'Gate Pass & Visitors', icon: MapPin },
      { to: '/hostel/gate-pass', label: 'Hostel Gate Pass',     icon: BedDouble },
      { to: '/announcements',    label: 'Announcements',        icon: Megaphone },
      { to: '/messages',         label: 'Messages',             icon: MessageSquare },
      { to: '/profile',          label: 'My Profile',           icon: UserCheck },
    ]);

    const items: any[] = [...base];

    if (canAccessModule('students')) {
      if (role === 'TEACHER') {
        items.push(
          { to: '/teachers/classes', label: 'My Classes', icon: School },
          { to: '/teachers/students', label: 'Students', icon: Users },
          { to: '/admissions/register', label: 'Admissions', icon: UserPlus },
          { to: '/students/birthdays', label: 'Birthdays', icon: Cake },
          { to: '/address-collection/teacher', label: 'Address Data', icon: Users },
          { to: '/student-feedback/teacher', label: 'Student Feedback', icon: MessageSquare },
        );
      } else {
        items.push(
          { to: '/students', label: 'Students', icon: Users },
          { to: '/students/birthdays', label: 'Birthdays', icon: Cake },
          { to: '/students/promotion', label: 'Promotion', icon: GraduationCap },
          { to: '/admissions', label: 'Admissions', icon: UserPlus },
          ...(role === 'SUPER_ADMIN' || role === 'ADMIN' ? [{ to: '/teachers', label: 'Teachers', icon: GraduationCap }] : []),
          { to: '/classes', label: 'Classes', icon: School },
          { to: '/address-collection/admin', label: 'Address Data', icon: Users },
          { to: '/student-feedback/admin', label: 'Student Feedback', icon: MessageSquare },
          { to: '/subjects', label: 'Subjects', icon: BookOpen },
        );
      }
    }

    if (canAccessModule('attendance')) {
      items.push(
        { to: '/attendance', label: 'Student Attendance', icon: CalendarCheck },
        ...(role === 'SUPER_ADMIN' || role === 'ADMIN'
          ? [
              { to: '/attendance/missing-dates', label: 'Attendance Audit', icon: AlertCircle },
            ]
          : []),
        { to: '/homework', label: 'Homework', icon: BookOpen },
      );
    }

    if (canAccessModule('exams')) {
      items.push(
        { to: '/exams', label: 'Examination', icon: ClipboardList },
        { to: '/competitive-exams', label: 'Online Exam Module', icon: PenTool },
        { to: '/exams/omr-scanner', label: 'OMR Scanner', icon: ScanLine },
        { to: '/timetable', label: 'Timetable', icon: Calendar },
        ...(role !== 'TEACHER' ? [{ to: '/reports', label: 'Reports', icon: BarChart3 }] : []),
      );
    }

    if (canAccessModule('gatePass')) {
      items.push({ to: '/leave/gate-pass', label: 'Gate Pass', icon: MapPin });
    }

    if (canAccessModule('frontOffice')) {
      items.push({ to: '/front-office', label: 'Front Office', icon: Building2 });
    }

    if (canAccessModule('hrSalary')) {
      items.push(
        ...(role === 'SUPER_ADMIN' || role === 'ADMIN'
          ? [{ to: '/hr', label: 'HR & Staff Hub', icon: Briefcase }]
          : [{ to: '/leave', label: 'Leave', icon: UserCheck }]),
        ...(role === 'TEACHER'
          ? [{ to: '/salary', label: 'My Salary', icon: CreditCard }]
          : role !== 'SUPER_ADMIN' && role !== 'ADMIN'
            ? [{ to: '/hr/salary', label: 'HR Salary', icon: Shield }]
            : []),
      );
    }

    if (canAccessModule('finance')) {
      items.push(
        { to: '/finance', label: 'Finance', icon: CreditCard },
      );
    }

    items.push(
      { to: '/announcements', label: 'Announcements', icon: Megaphone },
      { to: '/messages', label: 'Messages', icon: MessageSquare },
    );

    if (canAccessModule('questionBank') && (role === 'SUPER_ADMIN' || rbacMatrix.questionBank?.[role as RbacRole] === 'Full')) {
      items.push({ to: '/question-bank', label: 'Question Bank', icon: Database });
    }

    if (canAccessModule('transport')) {
      items.push({ to: '/transport', label: 'Transport', icon: Bus });
    }

    if (canAccessModule('hostel')) {
      items.push({ to: '/hostel', label: 'Hostel & Mess', icon: BedDouble });
    }

    if (role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'FRONT_OFFICE' || role === 'ACCOUNTANT') {
      items.push({ to: '/inventory', label: 'Inventory', icon: Package });
    }

    if (canAccessModule('settings')) {
      items.push(
        ...(role === 'SUPER_ADMIN' ? [{ to: '/office-tools', label: 'Office Tools', icon: Briefcase }] : []),
        { to: '/id-cards', label: 'ID Cards', icon: IdCard },
        { to: '/staff-management', label: 'Staff Roles', icon: Shield },
        { to: '/settings/app-permissions', label: 'App Controls', icon: Shield },
        ...(role === 'SUPER_ADMIN' || role === 'ADMIN'
          ? [{ to: '/settings/ui-controls', label: 'Dashboard Controls', icon: Sliders }]
          : []),
        ...(role === 'SUPER_ADMIN' || role === 'ADMIN'
          ? [{ to: '/settings/app-module-icons', label: 'App Module Icons', icon: Grid3x3 }]
          : []),
        ...(role === 'SUPER_ADMIN' || role === 'ADMIN'
          ? [{ to: '/app-installs', label: 'Mobile App Monitoring', icon: Smartphone }]
          : []),
        { to: '/settings/website', label: 'Website Admin', icon: Target },
        { to: '/settings', label: 'Settings', icon: Settings },
      );
    }

    return filterEntitled(items);
  };

  const links = getLinks();
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const q = menuSearch.trim().toLowerCase();
  const filteredLinks = q
    ? links.filter((l) => l.label.toLowerCase().includes(q) || l.to.toLowerCase().includes(q))
    : links;

  const renderContent = () => (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#0E2666] via-[#0B1F54] to-[#081742] text-white">
      {/* Brand Header */}
      <div className="px-3.5 py-3 border-b border-white/12 bg-white/5 backdrop-blur-xs">
        <div className="flex items-center gap-2.5 pr-6 lg:pr-0">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-white overflow-hidden border-2 border-white/80 shadow-[0_6px_16px_rgba(4,12,40,0.4)]">
            {user?.tenant && !user.tenant.isPrimary ? (
              getPhotoUrl(user.tenant.logoUrl) ? (
                <img
                  src={getPhotoUrl(user.tenant.logoUrl)}
                  alt={user.tenant.schoolName}
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <span className="text-[#0E2666] font-black text-xs">
                  {(user.tenant.schoolCode || 'SC').slice(0, 4)}
                </span>
              )
            ) : (
              <img
                src={getPhotoUrl(user?.tenant?.logoUrl) || '/logo.png?v=1'}
                alt={user?.tenant?.schoolName || 'School Logo'}
                className="w-full h-full object-contain p-1"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fallbackCode = (user?.tenant?.schoolCode || schoolName || 'SC').slice(0, 2).toUpperCase();
                  e.currentTarget.parentElement!.innerHTML = `<span class="text-[#0E2666] font-black text-sm">${fallbackCode}</span>`;
                }}
              />
            )}
          </div>
          <div className="min-w-0 flex-1 flex flex-col justify-center">
            <h1 className="text-[14.5px] font-black text-white leading-tight truncate tracking-tight drop-shadow-2xs">
              {user?.tenant && !user.tenant.isPrimary ? user.tenant.schoolName : getEffectiveSchoolShortName(schoolName)}
            </h1>
            {user?.tenant && !user.tenant.isPrimary && (
              <span className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] font-bold tracking-wide text-amber-300 truncate">
                CODE: {user.tenant.schoolCode} • {user.tenant.planCode || 'PRO'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar Quick Search */}
      <div className="px-2.5 pt-2.5 pb-1">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-white/60 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={menuSearch}
            onChange={(e) => setMenuSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && filteredLinks.length > 0) {
                navigate(filteredLinks[0].to);
                setIsOpen(false);
              } else if (e.key === 'Escape') {
                setMenuSearch('');
              }
            }}
            placeholder="Search menu... (Ctrl+K)"
            className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-white/10 border border-white/15 text-[12.5px] text-white placeholder:text-white/55 focus:outline-none focus:bg-white/15 focus:border-white/35 transition"
          />
          {menuSearch && (
            <button
              type="button"
              onClick={() => setMenuSearch('')}
              aria-label="Clear menu search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/65 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Navigation Links (Tailored width, balanced typography & smooth thin scroll) */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-1 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/20 hover:[&::-webkit-scrollbar-thumb]:bg-white/35">
        {filteredLinks.length === 0 ? (
          <div className="px-3 py-6 text-center text-[13px] text-white/55 font-medium">
            No matching menu found
          </div>
        ) : (
          filteredLinks.map(l => {
          const { to, label, icon: Icon } = l;
          const sidebarVisualKey = resolveSidebarVisualKey(to);
          const customSidebarIconUrl = getItemVisualUrl('sidebar', sidebarVisualKey);
          const hasMoreSpecificMatch = links.some(
            other => other.to !== to && other.to.startsWith(to + '/') && (location.pathname === other.to || location.pathname.startsWith(other.to + '/'))
          );
          const isActive = !hasMoreSpecificMatch && (
            to === '/dashboard'
              ? location.pathname === '/dashboard' || location.pathname.startsWith('/dashboard/')
              : location.pathname === to || location.pathname.startsWith(to + '/')
          );

          return (
            <NavLink
              key={to}
              to={to}
              onClick={() => setIsOpen(false)}
              onMouseEnter={() => {
                if (window.innerWidth > 1024 || user?.role === 'SUPER_ADMIN') {
                  hoverTimeoutRef.current = setTimeout(() => {
                    import('../../router/routeImports').then(module => {
                      const loader = module.routeImports[to];
                      if (loader) loader();
                    }).catch(() => {});
                  }, 150);
                }
              }}
              onMouseLeave={() => {
                if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
              }}
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-semibold transition-all duration-200 cursor-pointer select-none group border ${
                isActive
                  ? (role === 'STUDENT' || role === 'TEACHER' || role === 'ACCOUNTANT'
                      ? 'bg-[#0EA5E9] text-white border-[#38BDF8]/60 shadow-[0_6px_16px_rgba(14,165,233,0.4)] font-bold'
                      : 'bg-white text-[#0B1F54] border-white shadow-[0_6px_16px_-4px_rgba(4,12,40,0.45)] font-bold')
                  : 'bg-transparent border-transparent text-blue-100/90 hover:text-white hover:bg-white/10 hover:border-white/15'
              }`}
            >
              <span
                className={`flex items-center justify-center w-7 h-7 rounded-lg shrink-0 overflow-hidden transition-transform duration-200 group-hover:scale-105 ${
                  customSidebarIconUrl
                    ? 'bg-transparent'
                    : isActive
                      ? (role === 'STUDENT' || role === 'TEACHER' || role === 'ACCOUNTANT'
                          ? 'bg-white/20 text-white'
                          : 'bg-[#E8F0FF] text-[#143D99]')
                      : 'bg-white/12 text-blue-100 group-hover:bg-white/20 group-hover:text-white'
                }`}
              >
                {customSidebarIconUrl ? (
                  <img
                    src={customSidebarIconUrl}
                    alt={label}
                    decoding="async"
                    className="w-full h-full object-cover rounded-lg"
                  />
                ) : (
                  <Icon className="w-4 h-4" strokeWidth={isActive ? 2.3 : 1.9} />
                )}
              </span>
              <span className="flex-1 leading-tight whitespace-nowrap truncate tracking-[-0.01em]">
                {label}
              </span>
              {isActive && (
                <span className={`w-1.5 h-3.5 rounded-full shrink-0 ${role === 'STUDENT' || role === 'TEACHER' || role === 'ACCOUNTANT' ? 'bg-white' : 'bg-[#143D99]'}`} />
              )}
            </NavLink>
          );
        }))}
      </nav>

      {/* Bottom Footer: Profile */}
      <div className="px-2.5 pb-3 pt-2 border-t border-white/12 bg-[#07143A]/45 backdrop-blur-xs">
        <div className="flex items-center gap-2 p-2 rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm shadow-sm">
          <NavLink
            to="/profile"
            onClick={() => setIsOpen(false)}
            className="flex flex-1 items-center gap-2.5 min-w-0 group cursor-pointer"
            title="Update Profile"
          >
            {user.photoUrl ? (
              <div className="w-9 h-9 rounded-lg shrink-0 overflow-hidden border border-white/70 group-hover:border-white transition-colors">
                <img src={getPhotoUrl(user.photoUrl)} alt={user.name} className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-lg shrink-0 bg-white text-[#0E2666] font-black text-sm flex items-center justify-center border border-white/80">
                {(user.name || 'U').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-extrabold text-white truncate leading-snug group-hover:text-sky-200 transition-colors">
                {user.name}
              </p>
              <span className="inline-block mt-0.5 text-[10.5px] font-bold text-blue-100 bg-white/15 border border-white/20 px-2 py-0.5 rounded-full">
                {roleLabels[user.role] || user.role}
              </span>
            </div>
          </NavLink>
          <button
            onClick={logout}
            title="Logout"
            className="p-2 rounded-lg text-blue-100 hover:text-white hover:bg-rose-500/80 transition-all cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-blue-950/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
      <aside
        className={`print:hidden fixed inset-y-0 left-0 z-50 w-[238px] shrink-0 bg-[#0B1F54] border-r border-blue-900/50 shadow-[4px_0_24px_rgba(8,23,66,0.22)] transform transition-transform duration-300 ease-out ${forceDesktopCollapse ? 'lg:hidden lg:absolute' : 'lg:relative lg:translate-x-0'} ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <button
          onClick={() => setIsOpen(false)}
          className="lg:hidden absolute top-4 right-3 z-10 p-1.5 rounded-xl bg-white/15 text-white hover:bg-white/25 transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
        {renderContent()}
      </aside>
    </>
  );
};
export default Sidebar;



