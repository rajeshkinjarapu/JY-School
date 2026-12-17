import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BedDouble,
  BookOpen,
  Briefcase,
  Bus,
  Cake,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  Database,
  FileText,
  Globe,
  GraduationCap,
  IdCard,
  Layers,
  MapPin,
  Megaphone,
  MessageSquare,
  PenTool,
  Receipt,
  School,
  Settings,
  Shield,
  Smartphone,
  Sparkles,
  Target,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { getPhotoUrl } from '../../utils/photo';
import { SchoolModule3DIcon } from './SchoolModule3DIcons';

const CORE_3D_SLUGS = new Set([
  'admissions',
  'students',
  'attendance',
  'fee-details',
  'examinations',
  'timetable',
  'question-bank',
  'staff-hr',
  'gate-pass',
  'transport',
  'hostel',
  'finance',
  'reports',
  'settings',
]);

const SUBMODULE_ICON_STYLE: Record<string, { icon: React.ElementType; gradient: string }> = {
  teachers: { icon: GraduationCap, gradient: 'from-indigo-500 to-blue-600' },
  classes: { icon: School, gradient: 'from-emerald-500 to-teal-600' },
  subjects: { icon: BookOpen, gradient: 'from-sky-500 to-cyan-600' },
  birthdays: { icon: Cake, gradient: 'from-pink-500 to-rose-500' },
  promotion: { icon: GraduationCap, gradient: 'from-violet-500 to-purple-600' },
  'address-data': { icon: MapPin, gradient: 'from-blue-500 to-indigo-600' },
  'student-feedback': { icon: MessageSquare, gradient: 'from-amber-500 to-orange-500' },
  'attendance-audit': { icon: AlertCircle, gradient: 'from-rose-500 to-red-600' },
  homework: { icon: ClipboardList, gradient: 'from-amber-500 to-yellow-600' },
  'online-exam': { icon: PenTool, gradient: 'from-blue-600 to-indigo-600' },
  'mcq-generator': { icon: Sparkles, gradient: 'from-purple-500 to-fuchsia-600' },
  'academic-qb': { icon: Database, gradient: 'from-cyan-500 to-blue-600' },
  'academic-builder': { icon: Layers, gradient: 'from-indigo-500 to-violet-600' },
  'saved-papers': { icon: FileText, gradient: 'from-emerald-500 to-green-600' },
  'office-tools': { icon: Briefcase, gradient: 'from-blue-600 to-sky-500' },
  'ramanujan-talent-test': { icon: Target, gradient: 'from-violet-600 to-indigo-600' },
  'enroll-school-students': { icon: UserPlus, gradient: 'from-emerald-500 to-teal-600' },
  'event-registrations': { icon: Users, gradient: 'from-sky-500 to-blue-600' },
  'slip-test': { icon: FileText, gradient: 'from-amber-500 to-orange-600' },
  'academic-progress-card': { icon: BarChart3, gradient: 'from-rose-500 to-pink-600' },
  'study-certificate': { icon: FileText, gradient: 'from-indigo-500 to-blue-600' },
  'transfer-certificate': { icon: FileText, gradient: 'from-slate-600 to-slate-800' },
  'id-cards': { icon: IdCard, gradient: 'from-blue-500 to-indigo-600' },
  'collect-fee': { icon: Wallet, gradient: 'from-emerald-500 to-green-600' },
  'pending-approvals': { icon: Receipt, gradient: 'from-amber-500 to-orange-600' },
  'fee-payment': { icon: CreditCard, gradient: 'from-sky-500 to-blue-600' },
  'transport-routes': { icon: Bus, gradient: 'from-cyan-500 to-sky-600' },
  'transport-vehicles': { icon: Bus, gradient: 'from-amber-500 to-orange-500' },
  'hostel-allocations': { icon: BedDouble, gradient: 'from-violet-500 to-purple-600' },
  'hostel-gate-pass': { icon: MapPin, gradient: 'from-rose-500 to-pink-600' },
  announcements: { icon: Megaphone, gradient: 'from-blue-500 to-indigo-600' },
  messages: { icon: MessageSquare, gradient: 'from-emerald-500 to-teal-600' },
  'staff-roles': { icon: Shield, gradient: 'from-indigo-600 to-purple-600' },
  'app-controls': { icon: Shield, gradient: 'from-violet-600 to-fuchsia-600' },
  'app-installs': { icon: Smartphone, gradient: 'from-sky-500 to-indigo-600' },
  'website-admin': { icon: Globe, gradient: 'from-amber-500 to-orange-600' },
};

interface DashboardModuleIconVisualProps {
  slug: string;
  image?: string;
  customIconUrl?: string;
  label: string;
  sizeClass?: string;
}

export const DashboardModuleIconVisual: React.FC<DashboardModuleIconVisualProps> = ({
  slug,
  image,
  customIconUrl,
  label,
  sizeClass = 'w-11 h-11',
}) => {
  const [customFailed, setCustomFailed] = useState(false);
  const [defaultImgFailed, setDefaultImgFailed] = useState(false);

  useEffect(() => {
    setCustomFailed(false);
  }, [customIconUrl]);

  useEffect(() => {
    setDefaultImgFailed(false);
  }, [image]);

  const resolvedCustom = customIconUrl ? getPhotoUrl(customIconUrl) || customIconUrl : '';

  if (resolvedCustom && !customFailed) {
    return (
      <div className={`${sizeClass} flex items-center justify-center shrink-0`}>
        <img
          src={resolvedCustom}
          alt={label}
          onError={() => setCustomFailed(true)}
          className={`${sizeClass} object-contain rounded-xl drop-shadow-[0_3px_6px_rgba(15,23,42,0.14)] group-hover:scale-110 group-hover:-translate-y-0.5 transition-transform duration-200`}
        />
      </div>
    );
  }

  if (image && !defaultImgFailed) {
    return (
      <div className={`${sizeClass} flex items-center justify-center shrink-0`}>
        <img
          src={image}
          alt={label}
          loading="eager"
          onError={() => setDefaultImgFailed(true)}
          className={`${sizeClass} object-contain drop-shadow-[0_3px_6px_rgba(15,23,42,0.14)] group-hover:scale-110 group-hover:-translate-y-0.5 transition-transform duration-200`}
        />
      </div>
    );
  }

  if (CORE_3D_SLUGS.has(slug)) {
    return (
      <div className={`${sizeClass} flex items-center justify-center shrink-0`}>
        <SchoolModule3DIcon
          slug={slug}
          className={`${sizeClass} drop-shadow-[0_3px_6px_rgba(15,23,42,0.14)] group-hover:scale-110 group-hover:-translate-y-0.5 transition-transform duration-200`}
        />
      </div>
    );
  }

  const preset = SUBMODULE_ICON_STYLE[slug] || {
    icon: slug.includes('att') ? CalendarCheck : slug.includes('set') ? Settings : Sparkles,
    gradient: 'from-indigo-500 to-violet-600',
  };
  const IconComp = preset.icon;

  return (
    <div
      className={`${sizeClass} rounded-2xl bg-gradient-to-br ${preset.gradient} text-white flex items-center justify-center shrink-0 shadow-[0_6px_14px_-4px_rgba(15,23,42,0.28)] border border-white/30 group-hover:scale-110 group-hover:-translate-y-0.5 transition-transform duration-200`}
    >
      <IconComp className="w-5.5 h-5.5 drop-shadow-xs" strokeWidth={2.2} />
    </div>
  );
};
