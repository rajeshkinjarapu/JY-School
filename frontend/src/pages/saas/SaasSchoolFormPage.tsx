import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Crown,
  Eye,
  EyeOff,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Layers,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { getPhotoUrl } from '../../utils/photo';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import {
  RBAC_MODULES,
  SIDEBAR_OPTION_CATALOG,
  getSidebarOptionGroupLabel,
  type RbacModuleKey,
  type SidebarOptionDef,
  type SidebarOptionGroupKey,
} from '../../utils/rbac';
import type {
  AppFeatureCatalogItem,
  AppLayoutMap,
  AppLayoutRole,
  AppPlacement,
  AppPlacementZone,
  SaasOverviewResponse,
  SaasPlan,
  SaasSchool,
} from './saasTypes';
import {
  formatINR,
  getPlanBadge,
  getStatusPill,
} from './saasTypes';

const ALL_MODULE_KEYS: RbacModuleKey[] = RBAC_MODULES.map((m) => m.key);

/** Default ERP modules bundled with each subscription tier. */
const PLAN_MODULE_DEFAULTS: Record<string, RbacModuleKey[]> = {
  BASIC: ['students', 'attendance', 'finance', 'frontOffice', 'settings'],
  PRO: [
    'students',
    'attendance',
    'finance',
    'frontOffice',
    'settings',
    'exams',
    'hrSalary',
    'transport',
    'hostel',
    'gatePass',
  ],
  AI: ALL_MODULE_KEYS,
};

const getPlanModuleDefaults = (planCode?: string): RbacModuleKey[] =>
  PLAN_MODULE_DEFAULTS[String(planCode || '').toUpperCase()] || ALL_MODULE_KEYS;

/** Kept enabled on every tenant so a school can never lock itself out of its control panel. */
const ALWAYS_ON_MODULES: RbacModuleKey[] = ['settings'];

/** Display names for the roles whose Flutter app layout the SaaS owner can control. */
const APP_ROLE_LABELS: Record<string, string> = {
  TEACHER: 'Teacher',
  STUDENT: 'Student',
  ADMIN: 'Principal / Admin',
  ACCOUNTANT: 'Accountant',
  TRANSPORT_MANAGER: 'Transport',
  SECURITY: 'Security',
  FRONT_OFFICE: 'Front Office',
};

/** Where a mobile app feature can be placed. */
const APP_PLACEMENT_LABELS: Record<AppPlacementZone, string> = {
  DASHBOARD: 'Dashboard',
  BOTTOM_NAV: 'Bottom Nav',
  MORE: 'More Menu',
  HIDDEN: 'Hidden',
};

/** The order the layout categories are shown in. */
const APP_LAYOUT_CATEGORIES = ['Dashboard Grid', 'Bottom Navigation', 'More & Hubs'];

export const SaasSchoolFormPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [plans, setPlans] = useState<SaasPlan[]>([]);
  const [editingSchool, setEditingSchool] = useState<SaasSchool | null>(null);
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [enabledModules, setEnabledModules] = useState<RbacModuleKey[]>(() =>
    getPlanModuleDefaults('PRO')
  );
  const [entitlementsCustomized, setEntitlementsCustomized] = useState(false);

  const toggleModule = (key: RbacModuleKey) => {
    if (ALWAYS_ON_MODULES.includes(key)) return;
    setEntitlementsCustomized(true);
    setEnabledModules((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  // Sidebar route paths the SaaS owner chose to hide from this tenant's portal
  const [hiddenSidebarItems, setHiddenSidebarItems] = useState<string[]>([]);

  const toggleSidebarItem = (key: string) => {
    setHiddenSidebarItems((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const sidebarGroups = useMemo(() => {
    const groups: { group: SidebarOptionGroupKey; label: string; options: SidebarOptionDef[] }[] = [];
    for (const opt of SIDEBAR_OPTION_CATALOG) {
      let g = groups.find((x) => x.group === opt.group);
      if (!g) {
        g = { group: opt.group, label: getSidebarOptionGroupLabel(opt.group), options: [] };
        groups.push(g);
      }
      g.options.push(opt);
    }
    return groups;
  }, []);

  // ---- Mobile App Layout: per-role placement of each Flutter app feature ----
  const [appLayout, setAppLayout] = useState<AppLayoutMap>({});
  const [appCatalog, setAppCatalog] = useState<Record<string, AppFeatureCatalogItem[]>>({});
  const [appLayoutRoles, setAppLayoutRoles] = useState<AppLayoutRole[]>([]);
  const [activeAppRole, setActiveAppRole] = useState<AppLayoutRole>('TEACHER');

  const roleFeatures = useMemo(
    () => appCatalog[activeAppRole] || [],
    [appCatalog, activeAppRole]
  );

  /** Placement shown for a feature: the school's override, or the app default. */
  const effectivePlacement = (role: AppLayoutRole, feature: AppFeatureCatalogItem): AppPlacementZone =>
    appLayout[role]?.[feature.key]?.placement || feature.defaultPlacement;

  const setFeaturePlacement = (
    role: AppLayoutRole,
    feature: AppFeatureCatalogItem,
    placement: AppPlacementZone
  ) => {
    setAppLayout((prev) => ({
      ...prev,
      [role]: {
        ...(prev[role] || {}),
        [feature.key]: { placement, order: feature.defaultOrder } as AppPlacement,
      },
    }));
  };

  const resetRoleLayout = (role: AppLayoutRole) => {
    setAppLayout((prev) => {
      const next = { ...prev };
      delete next[role];
      return next;
    });
  };

  const [createdResult, setCreatedResult] = useState<{
    schoolId?: string;
    schoolName: string;
    schoolCode: string;
    email: string;
    password: string;
  } | null>(null);

  const [form, setForm] = useState({
    schoolCode: '',
    schoolName: '',
    tagline: '',
    boardType: 'CBSE / State',
    city: '',
    state: 'Andhra Pradesh',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
    customDomain: '',
    logoUrl: '',
    planCode: 'PRO',
    status: 'TRIAL' as 'ACTIVE' | 'TRIAL' | 'SUSPENDED',
    billingCycle: 'MONTHLY' as 'MONTHLY' | 'ANNUAL',
    trialDays: 14,
    maxStudents: 1500,
    monthlyFee: 3999,
    createAdminAccount: true,
    adminName: '',
    adminEmail: '',
    adminPassword: '',
  });

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await api.get<SaasOverviewResponse>('/api/saas/overview');
        const loadedPlans = res.data?.plans || [];
        const loadedSchools = res.data?.schools || [];
        setPlans(loadedPlans);

        if (id) {
          const found = loadedSchools.find((s) => s.id === id);
          if (!found) {
            toast.error('Client school not found');
            navigate('/saas-admin');
            return;
          }
          setEditingSchool(found);
          const storedModules = Array.isArray(found.enabledModules)
            ? (found.enabledModules.filter((k) => ALL_MODULE_KEYS.includes(k as RbacModuleKey)) as RbacModuleKey[])
            : null;
          if (storedModules) {
            setEnabledModules(storedModules);
            setEntitlementsCustomized(true);
          } else {
            setEnabledModules(ALL_MODULE_KEYS);
          }
          setHiddenSidebarItems(
            Array.isArray(found.hiddenSidebarItems)
              ? found.hiddenSidebarItems.filter((k) => typeof k === 'string')
              : []
          );
          setAppLayout(
            found.appLayout && typeof found.appLayout === 'object' ? found.appLayout : {}
          );
          setForm({
            schoolCode: found.schoolCode,
            schoolName: found.schoolName,
            tagline: found.tagline || '',
            boardType: found.boardType || 'CBSE / State',
            city: found.city || '',
            state: found.state || '',
            contactName: found.contactName || '',
            contactPhone: found.contactPhone || '',
            contactEmail: found.contactEmail || '',
            customDomain: found.customDomain || '',
            logoUrl: found.logoUrl || '',
            planCode: found.planCode || 'PRO',
            status: found.status,
            billingCycle: found.billingCycle || 'MONTHLY',
            trialDays: 14,
            maxStudents: found.maxStudents,
            monthlyFee: found.monthlyFee,
            createAdminAccount: false,
            adminName: '',
            adminEmail: found.adminEmail || '',
            adminPassword: '',
          });
        } else {
          const defaultPlan = loadedPlans.find((p) => p.code === 'PRO') || loadedPlans[0];
          if (defaultPlan) {
            setForm((prev) => ({
              ...prev,
              planCode: defaultPlan.code,
              maxStudents: defaultPlan.maxStudents,
              monthlyFee: defaultPlan.monthlyPrice,
            }));
            setEnabledModules(getPlanModuleDefaults(defaultPlan.code));
          }
        }
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Failed to load SaaS configuration');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, navigate]);

  // Load the role → feature catalog once so the Mobile App Layout section can render options.
  useEffect(() => {
    const loadAppLayoutCatalog = async () => {
      try {
        const res: any = await api.get('/api/saas/app-layout-catalog');
        const catalog = res?.data?.catalog || {};
        setAppCatalog(catalog);
        const roles: AppLayoutRole[] = Array.isArray(res?.data?.roles) ? res.data.roles : [];
        if (roles.length) {
          setAppLayoutRoles(roles);
          setActiveAppRole((prev) => (roles.includes(prev) ? prev : roles[0]));
        }
      } catch {
        // Catalog is optional; the layout section simply shows nothing when unavailable.
      }
    };
    loadAppLayoutCatalog();
  }, []);

  const selectedPlan = useMemo(
    () => plans.find((p) => p.code === form.planCode) || plans[0],
    [plans, form.planCode]
  );

  const previewInitials = useMemo(() => {
    const parts = (form.schoolName || form.schoolCode || 'SC')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2);
    return parts.map((w) => w[0]).join('').toUpperCase() || 'SC';
  }, [form.schoolName, form.schoolCode]);

  const brandedPortalUrl = `${window.location.origin}/s/${encodeURIComponent(
    form.schoolCode || 'CODE'
  )}`;
  const publicWebsiteUrl = `${window.location.origin}/site/${encodeURIComponent(
    form.schoolCode || 'CODE'
  )}`;

  const copyText = (text: string, label = 'Copied') => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid PNG, JPG, or WebP logo image');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo image must be under 5 MB');
      return;
    }
    try {
      setUploadingLogo(true);
      const fd = new FormData();
      fd.append('file', file);
      const res: any = await api.post('/api/uploads/share', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploadedUrl = res?.data?.url || res?.url || '';
      if (!uploadedUrl) {
        toast.error('Upload did not return a logo URL');
        return;
      }
      setForm((prev) => ({ ...prev, logoUrl: uploadedUrl }));
      toast.success('School logo uploaded');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to upload school logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.schoolName.trim()) {
      toast.error('Please enter school name');
      return;
    }
    if (!isEditing && form.schoolCode.trim().length < 2) {
      toast.error('Enter a short school code (e.g. VIKAS, SVPS)');
      return;
    }

    try {
      setSubmitting(true);
      if (isEditing && editingSchool) {
        const nextAdminEmail = form.adminEmail.trim().toLowerCase();
        const nextAdminPassword = form.adminPassword.trim();
        if (nextAdminPassword && nextAdminPassword.length < 6) {
          toast.error('New admin password must be at least 6 characters');
          setSubmitting(false);
          return;
        }

        await api.put(`/api/saas/schools/${editingSchool.id}`, {
          schoolName: form.schoolName,
          tagline: form.tagline,
          boardType: form.boardType,
          city: form.city,
          state: form.state,
          contactName: form.contactName,
          contactPhone: form.contactPhone,
          contactEmail: form.contactEmail,
          customDomain: form.customDomain,
          logoUrl: form.logoUrl,
          planCode: form.planCode,
          billingCycle: form.billingCycle,
          maxStudents: Number(form.maxStudents),
          monthlyFee: Number(form.monthlyFee),
          enabledModules,
          hiddenSidebarItems,
          appLayout,
        });

        const prevEmail = String(editingSchool.adminEmail || '').trim().toLowerCase();
        if ((nextAdminEmail && nextAdminEmail !== prevEmail) || nextAdminPassword) {
          await api.post(`/api/saas/schools/${editingSchool.id}/reset-password`, {
            ...(nextAdminEmail ? { email: nextAdminEmail } : {}),
            ...(form.adminName.trim() ? { name: form.adminName.trim() } : {}),
            ...(nextAdminPassword ? { password: nextAdminPassword } : {}),
          });
        }

        toast.success('School tenant & credentials updated successfully');
        window.dispatchEvent(new Event('saasOverviewUpdated'));
        navigate('/saas-admin');
      } else {
        const res = await api.post('/api/saas/schools', {
          ...form,
          enabledModules,
          hiddenSidebarItems,
          appLayout,
        });
        toast.success('New client school onboarded successfully');
        window.dispatchEvent(new Event('saasOverviewUpdated'));
        if (res.data?.adminCredentials) {
          setCreatedResult({
            schoolId: res.data?.school?.id,
            schoolName: form.schoolName,
            ...res.data.adminCredentials,
          });
        } else {
          navigate('/saas-admin');
        }
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save school');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-full flex-1 bg-[#F4F7FC] flex flex-col">
        <div className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0E2666] to-[#143A8C] text-[#F5C542] flex items-center justify-center shadow-sm">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-[#0B1F54]">
              {isEditing ? 'Edit Client School' : 'Onboard New Client School'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">Configure institution identity, plan limits &amp; admin portal</p>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  if (createdResult) {
    const portalLink = `${window.location.origin}/s/${encodeURIComponent(createdResult.schoolCode)}`;
    const websiteLink = `${window.location.origin}/site/${encodeURIComponent(createdResult.schoolCode)}`;
    const welcomeText = `Welcome to ${createdResult.schoolName} ERP!\nSchool Website: ${websiteLink}\nERP Login Link: ${portalLink}\nSchool Code: ${createdResult.schoolCode}\nAdmin Login: ${createdResult.email}\nPassword: ${createdResult.password}`;

    return (
      <div className="min-h-full flex-1 bg-[#F4F7FC] flex flex-col">
        <div className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0E2666] to-[#143A8C] text-[#F5C542] flex items-center justify-center shadow-sm">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-[#0B1F54]">Client School Ready</h1>
              <p className="text-xs text-slate-500 mt-0.5">Tenant provisioned &amp; credentials generated</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/saas-admin?section=schools')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#0B1F54] text-xs sm:text-sm font-bold border border-slate-200 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Schools</span>
          </button>
        </div>

        <div className="flex-1 w-full px-4 sm:px-8 py-8 flex items-center justify-center">
          <div className="w-full max-w-2xl bg-white rounded-3xl border border-emerald-200 shadow-lg overflow-hidden">
            <div className="px-6 py-6 bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 border-b border-emerald-100 flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white border border-emerald-200 shadow-sm flex items-center justify-center text-emerald-600 shrink-0">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                  TENANT PROVISIONED
                </span>
                <h2 className="text-xl font-black text-slate-900 mt-1">{createdResult.schoolName}</h2>
                <p className="text-xs text-slate-600">
                  Tenant workspace &amp; primary administrator credentials are live and ready to share.
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">School Code</div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="text-lg font-mono font-black text-slate-900">{createdResult.schoolCode}</span>
                    <button
                      type="button"
                      onClick={() => copyText(createdResult.schoolCode, 'School Code')}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-indigo-700 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Initial Password</div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="text-lg font-mono font-black text-slate-900">{createdResult.password}</span>
                    <button
                      type="button"
                      onClick={() => copyText(createdResult.password, 'Password')}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-indigo-700 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">Admin Login Email</div>
                    <div className="text-sm font-bold text-slate-900">{createdResult.email}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(createdResult.email, 'Admin Email')}
                    className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-xs font-bold text-indigo-700 cursor-pointer"
                  >
                    Copy Email
                  </button>
                </div>
                <div className="pt-2 border-t border-indigo-200/70 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                      Branded School Login URL
                    </div>
                    <div className="text-xs font-semibold text-indigo-700 truncate">{portalLink}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(portalLink, 'Portal URL')}
                    className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-xs font-bold text-indigo-700 shrink-0 cursor-pointer"
                  >
                    Copy URL
                  </button>
                </div>
                <div className="pt-2 border-t border-indigo-200/70 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      Public School Website URL
                    </div>
                    <div className="text-xs font-semibold text-emerald-700 truncate">{websiteLink}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(websiteLink, 'Website URL')}
                    className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-xs font-bold text-emerald-700 shrink-0 cursor-pointer"
                  >
                    Copy Website
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => copyText(welcomeText, 'Welcome Credentials')}
                  className="flex-1 min-w-[200px] py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                  Copy WhatsApp Welcome Message
                </button>
                {createdResult.schoolId && (
                  <button
                    type="button"
                    onClick={() => navigate(`/saas-admin/payments/new?schoolId=${createdResult.schoolId}`)}
                    className="py-3 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-sm font-bold flex items-center gap-2 transition cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    Record First Payment
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/saas-admin')}
                  className="py-3 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full flex-1 bg-[#F4F7FC] flex flex-col">
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-7 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_1px_3px_rgba(11,31,84,0.04)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0E2666] to-[#143A8C] text-[#F5C542] flex items-center justify-center shadow-sm shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-[#0B1F54]">
              {isEditing ? `Edit Tenant: ${editingSchool?.schoolName || ''}` : 'Onboard New Client School'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Provision tenant branding, seat limits &amp; school administrator access
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/saas-admin?section=schools')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#0B1F54] text-xs sm:text-sm font-bold border border-slate-200 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <button
            type="submit"
            form="saas-school-form"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0E2666] to-[#153C92] hover:from-[#0B1F54] hover:to-[#0E2666] text-white text-xs sm:text-sm font-bold shadow-sm disabled:opacity-60 transition cursor-pointer"
          >
            <Save className="w-4 h-4 text-[#F5C542]" />
            <span>{submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create School Tenant'}</span>
          </button>
        </div>
      </div>

      <div className="flex-1 w-full px-3 sm:px-7 py-4">
        <form id="saas-school-form" onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* LEFT COLUMN — FORM SECTIONS */}
          <div className="xl:col-span-8 space-y-4">
            {/* Section 1: Institution Identity & Location */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#0B2B5E] text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#F5C542]">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold">1. Institution Identity &amp; Location</h2>
                    <p className="text-[11px] text-blue-200">Unique school code and campus details shown on login portal</p>
                  </div>
                </div>
                {isEditing && editingSchool?.isPrimary && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-[#F5C542] text-[#08193A]">
                    <Crown className="w-3 h-3" />
                    PRIMARY FLAGSHIP
                  </span>
                )}
              </div>

              <div className="p-4 sm:p-5 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">School Code *</label>
                    <input
                      type="text"
                      disabled={isEditing}
                      value={form.schoolCode}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          schoolCode: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
                        })
                      }
                      placeholder="e.g. VIKAS01"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono font-bold uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:bg-slate-100"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">School Name *</label>
                    <input
                      type="text"
                      value={form.schoolName}
                      onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
                      placeholder="e.g. Vikas International High School"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
                  <div className="lg:col-span-3">
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Board / Type</label>
                    <input
                      type="text"
                      value={form.boardType}
                      onChange={(e) => setForm({ ...form, boardType: e.target.value })}
                      placeholder="CBSE / State"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>
                  <div className="lg:col-span-5">
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Tagline</label>
                    <input
                      type="text"
                      value={form.tagline}
                      onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                      placeholder="IIT-JEE / Academic Portal"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">City</label>
                    <input
                      type="text"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="Visakhapatnam"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">State</label>
                    <input
                      type="text"
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* School Logo Upload & URL */}
                <div className="p-4 rounded-2xl bg-[#F8FAFF] border border-blue-200/80 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-white border-2 border-blue-200 shadow-xs flex items-center justify-center overflow-hidden shrink-0">
                    {form.logoUrl || (isEditing && editingSchool?.isPrimary) ? (
                      <img
                        src={getPhotoUrl(form.logoUrl) || '/logo.png'}
                        alt="School Logo"
                        className="w-full h-full object-contain p-1"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <ImageIcon className="w-7 h-7 text-slate-300" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F54]">
                          School Emblem / Logo (PNG, JPG)
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Shown across Login Portal, Left Sidebar, Progress Cards, Admit Cards &amp; SaaS Cards
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0E2666] hover:bg-[#0B1F54] text-white text-xs font-bold shadow-2xs cursor-pointer transition">
                          <Upload className="w-3.5 h-3.5 text-[#F5C542]" />
                          <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={handleLogoFileChange}
                            disabled={uploadingLogo}
                            className="hidden"
                          />
                        </label>
                        {form.logoUrl && (
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, logoUrl: '' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Clear</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <input
                      type="text"
                      value={form.logoUrl}
                      onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                      placeholder="Or paste logo image URL (e.g. /uploads/logo.png or https://...)"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Subscription Plan & Licensing */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#0B2B5E] text-white flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#F5C542]">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold">2. Subscription Tier &amp; Licensing Limits</h2>
                  <p className="text-[11px] text-blue-200">Pick plan tier, seat quota, and billing frequency</p>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {plans.map((p) => {
                    const selected = form.planCode === p.code;
                    const codeUpper = (p.code || '').toUpperCase();
                    const tierStyle =
                      codeUpper === 'AI'
                        ? {
                            activeBg: 'bg-gradient-to-br from-violet-700 via-purple-700 to-indigo-800 text-white border-violet-700 shadow-md shadow-violet-500/20',
                            idleBg: 'bg-gradient-to-br from-violet-50/70 via-white to-white border-violet-200 hover:border-violet-400 text-slate-900',
                            codeTxt: selected ? 'text-[#F5C542]' : 'text-violet-700',
                            checkBg: 'bg-[#F5C542] text-[#08193A]',
                          }
                        : codeUpper === 'PRO'
                        ? {
                            activeBg: 'bg-gradient-to-br from-[#0B2B5E] via-indigo-700 to-blue-700 text-white border-[#0B2B5E] shadow-md shadow-indigo-500/20',
                            idleBg: 'bg-gradient-to-br from-indigo-50/70 via-white to-white border-indigo-200 hover:border-indigo-400 text-slate-900',
                            codeTxt: selected ? 'text-[#F5C542]' : 'text-indigo-700',
                            checkBg: 'bg-[#F5C542] text-[#08193A]',
                          }
                        : {
                            activeBg: 'bg-gradient-to-br from-sky-600 to-cyan-700 text-white border-sky-600 shadow-md shadow-sky-500/20',
                            idleBg: 'bg-gradient-to-br from-sky-50/70 via-white to-white border-sky-200 hover:border-sky-400 text-slate-900',
                            codeTxt: selected ? 'text-amber-200' : 'text-sky-700',
                            checkBg: 'bg-white text-sky-700',
                          };

                    return (
                      <button
                        type="button"
                        key={p.code}
                        onClick={() => {
                          setForm({
                            ...form,
                            planCode: p.code,
                            maxStudents: p.maxStudents,
                            monthlyFee: p.monthlyPrice,
                          });
                          if (!entitlementsCustomized) {
                            setEnabledModules(getPlanModuleDefaults(p.code));
                          }
                        }}
                        className={`relative p-4 rounded-2xl border text-left transition cursor-pointer ${
                          selected ? tierStyle.activeBg : tierStyle.idleBg
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-xs font-black uppercase ${tierStyle.codeTxt}`}>
                            {p.code}
                          </span>
                          {selected && (
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center ${tierStyle.checkBg}`}>
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <div className={`text-base font-extrabold mt-1 ${selected ? 'text-white' : 'text-slate-900'}`}>
                          {p.name}
                        </div>
                        <div className={`text-xs mt-1.5 font-semibold ${selected ? 'text-white/85' : 'text-slate-600'}`}>
                          {formatINR(p.monthlyPrice)}/mo • {p.maxStudents.toLocaleString('en-IN')} seats
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-1">
                  {!isEditing && (
                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Initial Status</label>
                      <select
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      >
                        <option value="TRIAL">14-Day Free Trial</option>
                        <option value="ACTIVE">Active Paid</option>
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Billing Cycle</label>
                    <select
                      value={form.billingCycle}
                      onChange={(e) => setForm({ ...form, billingCycle: e.target.value as any })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value="MONTHLY">Monthly</option>
                      <option value="ANNUAL">Annual</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Monthly Fee (₹)</label>
                    <input
                      type="number"
                      value={form.monthlyFee}
                      onChange={(e) => setForm({ ...form, monthlyFee: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Max Students</label>
                    <input
                      type="number"
                      value={form.maxStudents}
                      onChange={(e) => setForm({ ...form, maxStudents: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: ERP Module Entitlements */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#0B2B5E] text-white flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#F5C542]">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold">3. ERP Module Entitlements</h2>
                    <p className="text-[11px] text-blue-200">
                      Decide which ERP modules this school gets — unchecked modules stay hidden in their portal
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg text-[11px] font-black bg-white/15 border border-white/20 whitespace-nowrap">
                    {enabledModules.length}/{ALL_MODULE_KEYS.length} ENABLED
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEntitlementsCustomized(true);
                      setEnabledModules(ALL_MODULE_KEYS);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold transition cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEntitlementsCustomized(true);
                      setEnabledModules(getPlanModuleDefaults(form.planCode));
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold transition cursor-pointer"
                  >
                    Reset to Tier
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {RBAC_MODULES.map((mod) => {
                    const enabled = enabledModules.includes(mod.key);
                    const locked = ALWAYS_ON_MODULES.includes(mod.key);
                    return (
                      <button
                        type="button"
                        key={mod.key}
                        onClick={() => toggleModule(mod.key)}
                        disabled={locked}
                        className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left transition ${
                          enabled
                            ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300'
                        } ${locked ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                            enabled
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white border border-slate-300 text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-bold truncate">{mod.label}</span>
                          {locked && (
                            <span className="block text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                              Always included
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Unchecked modules are disabled for every staff role at this school and disappear from their
                  ERP sidebar and mobile app. Website CMS &amp; Settings is always kept enabled so the school
                  administrator can never lock themselves out.
                </p>
              </div>
            </div>

            {/* Section 4: Sidebar Menu Options */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#0B2B5E] text-white flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#F5C542]">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold">4. Sidebar Menu Options</h2>
                    <p className="text-[11px] text-blue-200">
                      Choose exactly which menu options appear in this school's ERP sidebar
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg text-[11px] font-black bg-white/15 border border-white/20 whitespace-nowrap">
                    {SIDEBAR_OPTION_CATALOG.length - hiddenSidebarItems.length}/{SIDEBAR_OPTION_CATALOG.length} VISIBLE
                  </span>
                  <button
                    type="button"
                    onClick={() => setHiddenSidebarItems([])}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold transition cursor-pointer"
                  >
                    Show All
                  </button>
                  <button
                    type="button"
                    onClick={() => setHiddenSidebarItems(SIDEBAR_OPTION_CATALOG.map((o) => o.key))}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold transition cursor-pointer"
                  >
                    Hide All
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                {sidebarGroups.map((grp) => {
                  const moduleOff = grp.group !== 'core' && !enabledModules.includes(grp.group as RbacModuleKey);
                  return (
                    <div key={grp.group} className="rounded-xl border border-slate-200 overflow-hidden">
                      <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#0B1F54] uppercase tracking-wide">
                          {grp.label}
                        </span>
                        {moduleOff && (
                          <span className="text-[10px] font-bold uppercase tracking-wide text-rose-600 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full whitespace-nowrap">
                            Module disabled
                          </span>
                        )}
                      </div>
                      <div className="p-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {grp.options.map((opt) => {
                          const visible = !hiddenSidebarItems.includes(opt.key);
                          return (
                            <button
                              type="button"
                              key={opt.key}
                              onClick={() => toggleSidebarItem(opt.key)}
                              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-left transition cursor-pointer ${
                                visible
                                  ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                                  : 'bg-slate-50 border-slate-200 text-slate-400 hover:border-slate-300'
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                                  visible
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white border border-slate-300 text-transparent'
                                }`}
                              >
                                <Check className="w-3 h-3" />
                              </span>
                              <span className="min-w-0 block text-xs font-bold truncate">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Unchecked options are hidden from this school's ERP sidebar and blocked if opened by URL, for every
                  role. Modules disabled in Section 3 hide all of their options automatically.
                </p>
              </div>
            </div>

            {/* Section 5: Mobile App Layout */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#0B2B5E] text-white flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#F5C542]">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold">5. Mobile App Layout</h2>
                    <p className="text-[11px] text-blue-200">
                      Decide what each role sees on the app dashboard, bottom bar and More menu
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg text-[11px] font-black bg-white/15 border border-white/20 whitespace-nowrap">
                    {Object.keys(appLayout[activeAppRole] || {}).length} CHANGES
                  </span>
                  <button
                    type="button"
                    onClick={() => resetRoleLayout(activeAppRole)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold transition cursor-pointer"
                  >
                    Reset Role
                  </button>
                </div>
              </div>

              <div className="px-4 sm:px-5 pt-4 flex flex-wrap gap-2">
                {appLayoutRoles.map((role) => {
                  const active = role === activeAppRole;
                  return (
                    <button
                      type="button"
                      key={role}
                      onClick={() => setActiveAppRole(role)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'bg-[#0B2B5E] border-[#0B2B5E] text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {APP_ROLE_LABELS[role] || role}
                    </button>
                  );
                })}
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                {roleFeatures.length === 0 ? (
                  <p className="text-xs text-slate-500">Loading app features…</p>
                ) : (
                  APP_LAYOUT_CATEGORIES.map((cat) => {
                    const items = roleFeatures.filter((f) => f.category === cat);
                    if (items.length === 0) return null;
                    return (
                      <div key={cat} className="rounded-xl border border-slate-200 overflow-hidden">
                        <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-xs font-black text-[#0B1F54] uppercase tracking-wide">
                          {cat}
                        </div>
                        <div className="divide-y divide-slate-100">
                          {items.map((f) => {
                            const current = effectivePlacement(activeAppRole, f);
                            return (
                              <div
                                key={f.key}
                                className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                              >
                                <span className="text-xs font-bold text-slate-700">{f.label}</span>
                                <div className="flex items-center gap-1">
                                  {(['DASHBOARD', 'BOTTOM_NAV', 'MORE', 'HIDDEN'] as AppPlacementZone[]).map(
                                    (p) => {
                                      const selected = current === p;
                                      return (
                                        <button
                                          type="button"
                                          key={p}
                                          onClick={() => setFeaturePlacement(activeAppRole, f, p)}
                                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                                            selected
                                              ? p === 'HIDDEN'
                                                ? 'bg-rose-50 border-rose-300 text-rose-700'
                                                : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                              : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                                          }`}
                                        >
                                          {APP_PLACEMENT_LABELS[p]}
                                        </button>
                                      );
                                    }
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Dashboard shows the feature as a tile on the app home screen, Bottom Nav pins it to the app's
                  bottom bar, More Menu lists it under “More”, and Hidden removes it completely. Changes apply the
                  next time the school signs into the mobile app.
                </p>
              </div>
            </div>

            {/* Section 6: Contact & Portal Access */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#0B2B5E] text-white flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#F5C542]">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold">6. Primary Contact &amp; Portal Domain</h2>
                  <p className="text-[11px] text-blue-200">School management contact details and optional subdomain</p>
                </div>
              </div>

              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Principal / Contact Name</label>
                  <input
                    type="text"
                    value={form.contactName}
                    onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                    placeholder="e.g. Srinivas Rao"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Phone Number</label>
                  <input
                    type="text"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Contact Email</label>
                  <input
                    type="email"
                    value={form.contactEmail}
                    onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    placeholder="principal@school.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Custom Portal URL</label>
                  <input
                    type="text"
                    value={form.customDomain}
                    onChange={(e) => setForm({ ...form, customDomain: e.target.value })}
                    placeholder="vikas.rajeshcloud.in"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>
            </div>

            {/* Section 7: Admin Credentials (Create or Update) */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#0B2B5E] text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#F5C542]">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold">7. Tenant School Admin Credentials</h2>
                    <p className="text-[11px] text-blue-200">
                      {isEditing
                        ? 'Update admin login email / username or set a new password'
                        : 'Automatically provision primary ADMIN user for this school'}
                    </p>
                  </div>
                </div>
                {!isEditing && (
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-white bg-white/15 px-3 py-1.5 rounded-xl border border-white/20 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.createAdminAccount}
                      onChange={(e) => setForm({ ...form, createAdminAccount: e.target.checked })}
                      className="rounded border-slate-300 text-amber-400"
                    />
                    Auto-create Admin Login
                  </label>
                )}
              </div>

              {(isEditing || form.createAdminAccount) && (
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                      Admin Login Email / Username
                    </label>
                    <input
                      type="email"
                      value={form.adminEmail}
                      onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                      placeholder={
                        form.schoolCode
                          ? `admin.${form.schoolCode.toLowerCase()}@jyschool.com`
                          : 'admin.school@jyschool.com'
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                      {isEditing ? 'New Password (Optional)' : 'Initial Password'}
                    </label>
                    <div className="relative">
                      <input
                        type={showAdminPass ? 'text' : 'password'}
                        value={form.adminPassword}
                        onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                        placeholder={
                          isEditing
                            ? 'Leave blank to keep current password'
                            : form.schoolCode
                            ? `${form.schoolCode}@2026`
                            : 'Auto-generated'
                        }
                        className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 bg-white text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPass(!showAdminPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Action Bar */}
            <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Tenant branding &amp; login credentials stay isolated from other schools.
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('/saas-admin')}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-bold hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0E2666] to-[#153C92] hover:from-[#0B1F54] hover:to-[#0E2666] text-white text-sm font-bold shadow-sm disabled:opacity-60 flex items-center gap-2 transition cursor-pointer"
                >
                  <Save className="w-4 h-4 text-[#F5C542]" />
                  <span>{submitting ? 'Saving...' : isEditing ? 'Save School Changes' : 'Create School Tenant'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN — LIVE PORTAL PREVIEW & SUMMARY */}
          <div className="xl:col-span-4 xl:sticky xl:top-20 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-4 py-3 bg-[#0B2B5E] text-white flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#F5C542]" />
                  Live Tenant Portal Preview
                </span>
                {getStatusPill(form.status)}
              </div>

              <div className="p-5 space-y-4">
                <div className="rounded-2xl bg-gradient-to-br from-[#08193A] via-[#0B2B5E] to-[#133D87] text-white p-5 text-center space-y-2.5 shadow-md">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-white border-2 border-[#F5C542] shadow-md flex items-center justify-center text-lg font-black text-[#0B2B5E] overflow-hidden">
                    {form.logoUrl || (isEditing && editingSchool?.isPrimary) ? (
                      <img
                        src={getPhotoUrl(form.logoUrl) || '/logo.png'}
                        alt={form.schoolName || 'School Logo'}
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      previewInitials
                    )}
                  </div>
                  <div>
                    <div className="text-base font-black text-white leading-tight">
                      {form.schoolName || 'New Client School'}
                    </div>
                    <div className="text-xs text-blue-200 mt-0.5">
                      {form.tagline || form.boardType || 'School ERP & Academic Portal'}
                    </div>
                  </div>
                  <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-black bg-[#F5C542] text-[#08193A]">
                      CODE: {form.schoolCode || 'PENDING'}
                    </span>
                    {(form.city || form.state) && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-blue-100 font-medium">
                        <MapPin className="w-3 h-3 text-[#F5C542]" />
                        {[form.city, form.state].filter(Boolean).join(', ')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Selected Tier</span>
                    {getPlanBadge(form.planCode)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">License Fee</span>
                    <span className="font-bold text-slate-900">
                      {formatINR(form.monthlyFee)}/mo • {form.billingCycle}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Student Seat Limit</span>
                    <span className="font-bold text-slate-900">{Number(form.maxStudents || 0).toLocaleString('en-IN')} seats</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Estimated ARR</span>
                    <span className="font-bold text-emerald-700">{formatINR(Number(form.monthlyFee || 0) * 12)}/yr</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-2.5">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-1">
                      <KeyRound className="w-3.5 h-3.5" />
                      Auto Branded Login Link
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <span className="text-xs font-mono text-indigo-800 truncate">{brandedPortalUrl}</span>
                      <button
                        type="button"
                        onClick={() => copyText(brandedPortalUrl, 'Branded Link')}
                        className="p-1.5 rounded-lg bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 shrink-0 cursor-pointer"
                        title="Copy Branded Link"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-indigo-200/70">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                      <Globe className="w-3.5 h-3.5" />
                      Auto Public Website Link
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <span className="text-xs font-mono text-emerald-800 truncate">{publicWebsiteUrl}</span>
                      <button
                        type="button"
                        onClick={() => copyText(publicWebsiteUrl, 'Public Website Link')}
                        className="p-1.5 rounded-lg bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50 shrink-0 cursor-pointer"
                        title="Copy Public Website Link"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Entitled Modules ({enabledModules.length}/{ALL_MODULE_KEYS.length})
                  </div>
                  <p className="text-[11px] text-slate-500 mb-2">
                    {selectedPlan?.name || form.planCode} tier • adjust in Section 3
                  </p>
                  <ul className="space-y-1.5">
                    {RBAC_MODULES.map((mod) => {
                      const enabled = enabledModules.includes(mod.key);
                      return (
                        <li
                          key={mod.key}
                          className={`flex items-start gap-2 text-xs ${
                            enabled ? 'text-slate-600' : 'text-slate-400'
                          }`}
                        >
                          {enabled ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <X className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5" />
                          )}
                          <span className={enabled ? '' : 'line-through'}>{mod.label}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SaasSchoolFormPage;
