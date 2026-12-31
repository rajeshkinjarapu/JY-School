import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { toPng } from 'html-to-image';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
} from 'recharts';
import {
  ArrowRight,
  ArrowUpDown,
  BarChart3,
  Cake,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Columns2,
  Crown,
  Download,
  Edit3,
  Gift,
  Image as ImageIcon,
  ImagePlus,
  LayoutGrid,
  MessageCircle,
  Palette,
  PartyPopper,
  Phone,
  Printer,
  RefreshCw,
  RotateCcw,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users,
} from 'lucide-react';
import api from '../../api/axios';
import { getSchoolBranding } from '../../config/branding';
import { cn } from '../../lib/utils';
import { getPhotoUrl } from '../../utils/photo';
import { PageHeader } from '../../components/UI/PageHeader';
import {
  AnimatedNumber,
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Label,
  SearchInput,
  Sheet,
  SkeletonCard,
  SkeletonTable,
  Tabs,
  Textarea,
  Tooltip,
} from '../../components/design-system';

interface StudentBirthday {
  id: string;
  rollNo: string;
  name: string;
  phone: string | null;
  fatherName: string | null;
  motherName: string | null;
  fatherPhone: string | null;
  motherPhone: string | null;
  photoUrl: string | null;
  birthdayPosterUrl?: string | null;
  gender: string;
  bloodGroup: string | null;
  dob: string;
  birthMonth: number;
  birthDay: number;
  birthYear: number;
  ageTurning: number;
  classId: string | null;
  className: string;
  daysLeft?: number;
  day?: number;
}

type BirthdayTab = 'today' | 'upcoming' | 'calendar' | 'directory';
type BirthdayCardLayout = 'showcase' | 'poster' | 'split' | 'royal';
type PosterTheme = 'garden' | 'festive' | 'royal' | 'gold' | 'sky';
type DirectorySortKey = 'name' | 'className' | 'dob' | 'ageTurning';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

const CARD_PALETTES = [
  {
    header: 'from-rose-500 via-pink-500 to-fuchsia-600',
    stageBg: 'from-rose-50 via-pink-50/70 to-white dark:from-rose-950/35 dark:via-slate-900 dark:to-slate-900',
    border: 'border-rose-200/80 dark:border-rose-500/30',
    shadow: 'shadow-[0_10px_28px_-12px_rgba(244,63,94,0.22)] hover:shadow-[0_18px_38px_-12px_rgba(244,63,94,0.32)]',
    badgeSoft: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
    monogram: 'from-rose-500 to-pink-600',
    pillText: 'text-rose-700 dark:text-rose-300',
  },
  {
    header: 'from-indigo-500 via-violet-500 to-purple-600',
    stageBg: 'from-indigo-50 via-violet-50/70 to-white dark:from-indigo-950/35 dark:via-slate-900 dark:to-slate-900',
    border: 'border-indigo-200/80 dark:border-indigo-500/30',
    shadow: 'shadow-[0_10px_28px_-12px_rgba(99,102,241,0.22)] hover:shadow-[0_18px_38px_-12px_rgba(99,102,241,0.32)]',
    badgeSoft: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
    monogram: 'from-indigo-500 to-violet-600',
    pillText: 'text-indigo-700 dark:text-indigo-300',
  },
  {
    header: 'from-amber-500 via-orange-500 to-rose-500',
    stageBg: 'from-amber-50 via-orange-50/70 to-white dark:from-amber-950/35 dark:via-slate-900 dark:to-slate-900',
    border: 'border-amber-200/80 dark:border-amber-500/30',
    shadow: 'shadow-[0_10px_28px_-12px_rgba(245,158,11,0.22)] hover:shadow-[0_18px_38px_-12px_rgba(245,158,11,0.32)]',
    badgeSoft: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    monogram: 'from-amber-500 to-orange-600',
    pillText: 'text-amber-700 dark:text-amber-300',
  },
  {
    header: 'from-emerald-500 via-teal-500 to-cyan-600',
    stageBg: 'from-emerald-50 via-teal-50/70 to-white dark:from-emerald-950/35 dark:via-slate-900 dark:to-slate-900',
    border: 'border-teal-200/80 dark:border-teal-500/30',
    shadow: 'shadow-[0_10px_28px_-12px_rgba(13,148,136,0.22)] hover:shadow-[0_18px_38px_-12px_rgba(13,148,136,0.32)]',
    badgeSoft: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    monogram: 'from-emerald-500 to-teal-600',
    pillText: 'text-emerald-700 dark:text-emerald-300',
  },
] as const;

const POSTER_THEMES: { id: PosterTheme; label: string; swatch: string; bg: string }[] = [
  {
    id: 'garden',
    label: 'Garden',
    swatch: 'from-emerald-300 to-green-100',
    bg: 'linear-gradient(180deg, #d4fcd7 0%, #ffffff 32%, #fffde7 70%, #dcfce7 100%)',
  },
  {
    id: 'festive',
    label: 'Festive',
    swatch: 'from-pink-300 to-rose-100',
    bg: 'linear-gradient(180deg, #fce7f3 0%, #ffffff 35%, #fff1f2 70%, #ffe4e6 100%)',
  },
  {
    id: 'gold',
    label: 'Gold',
    swatch: 'from-amber-300 to-yellow-100',
    bg: 'linear-gradient(180deg, #fef3c7 0%, #ffffff 35%, #fef9c3 70%, #fde68a 100%)',
  },
  {
    id: 'royal',
    label: 'Royal',
    swatch: 'from-purple-300 to-violet-100',
    bg: 'linear-gradient(180deg, #f3e8ff 0%, #ffffff 35%, #ede9fe 70%, #ddd6fe 100%)',
  },
  {
    id: 'sky',
    label: 'Sky',
    swatch: 'from-sky-300 to-blue-100',
    bg: 'linear-gradient(180deg, #e0f2fe 0%, #ffffff 35%, #e0e7ff 70%, #bae6fd 100%)',
  },
];

/* ── Rich Glossy KPI Tile (Dimensional, Tinted, Interactive) ── */
interface RichKpiCardProps {
  label: string;
  value: number;
  subtitle: string;
  icon: React.ReactNode;
  iconGrad: string;
  iconShadow: string;
  surfaceGrad: string;
  topBar: string;
  activeRing: string;
  activeBorder: string;
  valueColor: string;
  dotColor: string;
  isActive: boolean;
  onClick: () => void;
  className?: string;
}

const RichKpiCard: React.FC<RichKpiCardProps> = ({
  label,
  value,
  subtitle,
  icon,
  iconGrad,
  iconShadow,
  surfaceGrad,
  topBar,
  activeRing,
  activeBorder,
  valueColor,
  dotColor,
  isActive,
  onClick,
  className,
}) => (
  <motion.button
    type="button"
    onClick={onClick}
    whileHover={{ y: -2 }}
    whileTap={{ scale: 0.985 }}
    transition={{ duration: 0.16, ease: EASE_OUT }}
    className={cn(
      'group relative overflow-hidden rounded-2xl border bg-gradient-to-br px-4 py-3.5 text-left transition-all duration-200 cursor-pointer flex items-center gap-3.5',
      surfaceGrad,
      isActive
        ? cn(activeBorder, 'ring-2', activeRing, 'shadow-[0_14px_30px_-14px_rgba(15,23,42,0.22)]')
        : 'border-slate-200/90 dark:border-slate-800 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.14)] hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-[0_12px_26px_-12px_rgba(15,23,42,0.18)]',
      className,
    )}
  >
    <div
      aria-hidden
      className={cn(
        'absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r transition-opacity duration-200',
        topBar,
        isActive ? 'opacity-100' : 'opacity-40 group-hover:opacity-90',
      )}
    />

    <div
      className={cn(
        'relative w-12 h-12 rounded-2xl bg-gradient-to-br text-white flex items-center justify-center shrink-0 ring-1 ring-inset ring-white/35 overflow-hidden transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-2',
        iconGrad,
        iconShadow,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent"
      />
      <span className="relative z-10">{icon}</span>
    </div>

    <div className="min-w-0 flex-1">
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500 dark:text-slate-400 truncate">
          {label}
        </span>
        {isActive && (
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden>
            <span className={cn('animate-ping absolute inline-flex h-full w-full rounded-full opacity-75', dotColor)} />
            <span className={cn('relative inline-flex rounded-full h-2 w-2', dotColor)} />
          </span>
        )}
      </div>
      <div className={cn('text-[26px] sm:text-[28px] font-extrabold tracking-tight leading-none mt-1', isActive ? valueColor : 'text-slate-900 dark:text-white')}>
        <AnimatedNumber value={value} />
      </div>
      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1 truncate">
        {subtitle}
      </p>
    </div>
  </motion.button>
);

/* ── Full-Frame Uncropped Student Portrait ── */
const StudentPortrait: React.FC<{
  photoUrl?: string | null;
  name: string;
  paletteIndex: number;
  className?: string;
}> = ({ photoUrl, name, paletteIndex, className = 'w-full h-48' }) => {
  const [hasError, setHasError] = useState(false);
  const resolvedUrl = useMemo(() => getPhotoUrl(photoUrl), [photoUrl]);
  const palette = CARD_PALETTES[paletteIndex % CARD_PALETTES.length];
  const initial = useMemo(() => (name || 'S').trim().charAt(0).toUpperCase(), [name]);
  const canShowImage = Boolean(resolvedUrl && !hasError);

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-gradient-to-b flex items-center justify-center select-none',
        palette.stageBg,
        className,
      )}
    >
      {canShowImage ? (
        <>
          <img
            src={resolvedUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover blur-xl scale-125 opacity-30 pointer-events-none"
          />
          <img
            src={resolvedUrl}
            alt={name}
            onError={() => setHasError(true)}
            className="relative z-10 w-full h-full object-contain p-2 drop-shadow-[0_8px_18px_rgba(15,23,42,0.18)] transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        </>
      ) : (
        <div className="relative z-10 flex flex-col items-center justify-center p-4 text-center">
          <div
            className={cn(
              'w-20 h-20 rounded-3xl bg-gradient-to-br flex items-center justify-center text-white text-3xl font-extrabold shadow-lg ring-4 ring-white dark:ring-slate-800',
              palette.monogram,
            )}
          >
            {initial}
          </div>
          <span className="mt-2.5 px-2.5 py-0.5 rounded-full bg-white/95 dark:bg-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 shadow-xs border border-white dark:border-slate-700">
            Birthday Star
          </span>
        </div>
      )}
    </div>
  );
};

/* ── Compact Resilient Avatar ── */
const StudentAvatar: React.FC<{
  photoUrl?: string | null;
  name: string;
  sizeClass?: string;
}> = ({ photoUrl, name, sizeClass = 'w-9 h-9 rounded-full' }) => {
  const [hasError, setHasError] = useState(false);
  const resolvedUrl = useMemo(() => getPhotoUrl(photoUrl), [photoUrl]);
  const initial = useMemo(() => (name || 'S').trim().charAt(0).toUpperCase(), [name]);

  const gradientClass = useMemo(() => {
    const gradients = [
      'from-rose-500 to-pink-600',
      'from-indigo-500 to-violet-600',
      'from-sky-500 to-blue-600',
      'from-emerald-500 to-teal-600',
      'from-amber-500 to-orange-600',
    ];
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return gradients[Math.abs(hash) % gradients.length];
  }, [name]);

  return (
    <div
      className={cn(
        'relative overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center shadow-xs',
        sizeClass,
      )}
    >
      {resolvedUrl && !hasError ? (
        <img
          src={resolvedUrl}
          alt={name}
          onError={() => setHasError(true)}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <div
          className={cn(
            'w-full h-full bg-gradient-to-br flex items-center justify-center text-white text-xs font-bold',
            gradientClass,
          )}
        >
          {initial}
        </div>
      )}
    </div>
  );
};

/* ── Featured Hero Celebration Spotlight Card (Eliminates Empty Space on Today!) ── */
const HeroSpotlightCard: React.FC<{
  student: StudentBirthday;
  index: number;
  isWishSent: boolean;
  schoolName: string;
  onSelectStudent: (s: StudentBirthday) => void;
  onSendWish: (s: StudentBirthday) => void;
  onOpenPoster: (s: StudentBirthday) => void;
  onDownloadPoster: (s: StudentBirthday) => void;
}> = ({
  student,
  index,
  isWishSent,
  schoolName,
  onSelectStudent,
  onSendWish,
  onOpenPoster,
  onDownloadPoster,
}) => {
  const palette = CARD_PALETTES[index % CARD_PALETTES.length];
  const dobLabel = `${String(student.birthDay).padStart(2, '0')} ${MONTH_NAMES[student.birthMonth - 1]} ${student.birthYear}`;
  const contact = student.phone || student.fatherPhone || student.motherPhone;

  return (
    <div
      onClick={() => onSelectStudent(student)}
      className="group relative overflow-hidden rounded-[26px] border border-rose-200/80 dark:border-rose-500/30 bg-white dark:bg-slate-900 shadow-[0_20px_50px_-20px_rgba(225,29,72,0.28)] cursor-pointer transition-all duration-300 hover:-translate-y-0.5"
    >
      {/* Rich Festive Header Strip */}
      <div className={cn('relative overflow-hidden bg-gradient-to-r px-5 py-3.5 text-white flex flex-wrap items-center justify-between gap-2', palette.header)}>
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/15 blur-2xl"
        />
        <div className="relative z-10 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 border border-white/30 backdrop-blur-sm px-3 py-1 text-[11px] font-bold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-amber-200" />
            BIRTHDAY SPOTLIGHT · TODAY
          </span>
        </div>
        <span className="relative z-10 inline-flex items-center gap-1 rounded-full bg-amber-300 text-slate-950 px-3 py-1 text-[11px] font-extrabold ds-tabular shadow-sm">
          <Crown className="w-3.5 h-3.5" />
          Turning {student.ageTurning} Years
        </span>
      </div>

      {/* Main Spotlight Body */}
      <div className="relative p-5 bg-gradient-to-br from-rose-50/50 via-white to-indigo-50/40 dark:from-rose-950/20 dark:via-slate-900 dark:to-indigo-950/20">
        <div className="flex flex-col sm:flex-row gap-5 items-stretch">
          {/* Framed Portrait */}
          <div className="relative sm:w-[215px] shrink-0">
            <div className="rounded-2xl p-1.5 bg-gradient-to-br from-rose-400 via-pink-400 to-violet-500 shadow-[0_14px_30px_-10px_rgba(219,39,119,0.4)]">
              <StudentPortrait
                photoUrl={student.photoUrl}
                name={student.name}
                paletteIndex={index}
                className="w-full h-56 sm:h-60 rounded-[12px]"
              />
            </div>
            {student.birthdayPosterUrl && (
              <span className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-bold shadow-md">
                <CheckCircle2 className="w-3 h-3" />
                Mobile App Poster Live
              </span>
            )}
          </div>

          {/* Info & CTAs */}
          <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  {schoolName} Celebrates
                </p>
                <h3 className="mt-0.5 text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white uppercase leading-tight">
                  {student.name}
                </h3>
              </div>

              {/* Detail Chips */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/95 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 px-3 py-2 shadow-xs">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Class</p>
                  <p className="text-xs sm:text-sm font-bold text-indigo-700 dark:text-indigo-300 truncate mt-0.5">
                    {student.className}
                  </p>
                </div>
                <div className="rounded-xl bg-white/95 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 px-3 py-2 shadow-xs">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Roll No</p>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white ds-tabular truncate mt-0.5">
                    {student.rollNo}
                  </p>
                </div>
                <div className="rounded-xl bg-white/95 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 px-3 py-2 shadow-xs">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Date of Birth</p>
                  <p className="text-xs font-bold text-rose-600 dark:text-rose-300 ds-tabular truncate mt-0.5">
                    {dobLabel}
                  </p>
                </div>
                <div className="rounded-xl bg-white/95 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 px-3 py-2 shadow-xs">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Parent Phone</p>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 ds-tabular truncate mt-0.5">
                    {contact || 'Not Available'}
                  </p>
                </div>
              </div>

              {(student.fatherName || student.motherName) && (
                <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5 truncate">
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">
                    Parent: <strong className="text-slate-800 dark:text-white">{student.fatherName || student.motherName}</strong>
                  </span>
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSendWish(student);
                }}
                className="flex-1 min-w-[140px] h-10 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white text-xs font-bold shadow-[0_8px_20px_-6px_rgba(5,150,105,0.5)] transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{isWishSent ? 'Wish Sent · Send Again' : 'Send WhatsApp Wish'}</span>
              </button>

              {student.birthdayPosterUrl ? (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDownloadPoster(student);
                    }}
                    className="h-10 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 text-white text-xs font-bold shadow-[0_8px_20px_-6px_rgba(79,70,229,0.5)] transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Poster</span>
                  </button>
                  <Tooltip content="Edit or replace poster">
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Edit poster"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenPoster(student);
                      }}
                      className="h-10 w-10 rounded-xl"
                    >
                      <Edit3 className="w-4 h-4 text-indigo-600" />
                    </Button>
                  </Tooltip>
                </>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenPoster(student);
                  }}
                  className="flex-1 min-w-[140px] h-10 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 text-white text-xs font-bold shadow-[0_8px_20px_-6px_rgba(79,70,229,0.5)] transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
                >
                  <Palette className="w-4 h-4" />
                  <span>Design 9:16 Poster</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── Shared 4-Layout Rich Celebration Card ── */
const BirthdayCard: React.FC<{
  student: StudentBirthday;
  index: number;
  layout: BirthdayCardLayout;
  isTodayCard?: boolean;
  isWishSent: boolean;
  onSelectStudent: (student: StudentBirthday) => void;
  onSendWish: (student: StudentBirthday) => void;
  onOpenPoster: (student: StudentBirthday) => void;
  onDownloadPoster: (student: StudentBirthday) => void;
}> = ({
  student,
  index,
  layout,
  isTodayCard = false,
  isWishSent,
  onSelectStudent,
  onSendWish,
  onOpenPoster,
  onDownloadPoster,
}) => {
  const palette = CARD_PALETTES[index % CARD_PALETTES.length];
  const isTomorrow = !isTodayCard && student.daysLeft === 1;
  const statusLabel = isTodayCard
    ? 'Birthday Today!'
    : isTomorrow
      ? 'Tomorrow'
      : `In ${student.daysLeft ?? 0} days`;
  const dobLabel = `${String(student.birthDay).padStart(2, '0')} ${MONTH_NAMES[student.birthMonth - 1]?.slice(0, 3)} ${student.birthYear}`;

  const actionRow = (
    <div className="flex items-center gap-1.5 w-full pt-2.5 border-t border-slate-100 dark:border-slate-800">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSendWish(student);
        }}
        className={cn(
          'flex-1 h-9 px-2.5 rounded-xl text-[11.5px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]',
          isWishSent
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300'
            : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white shadow-sm shadow-emerald-600/20',
        )}
      >
        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">{isWishSent ? 'Wish Sent' : 'WhatsApp'}</span>
      </button>

      {student.birthdayPosterUrl ? (
        <>
          <Tooltip content="Download active HD poster">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDownloadPoster(student);
              }}
              className="h-9 px-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 text-white text-[11.5px] font-bold shadow-sm shadow-indigo-600/20 transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-[0.98]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Poster</span>
            </button>
          </Tooltip>
          <Tooltip content="Edit or replace poster">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenPoster(student);
              }}
              className="h-9 w-9 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30 transition-all cursor-pointer shrink-0 flex items-center justify-center"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          </Tooltip>
        </>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenPoster(student);
          }}
          className="flex-1 h-9 px-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 text-white text-[11.5px] font-bold shadow-sm shadow-indigo-600/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
        >
          <ImagePlus className="w-3.5 h-3.5 shrink-0" />
          <span>Poster</span>
        </button>
      )}
    </div>
  );

  // LAYOUT: Poster
  if (layout === 'poster') {
    return (
      <div
        onClick={() => onSelectStudent(student)}
        className={cn(
          'group relative overflow-hidden bg-white dark:bg-slate-900 rounded-[22px] border transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between cursor-pointer h-full',
          palette.border,
          palette.shadow,
        )}
      >
        <div className="relative">
          <StudentPortrait photoUrl={student.photoUrl} name={student.name} paletteIndex={index} className="w-full h-52" />
          <div className="absolute top-2.5 inset-x-2.5 z-20 flex items-center justify-between gap-1.5">
            <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-white/95 dark:bg-slate-900/90 shadow-sm flex items-center gap-1', palette.pillText)}>
              {isTodayCard && <Sparkles className="w-3 h-3" />}
              {statusLabel}
            </span>
            <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-gradient-to-r text-white shadow-sm ds-tabular', palette.header)}>
              {student.ageTurning} Yrs
            </span>
          </div>
          {student.birthdayPosterUrl && (
            <span className="absolute bottom-2 right-2.5 z-20 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-bold shadow-sm flex items-center gap-1">
              <CheckCircle2 className="w-2.5 h-2.5" />
              APP POSTER
            </span>
          )}
        </div>
        <div className="p-3.5 flex flex-col gap-2.5">
          <div className="text-center">
            <h4 className="text-[13px] font-extrabold text-slate-900 dark:text-white uppercase truncate" title={student.name}>
              {student.name}
            </h4>
            <div className="flex items-center justify-center gap-1.5 mt-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 text-[10.5px] font-bold border border-indigo-200/70 dark:border-indigo-500/30">
                {student.className}
              </span>
              <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-bold border ds-tabular', palette.badgeSoft)}>
                <Calendar className="w-3 h-3" />
                {dobLabel}
              </span>
            </div>
          </div>
          {actionRow}
        </div>
      </div>
    );
  }

  // LAYOUT: Split
  if (layout === 'split') {
    return (
      <div
        onClick={() => onSelectStudent(student)}
        className={cn(
          'group relative overflow-hidden bg-white dark:bg-slate-900 rounded-[22px] border transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between p-2.5 gap-2.5 cursor-pointer h-full',
          palette.border,
          palette.shadow,
        )}
      >
        <div className={cn('h-1.5 w-full rounded-full bg-gradient-to-r', palette.header)} />
        <div className="flex items-stretch gap-2.5 flex-1 min-h-0">
          <div className="w-[54%] shrink-0 rounded-2xl overflow-hidden border border-slate-200/70 dark:border-slate-700">
            <StudentPortrait photoUrl={student.photoUrl} name={student.name} paletteIndex={index} className="w-full h-44" />
          </div>
          <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
            <div className="space-y-1.5">
              <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9.5px] font-extrabold border truncate max-w-full', palette.badgeSoft)}>
                {statusLabel}
              </span>
              <div className={cn('px-2 py-1.5 rounded-xl bg-gradient-to-r text-white text-center shadow-xs', palette.header)}>
                <p className="text-[9px] font-bold uppercase opacity-90 leading-none">Turning</p>
                <p className="text-sm font-extrabold leading-tight mt-0.5 ds-tabular">{student.ageTurning} Yrs</p>
              </div>
            </div>
            <div className="space-y-1">
              <div className="px-2 py-1 rounded-lg bg-indigo-50/90 dark:bg-indigo-500/15 border border-indigo-200/70 dark:border-indigo-500/30 text-center">
                <p className="text-[9px] font-bold text-indigo-500 uppercase leading-none">Class</p>
                <p className="text-[11px] font-extrabold text-indigo-900 dark:text-indigo-200 truncate mt-0.5">{student.className}</p>
              </div>
              <div className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-center">
                <p className="text-[9px] font-bold text-slate-400 uppercase leading-none">DOB</p>
                <p className="text-[10px] font-bold text-slate-700 dark:text-slate-300 truncate mt-0.5 ds-tabular">{dobLabel}</p>
              </div>
            </div>
          </div>
        </div>
        <h4 className="text-[13px] font-extrabold text-slate-900 dark:text-white uppercase truncate text-center px-1" title={student.name}>
          {student.name}
        </h4>
        {actionRow}
      </div>
    );
  }

  // LAYOUT: Royal
  if (layout === 'royal') {
    return (
      <div
        onClick={() => onSelectStudent(student)}
        className={cn(
          'group relative overflow-hidden bg-gradient-to-b rounded-[22px] border-2 transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between p-2.5 gap-2 cursor-pointer h-full',
          palette.stageBg,
          palette.border,
          palette.shadow,
        )}
      >
        <div className="flex items-center justify-between gap-1.5 px-1">
          <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-white dark:bg-slate-900 shadow-xs border flex items-center gap-1', palette.pillText, palette.border)}>
            {isTodayCard && <Sparkles className="w-3 h-3" />}
            {statusLabel}
          </span>
          <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-gradient-to-r text-white shadow-xs ds-tabular', palette.header)}>
            Age {student.ageTurning}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-800 p-1.5 rounded-[18px] shadow-md ring-1 ring-slate-200/60 dark:ring-slate-700">
          <StudentPortrait photoUrl={student.photoUrl} name={student.name} paletteIndex={index} className="w-full h-44 rounded-xl" />
        </div>
        <div className="bg-white/95 dark:bg-slate-900/95 rounded-2xl p-2.5 border border-white dark:border-slate-700 shadow-xs flex flex-col gap-2">
          <div className="text-center">
            <h4 className="text-[13px] font-extrabold text-slate-900 dark:text-white uppercase truncate" title={student.name}>
              {student.name}
            </h4>
            <div className="flex items-center justify-center gap-1.5 mt-1 flex-wrap">
              <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 text-[10px] font-bold">
                {student.className}
              </span>
              <span className={cn('px-2 py-0.5 rounded-md text-[10px] font-bold border ds-tabular', palette.badgeSoft)}>
                {dobLabel}
              </span>
            </div>
          </div>
          {actionRow}
        </div>
      </div>
    );
  }

  // LAYOUT: Studio (Default Vibrant Gradient Header)
  return (
    <div
      onClick={() => onSelectStudent(student)}
      className={cn(
        'group relative overflow-hidden bg-white dark:bg-slate-900 rounded-[22px] border transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between cursor-pointer h-full',
        palette.border,
        palette.shadow,
      )}
    >
      <div className={cn('bg-gradient-to-r px-3 py-2 flex items-center justify-between gap-1.5', palette.header)}>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-white/95 shadow-xs flex items-center gap-1 truncate">
          {isTodayCard && <Sparkles className="w-3 h-3 text-rose-600 shrink-0" />}
          <span className={palette.pillText}>{statusLabel}</span>
        </span>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white border border-white/30 shrink-0 ds-tabular">
          Turning {student.ageTurning} Yrs
        </span>
      </div>

      <div className="px-2.5 pt-2.5">
        <div className={cn('rounded-2xl overflow-hidden border relative', palette.border)}>
          <StudentPortrait photoUrl={student.photoUrl} name={student.name} paletteIndex={index} className="w-full h-44" />
          {student.birthdayPosterUrl && (
            <span className="absolute bottom-2 right-2 z-20 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-bold shadow-sm flex items-center gap-1">
              <CheckCircle2 className="w-2.5 h-2.5" />
              POSTER LIVE
            </span>
          )}
        </div>
      </div>

      <div className="p-3.5 pt-2.5 flex-1 flex flex-col justify-between gap-2.5">
        <div className="text-center">
          <h4 className="text-[13px] font-extrabold text-slate-900 dark:text-white uppercase truncate" title={student.name}>
            {student.name}
          </h4>
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1.5">
            <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 text-[10.5px] font-bold border border-indigo-200/70 dark:border-indigo-500/30">
              {student.className}
            </span>
            <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-bold border ds-tabular', palette.badgeSoft)}>
              <Calendar className="w-3 h-3" />
              {dobLabel}
            </span>
          </div>
        </div>
        {actionRow}
      </div>
    </div>
  );
};

/* ── Main Page Component ── */
export const StudentBirthdayPage: React.FC = () => {
  const brand = getSchoolBranding();
  const now = new Date();
  const currentMonthIdx = now.getMonth() + 1;
  const currentDay = now.getDate();

  const [activeTab, setActiveTab] = useState<BirthdayTab>('today');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [upcomingDaysFilter, setUpcomingDaysFilter] = useState<number>(7);
  const [calendarMonth, setCalendarMonth] = useState<number>(currentMonthIdx);
  const [directoryMonth, setDirectoryMonth] = useState<string>('all');
  const [directoryGender, setDirectoryGender] = useState<string>('all');
  const [sortKey, setSortKey] = useState<DirectorySortKey>('dob');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const [cardLayout, setCardLayout] = useState<BirthdayCardLayout>(() => {
    const saved = localStorage.getItem('jy_bday_card_layout');
    return saved === 'poster' || saved === 'split' || saved === 'royal' ? saved : 'showcase';
  });
  const handleChangeCardLayout = (next: BirthdayCardLayout) => {
    setCardLayout(next);
    localStorage.setItem('jy_bday_card_layout', next);
  };

  const [cardsPage, setCardsPage] = useState<number>(1);
  const [showAllCards, setShowAllCards] = useState<boolean>(false);

  useEffect(() => {
    setCardsPage(1);
  }, [activeTab, upcomingDaysFilter, searchQuery, selectedClassId]);

  // Slide-over drawers & modals
  const [profileStudent, setProfileStudent] = useState<StudentBirthday | null>(null);
  const [selectedDateDetails, setSelectedDateDetails] = useState<{
    day: number;
    month: number;
    students: StudentBirthday[];
  } | null>(null);

  // Poster Studio Modal
  const [selectedPosterStudent, setSelectedPosterStudent] = useState<StudentBirthday | null>(null);
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<string | null>(null);
  const [posterTheme, setPosterTheme] = useState<PosterTheme>('garden');
  const [isDownloadingPoster, setIsDownloadingPoster] = useState(false);
  const [isUploadingPoster, setIsUploadingPoster] = useState(false);
  const [posterUploadPreview, setPosterUploadPreview] = useState<string | null>(null);
  const [posterUploadFile, setPosterUploadFile] = useState<File | null>(null);
  const [activePreviewTab, setActivePreviewTab] = useState<'custom' | 'system'>('custom');
  const posterRef = useRef<HTMLDivElement>(null);
  const posterFileInputRef = useRef<HTMLInputElement>(null);

  // WhatsApp Wish Template Modal
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const defaultTemplate = `🎉 *Dear {name}*,\n\nWishing you a very *Happy Birthday!* 🎂✨\nMay God bless you with good health, immense happiness, and great success in all your studies.\n\nWarm wishes & blessings,\n*Management, Principal & Teachers*\n*${brand.schoolName}* 🌟`;
  const [wishTemplate, setWishTemplate] = useState<string>(
    () => localStorage.getItem('jy_bday_wish_template') || defaultTemplate,
  );

  // Sent wishes tracker
  const [sentWishes, setSentWishes] = useState<Record<string, boolean>>(() => {
    try {
      const stored = sessionStorage.getItem('jy_sent_bday_wishes');
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  // Fetch classes (Real API)
  const { data: classesData } = useQuery({
    queryKey: ['classes-list-birthdays'],
    queryFn: async () => {
      const res = await api.get('/api/classes');
      return res.data?.data || res.data || [];
    },
    staleTime: 1000 * 60 * 10,
  });

  // Fetch birthday data (Real API)
  const {
    data: bdayResponse,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['student-birthdays', selectedClassId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedClassId) params.append('classId', selectedClassId);
      const res = await api.get(`/api/students/birthdays?${params.toString()}`);
      return res.data?.data || res.data;
    },
    staleTime: 1000 * 30,
  });

  const stats = bdayResponse?.stats || {
    todayCount: 0,
    tomorrowCount: 0,
    upcomingWeekCount: 0,
    monthCount: 0,
    totalRegistered: 0,
  };

  const todayList: StudentBirthday[] = bdayResponse?.today || [];
  const upcomingList: StudentBirthday[] = bdayResponse?.upcoming || [];
  const thisMonthList: StudentBirthday[] = bdayResponse?.thisMonth || [];
  const allList: StudentBirthday[] = bdayResponse?.all || [];

  // Handlers
  const handleOpenPosterModal = (student: StudentBirthday) => {
    setSelectedPosterStudent(student);
    setPosterUploadFile(null);
    setPosterUploadPreview(null);
    setActivePreviewTab(student.birthdayPosterUrl ? 'custom' : 'system');
  };

  const handleClosePosterModal = () => {
    setSelectedPosterStudent(null);
    setPosterUploadFile(null);
    setPosterUploadPreview(null);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (JPG or PNG)');
      return;
    }
    setPosterUploadFile(file);
    setPosterUploadPreview(URL.createObjectURL(file));
    setActivePreviewTab('custom');
  };

  const handleUploadCustomPoster = async (studentId: string) => {
    if (!posterUploadFile) {
      toast.error('Please select a poster image file first');
      return;
    }
    setIsUploadingPoster(true);
    const toastId = toast.loading('Uploading custom poster for Mobile App...');
    try {
      const formData = new FormData();
      formData.append('poster', posterUploadFile);
      const res = await api.post(`/api/students/${studentId}/birthday-poster`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const newPosterUrl = res.data?.data?.posterUrl;
      toast.success('Birthday poster saved for Mobile App popup!', { id: toastId });
      refetch();
      if (selectedPosterStudent?.id === studentId) {
        setSelectedPosterStudent((prev) => (prev ? { ...prev, birthdayPosterUrl: newPosterUrl } : null));
      }
      if (profileStudent?.id === studentId) {
        setProfileStudent((prev) => (prev ? { ...prev, birthdayPosterUrl: newPosterUrl } : null));
      }
      setPosterUploadFile(null);
      setPosterUploadPreview(null);
    } catch (err: any) {
      toast.error(`Upload Error: ${err?.response?.data?.message || 'Failed to upload birthday poster'}`, { id: toastId });
    } finally {
      setIsUploadingPoster(false);
    }
  };

  const executeDeleteCustomPoster = async (studentId: string) => {
    const toastId = toast.loading('Removing poster...');
    try {
      await api.delete(`/api/students/${studentId}/birthday-poster`);
      toast.success('Birthday poster removed successfully', { id: toastId });
      refetch();
      if (selectedPosterStudent?.id === studentId) {
        setSelectedPosterStudent((prev) => (prev ? { ...prev, birthdayPosterUrl: null } : null));
      }
      if (profileStudent?.id === studentId) {
        setProfileStudent((prev) => (prev ? { ...prev, birthdayPosterUrl: null } : null));
      }
      setPosterUploadFile(null);
      setPosterUploadPreview(null);
      setActivePreviewTab('system');
    } catch (err: any) {
      toast.error(`Delete Error: ${err?.response?.data?.message || 'Failed to remove poster'}`, { id: toastId });
    } finally {
      setConfirmDeleteStudentId(null);
    }
  };

  const handleDownloadDirectPoster = (student: StudentBirthday) => {
    if (!student.birthdayPosterUrl) {
      handleOpenPosterModal(student);
      return;
    }
    const url = getPhotoUrl(student.birthdayPosterUrl);
    const safeName = student.name.replace(/[^a-zA-Z0-9]/g, '_');
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName}_Birthday_Poster.jpg`;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Birthday poster download initiated');
  };

  const handleSaveSystemPosterToApp = async () => {
    if (!posterRef.current || !selectedPosterStudent) return;
    setIsUploadingPoster(true);
    const toastId = toast.loading('Rendering and saving 9:16 poster for Mobile App...');
    try {
      const dataUrl = await toPng(posterRef.current, { pixelRatio: 2.5, quality: 0.95, cacheBust: true });
      const res = await api.post(`/api/students/${selectedPosterStudent.id}/birthday-poster`, {
        posterBase64: dataUrl,
        mimeType: 'image/png',
      });
      const newPosterUrl = res.data?.data?.posterUrl;
      toast.success('System 9:16 poster set as active Mobile App popup!', { id: toastId });
      refetch();
      setSelectedPosterStudent((prev) => (prev ? { ...prev, birthdayPosterUrl: newPosterUrl } : null));
      if (profileStudent?.id === selectedPosterStudent.id) {
        setProfileStudent((prev) => (prev ? { ...prev, birthdayPosterUrl: newPosterUrl } : null));
      }
      setActivePreviewTab('custom');
    } catch {
      toast.error('Failed to set system poster. Please try again.', { id: toastId });
    } finally {
      setIsUploadingPoster(false);
    }
  };

  const handleDownloadPosterImage = async () => {
    if (!posterRef.current || !selectedPosterStudent) return;
    setIsDownloadingPoster(true);
    const toastId = toast.loading('Rendering HD 9:16 Birthday Poster (1080×1920)...');
    try {
      const dataUrl = await toPng(posterRef.current, { pixelRatio: 3, quality: 1.0, cacheBust: true });
      const safeName = selectedPosterStudent.name.replace(/[^a-zA-Z0-9]/g, '_');
      const link = document.createElement('a');
      link.download = `${safeName}_Birthday_Poster_9x16.png`;
      link.href = dataUrl;
      link.click();
      toast.success('HD 9:16 poster downloaded for WhatsApp Status!', { id: toastId });
    } catch {
      toast.error('Failed to capture poster image. Please try again.', { id: toastId });
    } finally {
      setIsDownloadingPoster(false);
    }
  };

  const handleSendWish = (student: StudentBirthday) => {
    const rawPhone = student.phone || student.fatherPhone || student.motherPhone || '';
    const cleanPhone = String(rawPhone).replace(/[^0-9]/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      toast.error(`Parent mobile number not found for ${student.name}`);
      return;
    }
    const formattedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const message = wishTemplate
      .replace(/{name}/g, student.name)
      .replace(/{class}/g, student.className)
      .replace(/{age}/g, String(student.ageTurning));
    window.open(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`, '_blank');
    setSentWishes((prev) => {
      const updated = { ...prev, [student.id]: true };
      sessionStorage.setItem('jy_sent_bday_wishes', JSON.stringify(updated));
      return updated;
    });
    toast.success(`WhatsApp opened for ${student.name}`);
  };

  const toggleSort = (key: DirectorySortKey) => {
    if (sortKey === key) setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  // Filtered Lists
  const filteredToday = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return todayList;
    return todayList.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q),
    );
  }, [todayList, searchQuery]);

  const filteredUpcoming = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return upcomingList.filter((s) => {
      if ((s.daysLeft || 0) > upcomingDaysFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
      );
    });
  }, [upcomingList, upcomingDaysFilter, searchQuery]);

  const monthCounts = useMemo(() => {
    const counts = new Array(12).fill(0) as number[];
    allList.forEach((s) => {
      if (s.birthMonth >= 1 && s.birthMonth <= 12) counts[s.birthMonth - 1] += 1;
    });
    return counts;
  }, [allList]);

  const monthlyChartData = useMemo(
    () =>
      MONTH_NAMES.map((name, idx) => ({
        month: name.slice(0, 3),
        fullName: name,
        monthNum: idx + 1,
        count: monthCounts[idx] || 0,
      })),
    [monthCounts],
  );

  const calendarDayMap = useMemo(() => {
    const map: Record<number, StudentBirthday[]> = {};
    allList.forEach((s) => {
      if (s.birthMonth === calendarMonth) {
        if (!map[s.birthDay]) map[s.birthDay] = [];
        map[s.birthDay].push(s);
      }
    });
    return map;
  }, [allList, calendarMonth]);

  const daysInSelectedMonth = useMemo(() => {
    if (calendarMonth === 2) return 29;
    return new Date(2025, calendarMonth, 0).getDate();
  }, [calendarMonth]);

  const filteredDirectory = useMemo(() => {
    const list = allList.filter((s) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const ok =
          s.name.toLowerCase().includes(q) ||
          s.rollNo.toLowerCase().includes(q) ||
          s.className.toLowerCase().includes(q);
        if (!ok) return false;
      }
      if (directoryMonth !== 'all' && s.birthMonth !== parseInt(directoryMonth, 10)) return false;
      if (directoryGender !== 'all' && s.gender?.toUpperCase() !== directoryGender.toUpperCase()) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortKey === 'className') cmp = a.className.localeCompare(b.className);
      else if (sortKey === 'ageTurning') cmp = a.ageTurning - b.ageTurning;
      else cmp = a.birthMonth * 100 + a.birthDay - (b.birthMonth * 100 + b.birthDay);
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [allList, searchQuery, directoryMonth, directoryGender, sortKey, sortDir]);

  const handleExportExcel = () => {
    if (filteredDirectory.length === 0) {
      toast.error('No students to export');
      return;
    }
    const data = filteredDirectory.map((s, idx) => ({
      'S.No': idx + 1,
      'Student Name': s.name,
      'Roll Number': s.rollNo,
      'Class & Section': s.className,
      'Date of Birth': s.dob ? new Date(s.dob).toLocaleDateString('en-IN') : 'N/A',
      'Birth Month': MONTH_NAMES[s.birthMonth - 1] || s.birthMonth,
      'Birth Day': s.birthDay,
      'Age (Turning)': s.ageTurning,
      Gender: s.gender,
      'Blood Group': s.bloodGroup || 'N/A',
      'Father Name': s.fatherName || 'N/A',
      'Mother Name': s.motherName || 'N/A',
      'Contact Number': s.phone || s.fatherPhone || s.motherPhone || 'N/A',
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Student_Birthdays');
    const safePrefix = brand.shortName.replace(/[^a-zA-Z0-9]+/g, '_');
    XLSX.writeFile(wb, `${safePrefix}_Student_Birthdays_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('Birthday directory exported to Excel!');
  };

  const handlePrintAssemblySheet = () => {
    const listToPrint = todayList.length > 0 ? todayList : thisMonthList.slice(0, 15);
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const todayStr = new Date().toLocaleDateString('en-IN', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
    const rows = listToPrint.map((s, idx) => `
      <tr>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${idx + 1}</td>
        <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">${s.name}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${s.className}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${s.rollNo}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${s.ageTurning} Years</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${s.fatherPhone || s.phone || '-'}</td>
      </tr>
    `).join('');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Morning Assembly Birthday Announcements - ${brand.shortName}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 25px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 15px; margin-bottom: 20px; }
            h1 { margin: 0; color: #4338ca; font-size: 22px; }
            h2 { margin: 6px 0; color: #db2777; font-size: 18px; }
            p { margin: 4px 0; color: #64748b; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }
            th { background-color: #f8fafc; border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
            .footer { margin-top: 60px; display: flex; justify-content: space-between; font-weight: bold; font-size: 13px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${brand.schoolName}</h1>
            <h2>Morning Assembly Birthday Announcements</h2>
            <p>Date: <strong>${todayStr}</strong> | Total Celebrating: <strong>${listToPrint.length} Students</strong></p>
          </div>
          <table>
            <thead>
              <tr>
                <th style="width: 50px; text-align: center;">#</th>
                <th>Student Name</th>
                <th style="text-align: center;">Class</th>
                <th style="text-align: center;">Roll No</th>
                <th style="text-align: center;">Turning Age</th>
                <th style="text-align: center;">Parent Contact</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <div class="footer">
            <div>Principal's Signature: __________________</div>
            <div>Assembly In-Charge: __________________</div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 500);
  };

  const layoutOptions: { value: BirthdayCardLayout; label: string; icon: React.ReactNode }[] = [
    { value: 'showcase', label: 'Studio', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { value: 'poster', label: 'Poster', icon: <ImageIcon className="w-3.5 h-3.5" /> },
    { value: 'split', label: 'Split', icon: <Columns2 className="w-3.5 h-3.5" /> },
    { value: 'royal', label: 'Royal', icon: <Crown className="w-3.5 h-3.5" /> },
  ];

  const activePosterThemeObj = POSTER_THEMES.find((t) => t.id === posterTheme) ?? POSTER_THEMES[0];
  const previewSampleName = todayList[0]?.name || upcomingList[0]?.name || 'Aarav Sharma';
  const previewSampleClass = todayList[0]?.className || upcomingList[0]?.className || 'Grade 6 - A';
  const previewSampleAge = String(todayList[0]?.ageTurning || upcomingList[0]?.ageTurning || 12);
  const upNextPreview = upcomingList.slice(0, 4);

  const jumpToMonthCalendar = (monthNum: number) => {
    setCalendarMonth(monthNum);
    setActiveTab('calendar');
  };

  return (
    <div className="ds-canvas flex flex-col h-full min-h-0 overflow-hidden">
      {/* ── 1. Standard Unified Navy PageHeader (Matches Sidebar & All ERP Pages!) ── */}
      <PageHeader
        title="Student Birthdays"
        icon={<Cake className="w-5 h-5 text-white" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Tooltip content="Print morning assembly announcement sheet" side="bottom">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrintAssemblySheet}
                className="bg-white text-slate-900 border-white hover:bg-indigo-50 hover:text-indigo-900 shadow-sm font-semibold"
              >
                <Printer className="w-3.5 h-3.5 text-indigo-600" />
                <span>Assembly List</span>
              </Button>
            </Tooltip>

            <Tooltip content="Customize WhatsApp birthday message" side="bottom">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsTemplateModalOpen(true)}
                className="bg-white/15 hover:bg-white/25 text-white border border-white/25 hover:text-white backdrop-blur-md"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Wish Template</span>
              </Button>
            </Tooltip>

            <Tooltip content="Refresh birthday records" side="bottom">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Refresh birthdays"
                disabled={isFetching}
                onClick={() => {
                  refetch();
                  toast.success('Birthdays refreshed');
                }}
                className="bg-white/15 hover:bg-white/25 text-white border border-white/25 hover:text-white backdrop-blur-md"
              >
                <RefreshCw className={cn('w-3.5 h-3.5', isFetching && 'animate-spin')} />
              </Button>
            </Tooltip>
          </div>
        }
      />

      {/* ── Scrollable Workspace Body ── */}
      <div className="relative flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-7 py-4 sm:py-5">
        {/* Subtle Dot Grid & Soft Ambient Glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-45 dark:opacity-20"
          style={{
            backgroundImage: 'radial-gradient(#cbd5e1 0.8px, transparent 0.8px)',
            backgroundSize: '20px 20px',
          }}
        />

        <div className="relative z-10 max-w-[1440px] mx-auto space-y-4">
          {/* ── 2. Five Rich Glossy Dimensional KPI Cards ── */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
          >
            <RichKpiCard
              label="Today"
              value={stats.todayCount}
              subtitle={stats.todayCount > 0 ? 'Celebrating now!' : 'No birthdays today'}
              icon={<PartyPopper className="w-5 h-5" />}
              iconGrad="from-rose-500 via-pink-500 to-fuchsia-600"
              iconShadow="shadow-[0_10px_22px_-6px_rgba(244,63,94,0.55)]"
              surfaceGrad="from-rose-50/85 via-white to-white dark:from-rose-950/30 dark:via-slate-900 dark:to-slate-900"
              topBar="from-rose-500 to-fuchsia-500"
              activeBorder="border-rose-400 dark:border-rose-500"
              activeRing="ring-rose-500/20"
              valueColor="text-rose-600 dark:text-rose-400"
              dotColor="bg-rose-500"
              isActive={activeTab === 'today'}
              onClick={() => setActiveTab('today')}
            />

            <RichKpiCard
              label="Tomorrow"
              value={stats.tomorrowCount}
              subtitle="Prepare posters ahead"
              icon={<Clock className="w-5 h-5" />}
              iconGrad="from-amber-400 via-orange-500 to-rose-500"
              iconShadow="shadow-[0_10px_22px_-6px_rgba(245,158,11,0.55)]"
              surfaceGrad="from-amber-50/85 via-white to-white dark:from-amber-950/30 dark:via-slate-900 dark:to-slate-900"
              topBar="from-amber-400 to-orange-500"
              activeBorder="border-amber-400 dark:border-amber-500"
              activeRing="ring-amber-500/20"
              valueColor="text-amber-600 dark:text-amber-400"
              dotColor="bg-amber-500"
              isActive={activeTab === 'upcoming' && upcomingDaysFilter === 1}
              onClick={() => {
                setActiveTab('upcoming');
                setUpcomingDaysFilter(1);
              }}
            />

            <RichKpiCard
              label="This Week"
              value={stats.upcomingWeekCount}
              subtitle="Next 7 days"
              icon={<Calendar className="w-5 h-5" />}
              iconGrad="from-indigo-500 via-violet-500 to-purple-600"
              iconShadow="shadow-[0_10px_22px_-6px_rgba(99,102,241,0.55)]"
              surfaceGrad="from-indigo-50/85 via-white to-white dark:from-indigo-950/30 dark:via-slate-900 dark:to-slate-900"
              topBar="from-indigo-500 to-purple-500"
              activeBorder="border-indigo-400 dark:border-indigo-500"
              activeRing="ring-indigo-500/20"
              valueColor="text-indigo-600 dark:text-indigo-400"
              dotColor="bg-indigo-500"
              isActive={activeTab === 'upcoming' && upcomingDaysFilter !== 1}
              onClick={() => {
                setActiveTab('upcoming');
                if (upcomingDaysFilter === 1) setUpcomingDaysFilter(7);
              }}
            />

            <RichKpiCard
              label={MONTH_NAMES[currentMonthIdx - 1]}
              value={stats.monthCount}
              subtitle="Monthly calendar"
              icon={<Gift className="w-5 h-5" />}
              iconGrad="from-sky-400 via-blue-500 to-indigo-600"
              iconShadow="shadow-[0_10px_22px_-6px_rgba(14,165,233,0.55)]"
              surfaceGrad="from-sky-50/85 via-white to-white dark:from-sky-950/30 dark:via-slate-900 dark:to-slate-900"
              topBar="from-sky-400 to-indigo-500"
              activeBorder="border-sky-400 dark:border-sky-500"
              activeRing="ring-sky-500/20"
              valueColor="text-sky-600 dark:text-sky-400"
              dotColor="bg-sky-500"
              isActive={activeTab === 'calendar'}
              onClick={() => setActiveTab('calendar')}
            />

            <RichKpiCard
              label="All Students"
              value={stats.totalRegistered}
              subtitle="Full directory & Excel"
              icon={<Users className="w-5 h-5" />}
              iconGrad="from-emerald-400 via-teal-500 to-cyan-600"
              iconShadow="shadow-[0_10px_22px_-6px_rgba(16,185,129,0.55)]"
              surfaceGrad="from-emerald-50/85 via-white to-white dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-900"
              topBar="from-emerald-400 to-teal-500"
              activeBorder="border-emerald-400 dark:border-emerald-500"
              activeRing="ring-emerald-500/20"
              valueColor="text-emerald-600 dark:text-emerald-400"
              dotColor="bg-emerald-500"
              isActive={activeTab === 'directory'}
              onClick={() => setActiveTab('directory')}
              className="col-span-2 sm:col-span-1"
            />
          </motion.div>

          {/* ── 3. Sleek Unified Toolbar ── */}
          <Card className="p-3 sm:px-4 shadow-[0_8px_28px_-16px_rgba(15,23,42,0.16)] bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm flex flex-col gap-2.5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
              <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as BirthdayTab)}
                layoutId="bday-primary-tabs"
                items={[
                  { value: 'today', label: 'Today', count: filteredToday.length },
                  { value: 'upcoming', label: 'Upcoming', count: filteredUpcoming.length },
                  {
                    value: 'calendar',
                    label: 'Calendar',
                    count: Object.values(calendarDayMap).reduce((sum, arr) => sum + arr.length, 0),
                  },
                  { value: 'directory', label: 'Directory', count: filteredDirectory.length },
                ]}
              />

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                {activeTab !== 'calendar' && (
                  <SearchInput
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onClear={() => setSearchQuery('')}
                    placeholder="Search student or roll no..."
                    className="sm:w-60"
                  />
                )}

                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="h-9 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] px-3 text-xs font-semibold text-[var(--ds-fg)] shadow-xs outline-none focus:border-[var(--ds-primary)] focus:ring-2 focus:ring-[var(--ds-ring)] cursor-pointer sm:min-w-[155px]"
                >
                  <option value="">All Classes</option>
                  {(classesData || []).map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.section ? `(${c.section})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(activeTab === 'upcoming' || (activeTab === 'today' && filteredToday.length >= 3)) && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {activeTab === 'upcoming' ? (
                  <Tabs
                    value={String(upcomingDaysFilter)}
                    onValueChange={(v) => setUpcomingDaysFilter(Number(v))}
                    layoutId="bday-days-tabs"
                    items={[
                      { value: '1', label: 'Tomorrow' },
                      { value: '7', label: '7 Days' },
                      { value: '14', label: '14 Days' },
                      { value: '30', label: '30 Days' },
                    ]}
                  />
                ) : (
                  <span className="text-xs font-medium text-slate-500">
                    Click any card for parent info, poster status, or quick actions.
                  </span>
                )}

                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <LayoutGrid className="w-3.5 h-3.5" />
                    Card Style
                  </span>
                  <Tabs
                    value={cardLayout}
                    onValueChange={(v) => handleChangeCardLayout(v as BirthdayCardLayout)}
                    layoutId="bday-layout-tabs"
                    items={layoutOptions}
                  />
                </div>
              </div>
            )}
          </Card>

          {/* ── 4. Active Content Stage ── */}
          {isError ? (
            <Card className="p-8">
              <EmptyState
                icon={<Cake className="w-5 h-5 text-rose-500" />}
                title="Unable to load birthday records"
                description="There was a problem fetching student birthdays from the server. Please try again."
                action={
                  <Button variant="primary" size="sm" onClick={() => refetch()}>
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry
                  </Button>
                }
              />
            </Card>
          ) : isLoading ? (
            activeTab === 'directory' ? (
              <SkeletonTable rows={6} cols={6} />
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <SkeletonCard className="xl:col-span-7 h-72" />
                <SkeletonCard className="xl:col-span-5 h-72" />
              </div>
            )
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              {/* ── TODAY BENTO SPOTLIGHT (Zero Empty Space!) ── */}
              {activeTab === 'today' && filteredToday.length <= 2 && (
                <motion.div
                  key="today-spotlight-bento"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: EASE_OUT }}
                  className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start"
                >
                  {/* Left: Hero Celebration Spotlight */}
                  <div className="xl:col-span-7 space-y-4">
                    {filteredToday.length === 0 ? (
                      <Card className="relative overflow-hidden border-rose-200/70 bg-gradient-to-br from-rose-50/70 via-white to-indigo-50/60 dark:from-rose-950/25 dark:via-slate-900 dark:to-indigo-950/25 p-8 sm:p-10 text-center">
                        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-500 via-pink-500 to-violet-600 text-white shadow-[0_14px_30px_-8px_rgba(225,29,72,0.5)] flex items-center justify-center mb-4">
                          <Cake className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                          No Birthdays Today
                        </h3>
                        <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                          {stats.tomorrowCount > 0
                            ? `${stats.tomorrowCount} student${stats.tomorrowCount === 1 ? ' is' : 's are'} celebrating tomorrow! Jump ahead to design posters and prepare wishes.`
                            : 'Check upcoming celebrations on the right or explore the monthly birthday chart.'}
                        </p>
                        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                          {stats.tomorrowCount > 0 && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setActiveTab('upcoming');
                                setUpcomingDaysFilter(1);
                              }}
                              className="bg-gradient-to-r from-rose-500 to-violet-600 hover:opacity-95"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              View Tomorrow ({stats.tomorrowCount})
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setActiveTab('upcoming');
                              setUpcomingDaysFilter(30);
                            }}
                          >
                            Upcoming 30 Days
                          </Button>
                        </div>
                      </Card>
                    ) : (
                      filteredToday.map((student, idx) => (
                        <HeroSpotlightCard
                          key={student.id}
                          student={student}
                          index={idx}
                          schoolName={brand.schoolName}
                          isWishSent={Boolean(sentWishes[student.id])}
                          onSelectStudent={(s) => setProfileStudent(s)}
                          onSendWish={handleSendWish}
                          onOpenPoster={handleOpenPosterModal}
                          onDownloadPoster={handleDownloadDirectPoster}
                        />
                      ))
                    )}

                    {/* Quick Yearly Birthday Chart under Hero for rich balance */}
                    <Card className="p-4 sm:p-5 bg-white/95 dark:bg-slate-900 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.18)]">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/30 flex items-center justify-center">
                            <BarChart3 className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                              Monthly Birthday Overview
                            </h4>
                            <p className="text-[11px] text-slate-500">
                              Click any month bar to view its calendar roster
                            </p>
                          </div>
                        </div>
                        <Badge variant="primary" className="ds-tabular">
                          {stats.totalRegistered} total
                        </Badge>
                      </div>

                      <div className="h-[170px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={monthlyChartData} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
                            <XAxis
                              dataKey="month"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }}
                            />
                            <RechartsTooltip
                              cursor={{ fill: 'rgba(99, 102, 241, 0.08)', radius: 8 }}
                              contentStyle={{
                                borderRadius: '12px',
                                border: '1px solid #e2e8f0',
                                boxShadow: '0 10px 25px -10px rgba(15,23,42,0.18)',
                                fontSize: '12px',
                                fontWeight: 600,
                              }}
                              formatter={(value) => [`${value ?? 0} students`, 'Birthdays']}
                              labelFormatter={(label) => {
                                const found = monthlyChartData.find((m) => m.month === label);
                                return found ? found.fullName : String(label);
                              }}
                            />
                            <Bar
                              dataKey="count"
                              radius={[7, 7, 2, 2]}
                              className="cursor-pointer"
                              onClick={(_bar, idx) => {
                                const item = monthlyChartData[idx];
                                if (item) jumpToMonthCalendar(item.monthNum);
                              }}
                            >
                              {monthlyChartData.map((entry) => (
                                <Cell
                                  key={entry.month}
                                  fill={
                                    entry.monthNum === currentMonthIdx
                                      ? '#e11d48'
                                      : entry.count >= Math.max(...monthCounts, 1) * 0.75
                                        ? '#4f46e5'
                                        : '#a5b4fc'
                                  }
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>
                  </div>

                  {/* Right: Live Coming Up Next Rail */}
                  <div className="xl:col-span-5 space-y-4">
                    <Card className="overflow-hidden bg-white/95 dark:bg-slate-900 shadow-[0_14px_34px_-18px_rgba(15,23,42,0.2)]">
                      <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-indigo-50/75 via-violet-50/40 to-white dark:from-indigo-950/30 dark:to-slate-900 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-amber-500/30 flex items-center justify-center">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                              Coming Up Next
                            </h4>
                            <p className="text-[11px] text-slate-500">
                              Prepare posters & wishes in advance
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('upcoming');
                            setUpcomingDaysFilter(30);
                          }}
                          className="text-xs font-bold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          View all
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="p-3.5 space-y-2.5">
                        {upNextPreview.length === 0 ? (
                          <EmptyState
                            compact
                            icon={<Calendar className="w-5 h-5" />}
                            title="No upcoming birthdays"
                            description="Upcoming birthdays will appear here automatically."
                          />
                        ) : (
                          upNextPreview.map((st, idx) => (
                            <div
                              key={st.id}
                              onClick={() => setProfileStudent(st)}
                              className="group p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-indigo-200 dark:hover:border-indigo-500/40 hover:shadow-[0_6px_18px_-8px_rgba(79,70,229,0.2)] transition-all flex items-center justify-between gap-3 cursor-pointer"
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <StudentAvatar photoUrl={st.photoUrl} name={st.name} sizeClass="w-11 h-11 rounded-2xl" />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate uppercase">
                                    {st.name}
                                  </p>
                                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                    <span className="text-[10.5px] font-semibold text-indigo-600 dark:text-indigo-300">
                                      {st.className}
                                    </span>
                                    <span className="text-slate-300">·</span>
                                    <span className="text-[10.5px] font-medium text-slate-500 ds-tabular">
                                      {String(st.birthDay).padStart(2, '0')} {MONTH_NAMES[st.birthMonth - 1]?.slice(0, 3)}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <Badge
                                  variant={st.daysLeft === 1 ? 'warning' : idx === 0 ? 'primary' : 'default'}
                                  className="ds-tabular font-bold"
                                >
                                  {st.daysLeft === 1 ? 'Tomorrow' : `In ${st.daysLeft ?? 0}d`}
                                </Badge>
                                <Tooltip content="Design or manage poster">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenPosterModal(st);
                                    }}
                                    className="w-8 h-8 rounded-xl bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white dark:bg-indigo-500/15 dark:text-indigo-300 transition-colors flex items-center justify-center cursor-pointer"
                                  >
                                    <ImagePlus className="w-3.5 h-3.5" />
                                  </button>
                                </Tooltip>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </Card>

                    {/* Quick Studio Tips / Actions Card */}
                    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0E2666] via-[#172554] to-[#312E81] p-5 text-white shadow-[0_16px_36px_-14px_rgba(14,38,102,0.55)]">
                      <div
                        aria-hidden
                        className="pointer-events-none absolute -right-8 -top-8 w-32 h-32 rounded-full bg-pink-500/25 blur-2xl"
                      />
                      <div className="relative z-10 flex items-start justify-between gap-3">
                        <div>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                            <Palette className="w-3 h-3" />
                            Mobile App Sync
                          </span>
                          <h4 className="mt-1 text-base font-extrabold leading-snug">
                            Automated Birthday Popups
                          </h4>
                          <p className="mt-1 text-xs text-blue-100/85 leading-relaxed">
                            Design or upload a 9:16 poster once — it automatically pops up on the student's mobile app on their birthday.
                          </p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                          <Gift className="w-5 h-5 text-amber-300" />
                        </div>
                      </div>
                      <div className="relative z-10 mt-4 flex items-center gap-2 flex-wrap">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setIsTemplateModalOpen(true)}
                          className="bg-white text-slate-900 border-white hover:bg-indigo-50 font-semibold"
                        >
                          <Settings2 className="w-3.5 h-3.5 text-indigo-600" />
                          Edit Wish Template
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleExportExcel}
                          className="bg-white/15 text-white border border-white/25 hover:bg-white/25 hover:text-white"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Export Excel
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ── TODAY (3+ items) & UPCOMING 4-LAYOUT GRID ── */}
              {((activeTab === 'today' && filteredToday.length >= 3) || activeTab === 'upcoming') && (
                <motion.div
                  key={`${activeTab}-${upcomingDaysFilter}-${cardLayout}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                >
                  {(() => {
                    const activeList = activeTab === 'today' ? filteredToday : filteredUpcoming;
                    const totalItems = activeList.length;
                    const perPage = 4;
                    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
                    const safePage = Math.min(cardsPage, totalPages);
                    const visibleStudents = showAllCards
                      ? activeList
                      : activeList.slice((safePage - 1) * perPage, safePage * perPage);

                    if (totalItems === 0) {
                      return (
                        <Card className="p-6">
                          <EmptyState
                            icon={<Cake className="w-6 h-6 text-rose-500" />}
                            title={`No birthdays ${upcomingDaysFilter === 1 ? 'tomorrow' : `in the next ${upcomingDaysFilter} days`}`}
                            description="Try expanding the range to 14 or 30 days, or clear your active class and search filters."
                            action={
                              <>
                                <Button variant="primary" size="sm" onClick={() => setUpcomingDaysFilter(30)}>
                                  Show Next 30 Days
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </Button>
                                {(searchQuery || selectedClassId) && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      setSearchQuery('');
                                      setSelectedClassId('');
                                    }}
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    Clear Filters
                                  </Button>
                                )}
                              </>
                            }
                          />
                        </Card>
                      );
                    }

                    return (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                          {visibleStudents.map((student, idx) => (
                            <motion.div
                              key={student.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                duration: 0.22,
                                delay: Math.min(idx * 0.035, 0.24),
                                ease: EASE_OUT,
                              }}
                              className="h-full"
                            >
                              <BirthdayCard
                                student={student}
                                index={(safePage - 1) * perPage + idx}
                                layout={cardLayout}
                                isTodayCard={activeTab === 'today'}
                                isWishSent={Boolean(sentWishes[student.id])}
                                onSelectStudent={(s) => setProfileStudent(s)}
                                onSendWish={handleSendWish}
                                onOpenPoster={handleOpenPosterModal}
                                onDownloadPoster={handleDownloadDirectPoster}
                              />
                            </motion.div>
                          ))}
                        </div>

                        {totalItems > perPage && (
                          <Card className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs text-[var(--ds-fg-muted)] ds-tabular">
                              Showing{' '}
                              <span className="font-bold text-[var(--ds-fg)]">
                                {showAllCards
                                  ? `1–${totalItems}`
                                  : `${(safePage - 1) * perPage + 1}–${Math.min(safePage * perPage, totalItems)}`}
                              </span>{' '}
                              of <span className="font-bold text-indigo-700 dark:text-indigo-300">{totalItems}</span> students
                            </p>

                            <div className="flex items-center gap-1.5 flex-wrap">
                              {!showAllCards && (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={safePage <= 1}
                                    onClick={() => setCardsPage((p) => Math.max(1, p - 1))}
                                  >
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                    Prev
                                  </Button>
                                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                                    <button
                                      key={pageNum}
                                      type="button"
                                      onClick={() => setCardsPage(pageNum)}
                                      className={cn(
                                        'w-8 h-8 rounded-lg text-xs font-bold ds-tabular transition-all cursor-pointer',
                                        pageNum === safePage
                                          ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                                          : 'border border-[var(--ds-border)] bg-[var(--ds-surface)] text-[var(--ds-fg-muted)] hover:bg-indigo-50',
                                      )}
                                    >
                                      {pageNum}
                                    </button>
                                  ))}
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={safePage >= totalPages}
                                    onClick={() => setCardsPage((p) => Math.min(totalPages, p + 1))}
                                  >
                                    Next
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  </Button>
                                </>
                              )}

                              <Button
                                variant={showAllCards ? 'primary' : 'secondary'}
                                size="sm"
                                onClick={() => {
                                  setShowAllCards((v) => !v);
                                  setCardsPage(1);
                                }}
                              >
                                {showAllCards ? '4 Per Page' : `Show All (${totalItems})`}
                              </Button>
                            </div>
                          </Card>
                        )}
                      </div>
                    );
                  })()}
                </motion.div>
              )}

              {/* ── CALENDAR VIEW + REAL RECHARTS OVERVIEW ── */}
              {activeTab === 'calendar' && (
                <motion.div
                  key={`calendar-${calendarMonth}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="space-y-4"
                >
                  {/* Month Pill Strip */}
                  <Card className="p-2 flex items-center gap-1 overflow-x-auto bg-white/95 dark:bg-slate-900">
                    {MONTH_NAMES.map((mName, idx) => {
                      const mNum = idx + 1;
                      const isSelected = calendarMonth === mNum;
                      const count = monthCounts[idx];
                      return (
                        <button
                          key={mName}
                          type="button"
                          onClick={() => setCalendarMonth(mNum)}
                          className={cn(
                            'relative px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5',
                            isSelected ? 'text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900',
                          )}
                        >
                          {isSelected && (
                            <motion.span
                              layoutId="bday-month-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                              className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 shadow-sm"
                            />
                          )}
                          <span className="relative z-10">{mName.slice(0, 3)}</span>
                          <span
                            className={cn(
                              'relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold ds-tabular',
                              isSelected
                                ? 'bg-white/25 text-white'
                                : count > 0
                                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                                  : 'bg-slate-100 text-slate-400',
                            )}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </Card>

                  <Card className="p-4 sm:p-5 bg-white/95 dark:bg-slate-900 shadow-[0_14px_34px_-18px_rgba(15,23,42,0.18)]">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-violet-600 text-white shadow-sm flex items-center justify-center">
                          <CalendarDays className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                            {MONTH_NAMES[calendarMonth - 1]} Birthday Roster
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            Click any highlighted date to open the celebration drawer
                          </p>
                        </div>
                      </div>
                      <Badge variant="primary" className="ds-tabular font-bold">
                        {Object.values(calendarDayMap).reduce((sum, arr) => sum + arr.length, 0)} birthdays
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
                      {Array.from({ length: daysInSelectedMonth }, (_, i) => i + 1).map((day) => {
                        const studentsOnDay = calendarDayMap[day] || [];
                        const hasBirthdays = studentsOnDay.length > 0;
                        const isTodayDate = calendarMonth === currentMonthIdx && day === currentDay;

                        return (
                          <button
                            key={day}
                            type="button"
                            disabled={!hasBirthdays}
                            onClick={() => {
                              if (hasBirthdays) {
                                setSelectedDateDetails({ day, month: calendarMonth, students: studentsOnDay });
                              }
                            }}
                            className={cn(
                              'min-h-[96px] rounded-2xl p-2.5 text-left transition-all flex flex-col justify-between border',
                              hasBirthdays
                                ? 'bg-gradient-to-br from-rose-50 via-white to-violet-50/80 dark:from-rose-950/30 dark:via-slate-900 dark:to-indigo-950/30 border-rose-200/90 dark:border-rose-500/40 hover:shadow-md hover:-translate-y-0.5 cursor-pointer'
                                : 'bg-slate-50/70 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800 cursor-default',
                              isTodayDate && 'ring-2 ring-indigo-500 border-indigo-500',
                            )}
                          >
                            <div className="flex items-center justify-between gap-1 w-full">
                              <span
                                className={cn(
                                  'text-xs font-extrabold ds-tabular',
                                  isTodayDate
                                    ? 'rounded-md bg-indigo-600 px-1.5 py-0.5 text-white'
                                    : hasBirthdays
                                      ? 'text-rose-600 dark:text-rose-300'
                                      : 'text-slate-400',
                                )}
                              >
                                {day}
                              </span>
                              {hasBirthdays && (
                                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-gradient-to-r from-rose-500 to-violet-600 text-white text-[10px] font-bold flex items-center justify-center ds-tabular shadow-xs">
                                  {studentsOnDay.length}
                                </span>
                              )}
                            </div>

                            {hasBirthdays ? (
                              <div className="mt-2 space-y-1 w-full">
                                {studentsOnDay.slice(0, 2).map((s) => (
                                  <p
                                    key={s.id}
                                    className="text-[10.5px] font-bold text-slate-800 dark:text-slate-200 bg-white/90 dark:bg-slate-800 border border-rose-100 dark:border-slate-700 rounded-md px-1.5 py-0.5 truncate"
                                  >
                                    {s.name.split(' ')[0]}
                                  </p>
                                ))}
                                {studentsOnDay.length > 2 && (
                                  <p className="text-[10px] font-bold text-violet-700 dark:text-violet-300 pl-0.5">
                                    +{studentsOnDay.length - 2} more
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-300 dark:text-slate-600">—</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </Card>
                </motion.div>
              )}

              {/* ── PRO DIRECTORY VIEW ── */}
              {activeTab === 'directory' && (
                <motion.div
                  key="directory"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                >
                  <Card className="overflow-hidden bg-white/95 dark:bg-slate-900 shadow-[0_14px_34px_-18px_rgba(15,23,42,0.18)]">
                    <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={directoryMonth}
                          onChange={(e) => setDirectoryMonth(e.target.value)}
                          className="h-9 rounded-xl border border-[var(--ds-border)] bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-[var(--ds-fg)] outline-none focus:border-[var(--ds-primary)] cursor-pointer"
                        >
                          <option value="all">All Months</option>
                          {MONTH_NAMES.map((m, idx) => (
                            <option key={m} value={idx + 1}>
                              {m}
                            </option>
                          ))}
                        </select>

                        <select
                          value={directoryGender}
                          onChange={(e) => setDirectoryGender(e.target.value)}
                          className="h-9 rounded-xl border border-[var(--ds-border)] bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-[var(--ds-fg)] outline-none focus:border-[var(--ds-primary)] cursor-pointer"
                        >
                          <option value="all">All Genders</option>
                          <option value="MALE">Boys Only</option>
                          <option value="FEMALE">Girls Only</option>
                        </select>
                      </div>

                      <Button
                        variant="primary"
                        size="sm"
                        onClick={handleExportExcel}
                        className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 shadow-sm shadow-emerald-600/20"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export Excel
                      </Button>
                    </div>

                    {/* Mobile Cards */}
                    <CardContent className="pt-4 md:hidden">
                      {filteredDirectory.length === 0 ? (
                        <EmptyState
                          compact
                          icon={<Users className="w-5 h-5" />}
                          title="No matching students"
                          description="Adjust your month, gender, or search filters."
                        />
                      ) : (
                        <div className="space-y-2.5">
                          {filteredDirectory.map((student) => (
                            <div
                              key={student.id}
                              onClick={() => setProfileStudent(student)}
                              className="p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2.5 cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <StudentAvatar photoUrl={student.photoUrl} name={student.name} sizeClass="w-10 h-10 rounded-full" />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-[var(--ds-fg)] truncate">{student.name}</p>
                                  <p className="text-[11px] text-[var(--ds-fg-muted)] ds-tabular truncate">
                                    {student.className} · {MONTH_NAMES[student.birthMonth - 1]?.slice(0, 3)} {student.birthDay}, {student.birthYear}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSendWish(student);
                                  }}
                                  className="text-emerald-600"
                                >
                                  <MessageCircle className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenPosterModal(student);
                                  }}
                                  className="text-indigo-600"
                                >
                                  <ImagePlus className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>

                    {/* Desktop Crisp Table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-indigo-50/75 dark:bg-indigo-950/35 border-b border-indigo-100 dark:border-indigo-900/60 text-[11px] font-bold uppercase tracking-wider text-indigo-950 dark:text-indigo-200">
                            <th className="py-3.5 px-5">
                              <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-indigo-600 cursor-pointer">
                                Student
                                <ArrowUpDown className="w-3 h-3" />
                              </button>
                            </th>
                            <th className="py-3.5 px-3">
                              <button type="button" onClick={() => toggleSort('className')} className="inline-flex items-center gap-1 hover:text-indigo-600 cursor-pointer">
                                Class
                                <ArrowUpDown className="w-3 h-3" />
                              </button>
                            </th>
                            <th className="py-3.5 px-3">Roll No</th>
                            <th className="py-3.5 px-3">
                              <button type="button" onClick={() => toggleSort('dob')} className="inline-flex items-center gap-1 hover:text-indigo-600 cursor-pointer">
                                Date of Birth
                                <ArrowUpDown className="w-3 h-3" />
                              </button>
                            </th>
                            <th className="py-3.5 px-3">
                              <button type="button" onClick={() => toggleSort('ageTurning')} className="inline-flex items-center gap-1 hover:text-indigo-600 cursor-pointer">
                                Age
                                <ArrowUpDown className="w-3 h-3" />
                              </button>
                            </th>
                            <th className="py-3.5 px-3">Poster</th>
                            <th className="py-3.5 px-3">Contact</th>
                            <th className="py-3.5 px-5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[13px]">
                          {filteredDirectory.length === 0 ? (
                            <tr>
                              <td colSpan={8} className="p-8">
                                <EmptyState
                                  compact
                                  icon={<Users className="w-5 h-5" />}
                                  title="No students match your filters"
                                  description="Try clearing the search query or selecting All Months."
                                />
                              </td>
                            </tr>
                          ) : (
                            filteredDirectory.map((student) => (
                              <tr
                                key={student.id}
                                onClick={() => setProfileStudent(student)}
                                className="hover:bg-indigo-50/40 dark:hover:bg-indigo-950/25 transition-colors cursor-pointer"
                              >
                                <td className="py-3 px-5">
                                  <div className="flex items-center gap-2.5">
                                    <StudentAvatar photoUrl={student.photoUrl} name={student.name} sizeClass="w-8 h-8 rounded-full" />
                                    <div className="min-w-0">
                                      <p className="font-bold text-slate-900 dark:text-white truncate">{student.name}</p>
                                      <p className="text-[11px] text-slate-500">{student.gender || 'Student'}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 px-3 font-semibold text-slate-700 dark:text-slate-300">{student.className}</td>
                                <td className="py-3 px-3 font-semibold text-indigo-600 dark:text-indigo-400 ds-tabular">{student.rollNo}</td>
                                <td className="py-3 px-3 font-medium text-slate-700 dark:text-slate-300 ds-tabular">
                                  {MONTH_NAMES[student.birthMonth - 1]?.slice(0, 3)} {student.birthDay}, {student.birthYear}
                                </td>
                                <td className="py-3 px-3">
                                  <Badge variant="destructive" className="ds-tabular font-bold">
                                    {student.ageTurning} yrs
                                  </Badge>
                                </td>
                                <td className="py-3 px-3">
                                  {student.birthdayPosterUrl ? (
                                    <Badge variant="success" dot>
                                      Active
                                    </Badge>
                                  ) : (
                                    <Badge variant="default">None</Badge>
                                  )}
                                </td>
                                <td className="py-3 px-3 text-slate-600 dark:text-slate-400 ds-tabular">
                                  {student.phone || student.fatherPhone || student.motherPhone || '—'}
                                </td>
                                <td className="py-3 px-5">
                                  <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                                    <Tooltip content="Send WhatsApp wish">
                                      <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        onClick={() => handleSendWish(student)}
                                        className="text-emerald-600 hover:bg-emerald-50"
                                      >
                                        <MessageCircle className="w-3.5 h-3.5" />
                                      </Button>
                                    </Tooltip>
                                    {student.birthdayPosterUrl && (
                                      <Tooltip content="Download active HD poster">
                                        <Button
                                          variant="ghost"
                                          size="icon-sm"
                                          onClick={() => handleDownloadDirectPoster(student)}
                                        >
                                          <Download className="w-3.5 h-3.5" />
                                        </Button>
                                      </Tooltip>
                                    )}
                                    <Tooltip content={student.birthdayPosterUrl ? 'Manage poster' : 'Upload or design poster'}>
                                      <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        onClick={() => handleOpenPosterModal(student)}
                                        className="text-indigo-600"
                                      >
                                        {student.birthdayPosterUrl ? <Edit3 className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
                                      </Button>
                                    </Tooltip>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* ── DRAWER 1: Student Quick Profile Sheet ── */}
      <Sheet
        open={Boolean(profileStudent)}
        onOpenChange={(open) => {
          if (!open) setProfileStudent(null);
        }}
        title={profileStudent?.name}
        description={profileStudent ? `${profileStudent.className} · Roll No ${profileStudent.rollNo}` : undefined}
        footer={
          profileStudent ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSendWish(profileStudent)}
                className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {sentWishes[profileStudent.id] ? 'Send Again' : 'WhatsApp Wish'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const s = profileStudent;
                  setProfileStudent(null);
                  handleOpenPosterModal(s);
                }}
              >
                <Palette className="w-3.5 h-3.5" />
                Poster Studio
              </Button>
            </>
          ) : undefined
        }
      >
        {profileStudent && (
          <div className="space-y-4">
            <div className="rounded-2xl overflow-hidden border border-[var(--ds-border)]">
              <StudentPortrait photoUrl={profileStudent.photoUrl} name={profileStudent.name} paletteIndex={profileStudent.birthDay} className="w-full h-56" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-rose-200/70 bg-rose-50/50 dark:bg-rose-950/25 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600">Date of Birth</p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white ds-tabular">
                  {String(profileStudent.birthDay).padStart(2, '0')} {MONTH_NAMES[profileStudent.birthMonth - 1]?.slice(0, 3)} {profileStudent.birthYear}
                </p>
              </div>
              <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/50 dark:bg-indigo-950/25 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Turning Age</p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white ds-tabular">{profileStudent.ageTurning} Years</p>
              </div>
            </div>
            <div className="rounded-xl border border-[var(--ds-border)] divide-y divide-[var(--ds-border)] text-sm">
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-xs text-[var(--ds-fg-muted)] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> Father
                </span>
                <span className="text-xs font-semibold text-[var(--ds-fg)]">{profileStudent.fatherName || '—'}</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-xs text-[var(--ds-fg-muted)] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> Mother
                </span>
                <span className="text-xs font-semibold text-[var(--ds-fg)]">{profileStudent.motherName || '—'}</span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-xs text-[var(--ds-fg-muted)] flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" /> Parent Phone
                </span>
                <span className="text-xs font-bold text-[var(--ds-fg)] ds-tabular">
                  {profileStudent.phone || profileStudent.fatherPhone || profileStudent.motherPhone || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-xs text-[var(--ds-fg-muted)]">Mobile App Poster</span>
                {profileStudent.birthdayPosterUrl ? <Badge variant="success" dot>Active</Badge> : <Badge variant="default">Not Set</Badge>}
              </div>
            </div>
          </div>
        )}
      </Sheet>

      {/* ── DRAWER 2: Calendar Date Birthdays Sheet ── */}
      <Sheet
        open={Boolean(selectedDateDetails)}
        onOpenChange={(open) => {
          if (!open) setSelectedDateDetails(null);
        }}
        title={selectedDateDetails ? `${MONTH_NAMES[selectedDateDetails.month - 1]} ${selectedDateDetails.day} Birthdays` : undefined}
        description={
          selectedDateDetails
            ? `${selectedDateDetails.students.length} student${selectedDateDetails.students.length === 1 ? '' : 's'} celebrating on this day`
            : undefined
        }
      >
        {selectedDateDetails && (
          <div className="space-y-2.5">
            {selectedDateDetails.students.map((st) => (
              <div
                key={st.id}
                className="p-3 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] hover:bg-rose-50/40 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <StudentAvatar photoUrl={st.photoUrl} name={st.name} sizeClass="w-10 h-10 rounded-full" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--ds-fg)] truncate">{st.name}</p>
                    <p className="text-xs text-[var(--ds-fg-muted)] ds-tabular">
                      {st.className} · Turning {st.ageTurning}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Tooltip content="Send WhatsApp wish">
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() => handleSendWish(st)}
                      className="text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </Button>
                  </Tooltip>
                  <Tooltip content="Open Poster Studio">
                    <Button
                      variant="primary"
                      size="icon-sm"
                      onClick={() => {
                        setSelectedDateDetails(null);
                        handleOpenPosterModal(st);
                      }}
                    >
                      <Palette className="w-3.5 h-3.5" />
                    </Button>
                  </Tooltip>
                </div>
              </div>
            ))}
          </div>
        )}
      </Sheet>

      {/* ── MODAL 1: MASTER 9:16 BIRTHDAY POSTER STUDIO ── */}
      <Dialog
        open={Boolean(selectedPosterStudent)}
        onOpenChange={(open) => {
          if (!open) handleClosePosterModal();
        }}
        title="Birthday Poster Studio"
        description={
          selectedPosterStudent
            ? `${selectedPosterStudent.name} · ${selectedPosterStudent.className} (ID: ${selectedPosterStudent.rollNo})`
            : undefined
        }
        maxWidthClassName="max-w-[920px]"
        className="p-0"
        footer={
          selectedPosterStudent ? (
            <div className="flex items-center justify-between w-full gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSendWish(selectedPosterStudent)}
                className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Send Wish on WhatsApp
              </Button>
              <Button variant="secondary" size="sm" onClick={handleClosePosterModal}>
                Close
              </Button>
            </div>
          ) : undefined
        }
      >
        {selectedPosterStudent && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <div className="md:col-span-6 ds-dot-grid rounded-2xl border border-[var(--ds-border)] p-4 flex flex-col items-center gap-3">
              <Tabs
                value={activePreviewTab}
                onValueChange={(v) => setActivePreviewTab(v as 'custom' | 'system')}
                layoutId="bday-poster-mode-tabs"
                items={[
                  { value: 'custom', label: 'Custom Upload', icon: <Upload className="w-3.5 h-3.5" /> },
                  { value: 'system', label: '9:16 Canvas', icon: <Palette className="w-3.5 h-3.5" /> },
                ]}
              />

              <div className="flex items-center justify-center w-full py-1">
                {activePreviewTab === 'custom' ? (
                  posterUploadPreview || selectedPosterStudent.birthdayPosterUrl ? (
                    <div className="relative rounded-2xl overflow-hidden shadow-xl border border-[var(--ds-border)] max-h-[480px] w-[280px] bg-slate-950 flex items-center justify-center">
                      <img
                        src={posterUploadPreview || getPhotoUrl(selectedPosterStudent.birthdayPosterUrl)}
                        alt="Birthday Poster Preview"
                        className="w-full h-full object-contain max-h-[480px]"
                      />
                      <Badge variant="success" dot className="absolute top-2.5 left-2.5 bg-white/95 shadow-xs">
                        {posterUploadPreview ? 'Ready to Upload' : 'Active on App'}
                      </Badge>
                    </div>
                  ) : (
                    <div className="w-[280px] h-[420px] rounded-2xl border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center text-center p-6">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                        <ImagePlus className="w-6 h-6" />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">No Custom Poster Yet</h4>
                      <p className="text-xs text-slate-500 mt-1 max-w-[210px]">
                        Upload a designed Canva/Photoshop poster on the right, or switch to the 9:16 System Canvas.
                      </p>
                    </div>
                  )
                ) : (
                  <div
                    ref={posterRef}
                    className="w-[300px] h-[534px] rounded-2xl overflow-hidden relative shadow-xl flex flex-col justify-between text-slate-800 select-none shrink-0"
                    style={{ background: activePosterThemeObj.bg }}
                  >
                    <div className="pt-3 px-3 text-center relative z-10">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <div className="w-[46px] h-[46px] rounded-full bg-white p-0.5 shadow-sm border border-amber-300 overflow-hidden shrink-0">
                          <img src={brand.logoUrl || '/logo.png'} alt="School Logo" className="w-full h-full object-contain" />
                        </div>
                        <div className="flex-1 text-center px-1">
                          <h2 className="text-[12.5px] font-bold text-[#1E1B4B] tracking-tight leading-tight uppercase font-serif">
                            {brand.schoolName}
                          </h2>
                          {brand.city && (
                            <div className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-[#E11D48] text-white text-[8.5px] font-bold uppercase tracking-wider">
                              {brand.city.toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="w-[44px] h-[44px] rounded-xl bg-amber-50/90 border border-amber-200 flex flex-col items-center justify-center p-1 shrink-0">
                          <span className="text-base leading-none">🏫</span>
                          <span className="text-[7px] font-bold text-amber-800 uppercase leading-none mt-0.5">SCHOOL</span>
                        </div>
                      </div>

                      <div className="relative mt-2 mb-1">
                        <span className="absolute -top-2 left-4 text-xs">🦋</span>
                        <span className="absolute -top-1 right-5 text-xs">✨</span>
                        <span
                          className="block text-[27px] font-bold italic tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-[#DB2777] via-[#E11D48] to-[#EA580C] leading-none"
                          style={{ fontFamily: "'Brush Script MT', cursive, sans-serif" }}
                        >
                          Happy Birthday
                        </span>
                      </div>
                    </div>

                    <div className="px-3 flex items-center justify-between gap-2 my-auto relative z-10">
                      <div className="relative w-[132px] h-[168px] rounded-2xl overflow-hidden shadow-lg border-[3px] border-white bg-slate-100 shrink-0">
                        <img
                          src={getPhotoUrl(selectedPosterStudent.photoUrl) || '/logo.png'}
                          alt={selectedPosterStudent.name}
                          crossOrigin="anonymous"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = '/logo.png';
                          }}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col items-center text-center space-y-1.5">
                        <div className="w-full py-1.5 px-2 rounded-xl bg-gradient-to-r from-[#831843] via-[#9D174D] to-[#831843] text-white shadow-sm border border-amber-300">
                          <p className="text-[10px] font-bold uppercase tracking-wider truncate leading-tight">
                            {selectedPosterStudent.name}
                          </p>
                        </div>
                        <div className="w-full py-1 px-2 rounded-lg bg-[#15803D] text-white">
                          <p className="text-[9.5px] font-bold leading-tight">Class: {selectedPosterStudent.className}</p>
                        </div>
                        <div className="w-full p-1.5 rounded-xl bg-white/95 border border-pink-300 flex flex-col items-center">
                          <span className="text-sm leading-none">🎂</span>
                          <span className="text-[7.5px] font-bold text-slate-500 uppercase mt-0.5">Date of Birth</span>
                          <span className="text-[10px] font-bold text-[#E11D48] leading-tight ds-tabular">
                            {selectedPosterStudent.birthDay} {MONTH_NAMES[selectedPosterStudent.birthMonth - 1]?.slice(0, 3)} {selectedPosterStudent.birthYear}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="px-3 pb-3 text-center relative z-10 space-y-1.5">
                      <div className="px-2">
                        <p className="text-[9.5px] font-semibold text-[#1E293B] leading-tight">
                          May God bless you with good health, happiness and success in your life.
                        </p>
                        <p
                          className="text-[11px] font-bold text-[#DB2777] italic mt-0.5"
                          style={{ fontFamily: "'Brush Script MT', cursive, sans-serif" }}
                        >
                          Have a Wonderful Birthday!
                        </p>
                      </div>
                      <div className="flex items-center justify-between px-2 pt-0.5">
                        <span className="text-lg leading-none">💐</span>
                        <span className="text-xs">🎉 🌟 ✨</span>
                        <span className="text-lg leading-none">🎁</span>
                      </div>
                      <div className="w-full py-1.5 px-2 rounded-xl bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#1E3A8A] text-white border border-amber-300">
                        <p className="text-[7.5px] font-bold text-amber-300 uppercase tracking-wider leading-tight">Best Wishes from</p>
                        <p className="text-[8.5px] font-bold text-white uppercase tracking-wider leading-tight mt-0.5">
                          {brand.shortName} Management & Staff
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-6 space-y-4">
              <input
                ref={posterFileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/jpg, image/webp"
                onChange={handleFileSelect}
                className="hidden"
              />

              <div className="rounded-2xl border border-rose-200/70 bg-rose-50/40 dark:bg-rose-950/15 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shrink-0">
                      <Upload className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">Upload Custom Poster</h4>
                      <p className="text-[11px] text-slate-500">Canva, Photoshop, or Gallery (JPG/PNG)</p>
                    </div>
                  </div>
                  {selectedPosterStudent.birthdayPosterUrl && <Badge variant="success" dot>Active</Badge>}
                </div>

                {selectedPosterStudent.birthdayPosterUrl && !posterUploadFile && (
                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 p-3 space-y-2.5">
                    <p className="text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Active poster pops up automatically in the mobile app on their birthday.</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button variant="primary" size="sm" onClick={() => handleDownloadDirectPoster(selectedPosterStudent)}>
                        <Download className="w-3.5 h-3.5" /> Download
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => posterFileInputRef.current?.click()}>
                        <Edit3 className="w-3.5 h-3.5" /> Replace
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmDeleteStudentId(selectedPosterStudent.id)}
                        className="text-rose-600 border-rose-200 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </Button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => posterFileInputRef.current?.click()}
                  className="w-full rounded-xl border-2 border-dashed border-rose-300 hover:border-rose-500 bg-white dark:bg-slate-900 p-4 text-center cursor-pointer transition-colors"
                >
                  <ImagePlus className="w-6 h-6 text-rose-500 mx-auto mb-1" />
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {posterUploadFile ? posterUploadFile.name : 'Click to select a birthday poster'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 ds-tabular">
                    {posterUploadFile ? `${(posterUploadFile.size / 1024).toFixed(1)} KB selected` : 'JPG, PNG, or WebP (Recommended 9:16)'}
                  </p>
                </button>

                {posterUploadFile && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      loading={isUploadingPoster}
                      onClick={() => handleUploadCustomPoster(selectedPosterStudent.id)}
                      className="flex-1 bg-gradient-to-r from-rose-500 to-pink-600"
                    >
                      <Upload className="w-3.5 h-3.5" /> Upload & Set for App
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setPosterUploadFile(null);
                        setPosterUploadPreview(null);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-indigo-200/70 bg-indigo-50/40 dark:bg-indigo-950/15 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0">
                      <Palette className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">System 9:16 Generator</h4>
                      <p className="text-[11px] text-slate-500">School logo + student photo auto-layout</p>
                    </div>
                  </div>
                  <Badge variant="primary">5 Themes</Badge>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <Label className="mb-0">Template Theme</Label>
                    <span className="text-[11px] font-bold text-indigo-600 capitalize">{posterTheme}</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {POSTER_THEMES.map((th) => (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => {
                          setPosterTheme(th.id);
                          setActivePreviewTab('system');
                        }}
                        className={cn(
                          'h-9 rounded-lg bg-gradient-to-br border-2 transition-all flex items-center justify-center cursor-pointer',
                          th.swatch,
                          posterTheme === th.id ? 'border-indigo-600 ring-2 ring-indigo-500/25 scale-105' : 'border-white',
                        )}
                      >
                        <span className="text-[10px] font-bold text-slate-800">{th.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button variant="primary" size="sm" loading={isUploadingPoster} onClick={handleSaveSystemPosterToApp}>
                    <Sparkles className="w-3.5 h-3.5" /> Set as App Poster
                  </Button>
                  <Button variant="outline" size="sm" loading={isDownloadingPoster} onClick={handleDownloadPosterImage}>
                    <Download className="w-3.5 h-3.5" /> Download 9:16 HD
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Dialog>

      {/* ── MODAL 2: CONFIRM DELETE POSTER ── */}
      <ConfirmDialog
        open={Boolean(confirmDeleteStudentId)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteStudentId(null);
        }}
        title="Remove Birthday Poster?"
        description="This will remove the active birthday poster from the student profile and disable the mobile app birthday popup."
        confirmLabel="Remove Poster"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => {
          if (confirmDeleteStudentId) return executeDeleteCustomPoster(confirmDeleteStudentId);
        }}
      />

      {/* ── MODAL 3: WHATSAPP WISH TEMPLATE ── */}
      <Dialog
        open={isTemplateModalOpen}
        onOpenChange={setIsTemplateModalOpen}
        title="WhatsApp Wish Template"
        description="Personalize your birthday message using dynamic student variables."
        maxWidthClassName="max-w-lg"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setWishTemplate(defaultTemplate);
                localStorage.removeItem('jy_bday_wish_template');
                toast.success('Reset to default template');
              }}
            >
              Reset Default
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                localStorage.setItem('jy_bday_wish_template', wishTemplate);
                setIsTemplateModalOpen(false);
                toast.success('Wish message template saved!');
              }}
            >
              Save Template
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['{name}', '{class}', '{age}'] as const).map((token) => (
              <button
                key={token}
                type="button"
                onClick={() => setWishTemplate((prev) => `${prev}${token}`)}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
              >
                + {token}
              </button>
            ))}
          </div>
          <div>
            <Label htmlFor="bday-wish-template">Message Template</Label>
            <Textarea id="bday-wish-template" rows={6} value={wishTemplate} onChange={(e) => setWishTemplate(e.target.value)} />
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1">Live Preview</p>
            <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed max-h-32 overflow-y-auto">
              {wishTemplate
                .replace(/{name}/g, previewSampleName)
                .replace(/{class}/g, previewSampleClass)
                .replace(/{age}/g, previewSampleAge)}
            </p>
          </div>
        </div>
      </Dialog>
    </div>
  );
};

export default StudentBirthdayPage;
