import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { toPng } from 'html-to-image';
import api from '../../api/axios';
import { getSchoolBranding } from '../../config/branding';
import {
  Cake,
  Sparkles,
  Calendar,
  CalendarDays,
  Search,
  MessageCircle,
  Printer,
  Download,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  PartyPopper,
  Gift,
  Clock,
  User,
  Settings2,
  X,
  Palette,
  Upload,
  Trash2,
  Edit3,
  ImagePlus,
  CheckCircle,
  CheckCircle2,
  LayoutGrid,
  Columns2,
  Crown,
  Image as ImageIcon,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { PageHeader } from '../../components/UI/PageHeader';
import {
  Badge,
  Button,
  ConfirmDialog,
  SimpleTooltip,
  TooltipProvider,
} from '../../components/shadcn';
import { cn } from '../../lib/utils';
import { getPhotoUrl } from '../../utils/photo';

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

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

type BirthdayCardLayout = 'showcase' | 'poster' | 'split' | 'royal';

const CARD_PALETTES = [
  {
    header: 'from-[#F43F5E] via-[#EC4899] to-[#DB2777]',
    stageBg: 'from-[#FFF1F5] via-[#FFE4EE] to-[#FDF2F8]',
    border: 'border-pink-200/80',
    shadow: 'shadow-[0_10px_28px_-10px_rgba(236,72,153,0.18)] hover:shadow-[0_18px_36px_-10px_rgba(236,72,153,0.26)]',
    pillText: 'text-[#BE185D]',
    accentSoft: 'bg-[#FFF0F6] text-[#BE185D] border-pink-200/80',
    monogram: 'from-[#EC4899] to-[#BE185D]',
  },
  {
    header: 'from-[#6366F1] via-[#7C3AED] to-[#9333EA]',
    stageBg: 'from-[#EEF2FF] via-[#F3E8FF] to-[#F5F3FF]',
    border: 'border-indigo-200/80',
    shadow: 'shadow-[0_10px_28px_-10px_rgba(99,102,241,0.18)] hover:shadow-[0_18px_36px_-10px_rgba(99,102,241,0.26)]',
    pillText: 'text-[#4338CA]',
    accentSoft: 'bg-[#EEF2FF] text-[#4338CA] border-indigo-200/80',
    monogram: 'from-[#6366F1] to-[#7C3AED]',
  },
  {
    header: 'from-[#F97316] via-[#F59E0B] to-[#EA580C]',
    stageBg: 'from-[#FFFBEB] via-[#FEF3C7] to-[#FFF7ED]',
    border: 'border-amber-200/80',
    shadow: 'shadow-[0_10px_28px_-10px_rgba(245,158,11,0.18)] hover:shadow-[0_18px_36px_-10px_rgba(245,158,11,0.26)]',
    pillText: 'text-[#B45309]',
    accentSoft: 'bg-[#FFFBEB] text-[#B45309] border-amber-200/80',
    monogram: 'from-[#F59E0B] to-[#EA580C]',
  },
  {
    header: 'from-[#10B981] via-[#0D9488] to-[#0891B2]',
    stageBg: 'from-[#ECFDF5] via-[#CCFBF1] to-[#ECFEFF]',
    border: 'border-teal-200/80',
    shadow: 'shadow-[0_10px_28px_-10px_rgba(13,148,136,0.18)] hover:shadow-[0_18px_36px_-10px_rgba(13,148,136,0.26)]',
    pillText: 'text-[#0F766E]',
    accentSoft: 'bg-[#ECFDF5] text-[#0F766E] border-teal-200/80',
    monogram: 'from-[#10B981] to-[#0D9488]',
  },
] as const;

/* ── ESM-safe animated number (zero CJS / Rolldown issues) ── */
const AnimatedNumber: React.FC<{ value: number; duration?: number; className?: string }> = ({
  value,
  duration = 550,
  className,
}) => {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const target = Number.isFinite(value) ? value : 0;
    if (start === target) {
      setDisplay(target);
      return;
    }
    let rafId = 0;
    const startTime = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (target - start) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  return <span className={cn('tabular-nums', className)}>{display}</span>;
};

/* ── Spotlight KPI Filter Card (3D Glossy Squircle + Ambient Glow) ── */
interface KpiTileProps {
  label: string;
  value: number;
  icon: React.ReactElement;
  iconGrad: string;
  glowColor: string;
  accentBar: string;
  activeRing: string;
  activeBorder: string;
  dotColor: string;
  textColor: string;
  spotlightRgba: string;
  isActive: boolean;
  onClick: () => void;
  className?: string;
}

const SpotlightKpiTile: React.FC<KpiTileProps> = ({
  label,
  value,
  icon,
  iconGrad,
  glowColor,
  accentBar,
  activeRing,
  activeBorder,
  dotColor,
  textColor,
  spotlightRgba,
  isActive,
  onClick,
  className,
}) => {
  const [pos, setPos] = useState({ x: 0, y: 0, inside: false });

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, inside: true });
  };

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, inside: false }))}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.985 }}
      transition={{ duration: 0.18, ease: EASE_OUT }}
      className={cn(
        'group relative text-left overflow-hidden rounded-2xl bg-white/95 backdrop-blur-sm border px-3.5 py-3 sm:px-4 sm:py-3.5 transition-all duration-200 cursor-pointer flex items-center gap-3',
        isActive
          ? cn(activeBorder, 'ring-2', activeRing, 'shadow-[0_14px_30px_-10px_rgba(15,23,42,0.16)]')
          : 'border-slate-200/80 shadow-[0_4px_16px_-8px_rgba(15,23,42,0.10)] hover:border-slate-300/90 hover:shadow-[0_12px_24px_-10px_rgba(15,23,42,0.14)]',
        className
      )}
    >
      {/* Top gradient indicator bar */}
      <div
        aria-hidden
        className={cn(
          'absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r transition-opacity duration-200',
          accentBar,
          isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-65'
        )}
      />

      {/* Mouse-tracking radial spotlight glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.inside ? 1 : 0,
          background: `radial-gradient(200px circle at ${pos.x}px ${pos.y}px, ${spotlightRgba}, transparent 72%)`,
        }}
      />

      {/* 3D Glossy Squircle Icon */}
      <div className="relative shrink-0 z-10">
        <div
          aria-hidden
          className={cn(
            'absolute -inset-1 rounded-2xl blur-md transition-opacity duration-300',
            isActive ? 'opacity-65' : 'opacity-25 group-hover:opacity-55',
            glowColor
          )}
        />
        <div
          className={cn(
            'relative w-11 h-11 rounded-2xl bg-gradient-to-br text-white flex items-center justify-center ring-1 ring-inset ring-white/35 shadow-[0_8px_18px_-6px_rgba(15,23,42,0.32),inset_0_-2px_5px_rgba(0,0,0,0.16)] overflow-hidden transition-transform duration-300 ease-out group-hover:scale-105 group-hover:-rotate-2',
            iconGrad
          )}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 via-white/10 to-transparent"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-white/30"
          />
          {React.cloneElement(icon as React.ReactElement<any>, {
            className: 'relative z-10 w-5 h-5 drop-shadow-[0_2px_4px_rgba(15,23,42,0.28)]',
            strokeWidth: 2.1,
          })}
        </div>
      </div>

      {/* Label & Animated Count */}
      <div className="relative z-10 min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-slate-500 truncate">
            {label}
          </p>
          {isActive && (
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden>
              <span className={cn('animate-ping absolute inline-flex h-full w-full rounded-full opacity-75', dotColor)} />
              <span className={cn('relative inline-flex rounded-full h-2 w-2', dotColor)} />
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-1.5 mt-0.5">
          <AnimatedNumber
            value={value}
            className={cn(
              'text-[22px] sm:text-2xl font-black tracking-tight leading-none',
              isActive ? textColor : 'text-slate-900'
            )}
          />
        </div>
      </div>
    </motion.button>
  );
};

/* ── Full-Frame Uncropped Student Portrait ── */
const StudentFullPortrait: React.FC<{
  photoUrl?: string | null;
  name: string;
  paletteIndex: number;
  containerClass?: string;
}> = ({ photoUrl, name, paletteIndex, containerClass = 'w-full h-48' }) => {
  const [hasError, setHasError] = useState(false);
  const resolvedUrl = useMemo(() => getPhotoUrl(photoUrl), [photoUrl]);
  const palette = CARD_PALETTES[paletteIndex % CARD_PALETTES.length];
  const initial = useMemo(() => (name || 'S').trim().charAt(0).toUpperCase(), [name]);
  const canShowImage = Boolean(resolvedUrl && !hasError);

  return (
    <div className={cn('relative overflow-hidden bg-gradient-to-b flex items-center justify-center select-none', containerClass, palette.stageBg)}>
      {canShowImage ? (
        <>
          <img
            src={resolvedUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover blur-lg scale-125 opacity-30 pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-white/40 pointer-events-none" />
          <img
            src={resolvedUrl}
            alt={name}
            onError={() => setHasError(true)}
            className="relative z-10 w-full h-full object-contain p-1.5 drop-shadow-[0_6px_14px_rgba(15,23,42,0.16)] transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        </>
      ) : (
        <div className="relative z-10 flex flex-col items-center justify-center p-4 text-center">
          <div className="absolute top-3 left-4 text-xs opacity-60">✨</div>
          <div className="absolute top-4 right-5 text-sm opacity-60">🎂</div>
          <div className="absolute bottom-3 left-6 text-xs opacity-50">🎉</div>
          <div className="absolute bottom-4 right-4 text-xs opacity-50">🌟</div>
          <div className={cn('w-20 h-20 rounded-3xl bg-gradient-to-br flex items-center justify-center text-white text-3xl font-black shadow-lg ring-4 ring-white', palette.monogram)}>
            {initial}
          </div>
          <span className="mt-2.5 px-2.5 py-0.5 rounded-full bg-white/90 text-[9.5px] font-extrabold uppercase tracking-wider text-slate-600 shadow-xs border border-white">
            Birthday Star
          </span>
        </div>
      )}
    </div>
  );
};

/* ── Shared 4-Layout Birthday Celebration Card ── */
const BirthdayStudentCard: React.FC<{
  student: StudentBirthday;
  index: number;
  layout: BirthdayCardLayout;
  isTodayCard?: boolean;
  isWishSent: boolean;
  onSendWish: (student: StudentBirthday) => void;
  onOpenPoster: (student: StudentBirthday) => void;
  onDownloadPoster: (student: StudentBirthday) => void;
}> = ({
  student,
  index,
  layout,
  isTodayCard = false,
  isWishSent,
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
      : `In ${student.daysLeft} days`;
  const dobLabel = `${String(student.birthDay).padStart(2, '0')} ${MONTH_NAMES[student.birthMonth - 1]?.slice(0, 3)} ${student.birthYear}`;

  const actionButtons = (
    <div className="flex items-center gap-1.5 w-full pt-2.5 border-t border-slate-100">
      <button
        type="button"
        onClick={() => onSendWish(student)}
        className={cn(
          'flex-1 h-9 px-2.5 rounded-xl text-[11.5px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]',
          isWishSent
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
            : 'bg-gradient-to-r from-[#16A34A] to-[#059669] hover:opacity-95 text-white shadow-sm shadow-emerald-600/20'
        )}
      >
        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">{isWishSent ? 'Wish Sent' : 'WhatsApp'}</span>
      </button>

      {student.birthdayPosterUrl ? (
        <>
          <SimpleTooltip content="Download active HD poster" side="top">
            <button
              type="button"
              onClick={() => onDownloadPoster(student)}
              className="h-9 px-2.5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] hover:opacity-95 text-white text-[11.5px] font-bold shadow-sm shadow-indigo-600/20 transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-[0.98]"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Poster</span>
            </button>
          </SimpleTooltip>
          <SimpleTooltip content="Edit or replace poster" side="top">
            <button
              type="button"
              onClick={() => onOpenPoster(student)}
              className="h-9 w-9 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 transition-all cursor-pointer shrink-0 flex items-center justify-center active:scale-[0.96]"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          </SimpleTooltip>
        </>
      ) : (
        <button
          type="button"
          onClick={() => onOpenPoster(student)}
          className="flex-1 h-9 px-2.5 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] hover:opacity-95 text-white text-[11.5px] font-bold shadow-sm shadow-indigo-600/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
        >
          <ImagePlus className="w-3.5 h-3.5 shrink-0" />
          <span>Poster</span>
        </button>
      )}
    </div>
  );

  // LAYOUT 2: Poster
  if (layout === 'poster') {
    return (
      <div className={cn('group relative overflow-hidden bg-white rounded-[22px] border transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between', palette.border, palette.shadow)}>
        <div className="relative">
          <StudentFullPortrait
            photoUrl={student.photoUrl}
            name={student.name}
            paletteIndex={index}
            containerClass="w-full h-52 sm:h-56"
          />
          <div className="absolute top-2.5 inset-x-2.5 z-20 flex items-center justify-between gap-1.5">
            <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-black bg-white/95 backdrop-blur-sm shadow-sm flex items-center gap-1', palette.pillText)}>
              {isTodayCard && <Sparkles className="w-3 h-3" />}
              <span>{statusLabel}</span>
            </span>
            <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r text-white shadow-sm', palette.header)}>
              {student.ageTurning} Yrs
            </span>
          </div>
          {student.birthdayPosterUrl && (
            <span className="absolute bottom-2 right-2.5 z-20 px-2 py-0.5 rounded-full bg-emerald-600/95 text-white text-[9px] font-black tracking-wide shadow-sm flex items-center gap-1">
              <CheckCircle className="w-2.5 h-2.5" />
              APP POSTER
            </span>
          )}
        </div>

        <div className="p-3.5 bg-white flex flex-col gap-2.5">
          <div className="text-center">
            <h4 className="text-[13px] font-black text-slate-900 leading-snug uppercase line-clamp-1" title={student.name}>
              {student.name}
            </h4>
            <div className="flex items-center justify-center gap-1.5 mt-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-[10.5px] font-bold border border-indigo-200/70">
                {student.className}
              </span>
              <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-bold border', palette.accentSoft)}>
                <Calendar className="w-3 h-3" />
                <span>{dobLabel}</span>
              </span>
            </div>
          </div>
          {actionButtons}
        </div>
      </div>
    );
  }

  // LAYOUT 3: Split
  if (layout === 'split') {
    return (
      <div className={cn('group relative overflow-hidden bg-white rounded-[22px] border transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between p-2.5 gap-2.5', palette.border, palette.shadow)}>
        <div className={cn('h-1.5 w-full rounded-full bg-gradient-to-r', palette.header)} />

        <div className="flex items-stretch gap-2.5 flex-1 min-h-0">
          <div className="w-[56%] shrink-0 rounded-2xl overflow-hidden border border-slate-200/70">
            <StudentFullPortrait
              photoUrl={student.photoUrl}
              name={student.name}
              paletteIndex={index}
              containerClass="w-full h-44"
            />
          </div>

          <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
            <div className="space-y-1.5">
              <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9.5px] font-black border max-w-full truncate', palette.accentSoft)}>
                {statusLabel}
              </span>
              <div className={cn('px-2 py-1.5 rounded-xl bg-gradient-to-r text-white text-center shadow-xs', palette.header)}>
                <p className="text-[9px] font-bold uppercase opacity-90 leading-none">Turning</p>
                <p className="text-sm font-black leading-tight mt-0.5">{student.ageTurning} Yrs</p>
              </div>
            </div>

            <div className="space-y-1">
              <div className="px-2 py-1 rounded-lg bg-indigo-50/90 border border-indigo-200/70 text-center">
                <p className="text-[9px] font-bold text-indigo-500 uppercase leading-none">Class</p>
                <p className="text-[11px] font-black text-indigo-900 truncate mt-0.5">{student.className}</p>
              </div>
              <div className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-center">
                <p className="text-[9px] font-bold text-slate-400 uppercase leading-none">DOB</p>
                <p className="text-[10px] font-bold text-slate-700 truncate mt-0.5">{dobLabel}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="px-1">
          <h4 className="text-[13px] font-black text-slate-900 leading-snug uppercase truncate text-center" title={student.name}>
            {student.name}
          </h4>
        </div>

        {actionButtons}
      </div>
    );
  }

  // LAYOUT 4: Royal
  if (layout === 'royal') {
    return (
      <div className={cn('group relative overflow-hidden bg-gradient-to-b rounded-[22px] border-2 transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between p-2.5 gap-2', palette.stageBg, palette.border, palette.shadow)}>
        <div className="flex items-center justify-between gap-1.5 px-1">
          <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-black bg-white shadow-xs border flex items-center gap-1', palette.pillText, palette.border)}>
            {isTodayCard && <Sparkles className="w-3 h-3" />}
            <span>{statusLabel}</span>
          </span>
          <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r text-white shadow-xs', palette.header)}>
            Age {student.ageTurning}
          </span>
        </div>

        <div className="bg-white p-1.5 rounded-[18px] shadow-md ring-1 ring-slate-200/60">
          <StudentFullPortrait
            photoUrl={student.photoUrl}
            name={student.name}
            paletteIndex={index}
            containerClass="w-full h-44 rounded-xl"
          />
        </div>

        <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-2.5 border border-white shadow-xs flex flex-col gap-2">
          <div className="text-center">
            <h4 className="text-[13px] font-black text-slate-900 leading-snug uppercase line-clamp-1" title={student.name}>
              {student.name}
            </h4>
            <div className="flex items-center justify-center gap-1.5 mt-1 flex-wrap">
              <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                {student.className}
              </span>
              <span className={cn('px-2 py-0.5 rounded-md text-[10px] font-bold border', palette.accentSoft)}>
                {dobLabel}
              </span>
            </div>
          </div>
          {actionButtons}
        </div>
      </div>
    );
  }

  // LAYOUT 1 (DEFAULT): Studio
  return (
    <div className={cn('group relative overflow-hidden bg-white rounded-[22px] border transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between', palette.border, palette.shadow)}>
      <div className={cn('bg-gradient-to-r px-3 py-2 flex items-center justify-between gap-1.5', palette.header)}>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-white/95 shadow-xs flex items-center gap-1 truncate">
          {isTodayCard && <Sparkles className="w-3 h-3 text-pink-600 shrink-0" />}
          <span className={palette.pillText}>{statusLabel}</span>
        </span>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 backdrop-blur-xs text-white border border-white/30 shrink-0">
          Turning {student.ageTurning} Yrs
        </span>
      </div>

      <div className="px-2.5 pt-2.5">
        <div className={cn('rounded-2xl overflow-hidden border shadow-inner relative', palette.border)}>
          <StudentFullPortrait
            photoUrl={student.photoUrl}
            name={student.name}
            paletteIndex={index}
            containerClass="w-full h-44 sm:h-48"
          />
          {student.birthdayPosterUrl && (
            <span className="absolute bottom-2 right-2 z-20 px-2 py-0.5 rounded-full bg-emerald-600/95 text-white text-[9px] font-black shadow-sm flex items-center gap-1">
              <CheckCircle className="w-2.5 h-2.5" />
              POSTER LIVE
            </span>
          )}
        </div>
      </div>

      <div className="p-3.5 pt-2.5 flex-1 flex flex-col justify-between gap-2.5">
        <div className="text-center">
          <h4 className="text-[13px] font-black text-slate-900 leading-snug uppercase line-clamp-1" title={student.name}>
            {student.name}
          </h4>
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1.5">
            <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-[10.5px] font-bold border border-indigo-200/70">
              {student.className}
            </span>
            <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-bold border', palette.accentSoft)}>
              <Calendar className="w-3 h-3" />
              <span>{dobLabel}</span>
            </span>
          </div>
        </div>

        {actionButtons}
      </div>
    </div>
  );
};

/* ── Resilient Avatar for Directory & Modals ── */
const StudentBirthdayAvatar: React.FC<{
  photoUrl?: string | null;
  name: string;
  sizeClass?: string;
  textSize?: string;
}> = ({ photoUrl, name, sizeClass = 'w-11 h-11 rounded-2xl', textSize = 'text-sm' }) => {
  const [hasError, setHasError] = useState(false);
  const resolvedUrl = useMemo(() => getPhotoUrl(photoUrl), [photoUrl]);
  const initial = useMemo(() => (name || 'S').trim().charAt(0).toUpperCase(), [name]);

  const gradientClass = useMemo(() => {
    const gradients = [
      'from-pink-500 to-rose-600',
      'from-indigo-500 to-purple-600',
      'from-blue-500 to-cyan-600',
      'from-emerald-500 to-teal-600',
      'from-amber-500 to-orange-600',
      'from-violet-500 to-fuchsia-600',
    ];
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return gradients[Math.abs(hash) % gradients.length];
  }, [name]);

  return (
    <div className={cn('relative overflow-hidden bg-slate-100 border border-slate-200/90 shadow-xs shrink-0 flex items-center justify-center', sizeClass)}>
      {resolvedUrl && !hasError ? (
        <img
          src={resolvedUrl}
          alt={name}
          onError={() => setHasError(true)}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className={cn('w-full h-full bg-gradient-to-br flex items-center justify-center text-white font-black', gradientClass, textSize)}>
          {initial}
        </div>
      )}
    </div>
  );
};

/* ── Main Page Component ── */
export const StudentBirthdayPage: React.FC = () => {
  const brand = getSchoolBranding();
  const [activeTab, setActiveTab] = useState<'today' | 'upcoming' | 'calendar' | 'directory'>('today');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [upcomingDaysFilter, setUpcomingDaysFilter] = useState<number>(7);
  const [calendarMonth, setCalendarMonth] = useState<number>(new Date().getMonth() + 1);
  const [directoryMonth, setDirectoryMonth] = useState<string>('all');
  const [directoryGender, setDirectoryGender] = useState<string>('all');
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

  // Poster Modal & Designer State
  const [selectedPosterStudent, setSelectedPosterStudent] = useState<StudentBirthday | null>(null);
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<string | null>(null);
  const [posterTheme, setPosterTheme] = useState<'garden' | 'festive' | 'royal' | 'gold' | 'sky'>('garden');
  const [isDownloadingPoster, setIsDownloadingPoster] = useState(false);
  const [isUploadingPoster, setIsUploadingPoster] = useState(false);
  const [posterUploadPreview, setPosterUploadPreview] = useState<string | null>(null);
  const [posterUploadFile, setPosterUploadFile] = useState<File | null>(null);
  const [activePreviewTab, setActivePreviewTab] = useState<'custom' | 'system'>('custom');
  const posterRef = useRef<HTMLDivElement>(null);
  const posterFileInputRef = useRef<HTMLInputElement>(null);

  // WhatsApp Wish Template State
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const defaultTemplate = `🎉 *Dear {name}*,\n\nWishing you a very *Happy Birthday!* 🎂✨\nMay God bless you with good health, immense happiness, and great success in all your studies.\n\nWarm wishes & blessings,\n*Management, Principal & Teachers*\n*${brand.schoolName}* 🌟`;
  const [wishTemplate, setWishTemplate] = useState<string>(() => {
    return localStorage.getItem('jy_bday_wish_template') || defaultTemplate;
  });

  // Calendar Date Detail Modal
  const [selectedDateDetails, setSelectedDateDetails] = useState<{
    day: number;
    month: number;
    students: StudentBirthday[];
  } | null>(null);

  // Track sent wishes in session
  const [sentWishes, setSentWishes] = useState<Record<string, boolean>>(() => {
    try {
      const stored = sessionStorage.getItem('jy_sent_bday_wishes');
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  // Fetch classes
  const { data: classesData } = useQuery({
    queryKey: ['classes-list-birthdays'],
    queryFn: async () => {
      const res = await api.get('/api/classes');
      return res.data?.data || res.data || [];
    },
    staleTime: 1000 * 60 * 10,
  });

  // Fetch Birthday data
  const { data: bdayResponse, isLoading, refetch, isFetching } = useQuery({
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

  const handleOpenPosterModal = (student: StudentBirthday) => {
    setSelectedPosterStudent(student);
    setPosterUploadFile(null);
    setPosterUploadPreview(null);
    setActivePreviewTab(student.birthdayPosterUrl ? 'custom' : 'system');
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
    const toastId = toast.loading('Uploading custom poster & setting for Mobile App...');
    try {
      const formData = new FormData();
      formData.append('poster', posterUploadFile);
      const res = await api.post(`/api/students/${studentId}/birthday-poster`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const newPosterUrl = res.data?.data?.posterUrl;
      toast.success('Birthday poster saved for Mobile App popup!', { id: toastId });
      refetch();
      if (selectedPosterStudent && selectedPosterStudent.id === studentId) {
        setSelectedPosterStudent((prev) => (prev ? { ...prev, birthdayPosterUrl: newPosterUrl } : null));
      }
      setPosterUploadFile(null);
      setPosterUploadPreview(null);
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || 'Failed to upload birthday poster';
      toast.error(`Upload Error: ${errMsg}`, { id: toastId });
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
      if (selectedPosterStudent && selectedPosterStudent.id === studentId) {
        setSelectedPosterStudent((prev) => (prev ? { ...prev, birthdayPosterUrl: null } : null));
      }
      setPosterUploadFile(null);
      setPosterUploadPreview(null);
      setActivePreviewTab('system');
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || 'Failed to remove poster';
      toast.error(`Delete Error: ${errMsg}`, { id: toastId });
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
      const dataUrl = await toPng(posterRef.current, {
        pixelRatio: 2.5,
        quality: 0.95,
        cacheBust: true,
      });
      const res = await api.post(`/api/students/${selectedPosterStudent.id}/birthday-poster`, {
        posterBase64: dataUrl,
        mimeType: 'image/png',
      });
      const newPosterUrl = res.data?.data?.posterUrl;
      toast.success('System 9:16 poster set as active Mobile App popup!', { id: toastId });
      refetch();
      setSelectedPosterStudent((prev) => (prev ? { ...prev, birthdayPosterUrl: newPosterUrl } : null));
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
      const dataUrl = await toPng(posterRef.current, {
        pixelRatio: 3,
        quality: 1.0,
        cacheBust: true,
      });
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

  // Filtered Lists
  const filteredToday = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return todayList;
    return todayList.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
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
    return allList.filter((s) => {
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
  }, [allList, searchQuery, directoryMonth, directoryGender]);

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

  const now = new Date();
  const currentMonthIdx = now.getMonth() + 1;
  const currentDay = now.getDate();

  const currentViewCount =
    activeTab === 'today'
      ? filteredToday.length
      : activeTab === 'upcoming'
        ? filteredUpcoming.length
        : activeTab === 'calendar'
          ? Object.values(calendarDayMap).reduce((sum, arr) => sum + arr.length, 0)
          : filteredDirectory.length;

  const currentViewTitle =
    activeTab === 'today'
      ? "Today's Celebrations"
      : activeTab === 'upcoming'
        ? upcomingDaysFilter === 1
          ? "Tomorrow's Birthdays"
          : `Upcoming (${upcomingDaysFilter} Days)`
        : activeTab === 'calendar'
          ? `${MONTH_NAMES[calendarMonth - 1]} Calendar`
          : 'Birthday Directory';

  const layoutOptions: { id: BirthdayCardLayout; label: string; icon: React.ReactElement }[] = [
    { id: 'showcase', label: 'Studio', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'poster', label: 'Poster', icon: <ImageIcon className="w-3.5 h-3.5" /> },
    { id: 'split', label: 'Split', icon: <Columns2 className="w-3.5 h-3.5" /> },
    { id: 'royal', label: 'Royal', icon: <Crown className="w-3.5 h-3.5" /> },
  ];

  const previewSampleName = todayList[0]?.name || upcomingList[0]?.name || 'Aarav Sharma';
  const previewSampleClass = todayList[0]?.className || upcomingList[0]?.className || 'Grade 6 - A';
  const previewSampleAge = String(todayList[0]?.ageTurning || upcomingList[0]?.ageTurning || 12);

  return (
    <TooltipProvider delayDuration={180}>
      <div className="relative flex flex-col h-full min-h-0 bg-[#F8FAFC] text-slate-900 font-sans overflow-hidden">
        {/* Subtle Linear/Vercel Dot Grid Canvas */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.42]"
          style={{
            backgroundImage: 'radial-gradient(#cbd5e1 0.85px, transparent 0.85px)',
            backgroundSize: '22px 22px',
          }}
        />
        {/* Soft Ambient Warm Orbs */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/4 h-72 w-[38rem] rounded-full bg-pink-400/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 right-1/4 h-64 w-[34rem] rounded-full bg-violet-400/10 blur-3xl"
        />

        {/* ── 1. Unified Premium Page Header ── */}
        <PageHeader
          title="Student Birthdays"
          icon={<Cake className="w-5 h-5 text-white" />}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <SimpleTooltip content="Print morning assembly announcement sheet" side="bottom">
                <Button
                  type="button"
                  size="sm"
                  onClick={handlePrintAssemblySheet}
                  className="bg-white text-slate-900 hover:bg-indigo-50 border-transparent shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Assembly List</span>
                </Button>
              </SimpleTooltip>

              <SimpleTooltip content="Customize WhatsApp birthday message" side="bottom">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setIsTemplateModalOpen(true)}
                  className="bg-white/15 hover:bg-white/25 text-white border-white/25 hover:text-white backdrop-blur-md"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Wish Template</span>
                </Button>
              </SimpleTooltip>

              <SimpleTooltip content="Refresh birthday records" side="bottom">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={() => {
                    refetch();
                    toast.success('Birthdays refreshed');
                  }}
                  disabled={isFetching}
                  className="h-8 w-8 rounded-lg bg-white/15 hover:bg-white/25 text-white border-white/25 hover:text-white backdrop-blur-md"
                >
                  <RefreshCw className={cn('w-3.5 h-3.5', isFetching && 'animate-spin')} />
                </Button>
              </SimpleTooltip>
            </div>
          }
        />

        {/* ── Scrollable Workspace Body ── */}
        <div className="relative flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-7 py-4 sm:py-5 space-y-4">
          <div className="max-w-[1440px] mx-auto space-y-4">
            {/* ── 2. Five Interactive Spotlight KPI Cards (3D Glossy Squircles) ── */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
            >
              <SpotlightKpiTile
                label="Today"
                value={stats.todayCount}
                icon={<PartyPopper />}
                iconGrad="from-[#F43F5E] via-[#EC4899] to-[#DB2777]"
                glowColor="bg-pink-400/50"
                accentBar="from-[#F43F5E] to-[#DB2777]"
                activeBorder="border-pink-400"
                activeRing="ring-pink-400/20"
                dotColor="bg-pink-500"
                textColor="text-pink-700"
                spotlightRgba="rgba(236,72,153,0.12)"
                isActive={activeTab === 'today'}
                onClick={() => setActiveTab('today')}
              />

              <SpotlightKpiTile
                label="Tomorrow"
                value={stats.tomorrowCount}
                icon={<Clock />}
                iconGrad="from-[#FB7185] via-[#F43F5E] to-[#E11D48]"
                glowColor="bg-rose-400/50"
                accentBar="from-[#F43F5E] to-[#E11D48]"
                activeBorder="border-rose-400"
                activeRing="ring-rose-400/20"
                dotColor="bg-rose-500"
                textColor="text-rose-700"
                spotlightRgba="rgba(244,63,94,0.12)"
                isActive={activeTab === 'upcoming' && upcomingDaysFilter === 1}
                onClick={() => {
                  setActiveTab('upcoming');
                  setUpcomingDaysFilter(1);
                }}
              />

              <SpotlightKpiTile
                label="This Week"
                value={stats.upcomingWeekCount}
                icon={<Calendar />}
                iconGrad="from-[#FBBF24] via-[#F59E0B] to-[#EA580C]"
                glowColor="bg-amber-400/50"
                accentBar="from-[#F59E0B] to-[#EA580C]"
                activeBorder="border-amber-400"
                activeRing="ring-amber-400/20"
                dotColor="bg-amber-500"
                textColor="text-amber-700"
                spotlightRgba="rgba(245,158,11,0.12)"
                isActive={activeTab === 'upcoming' && upcomingDaysFilter !== 1}
                onClick={() => {
                  setActiveTab('upcoming');
                  if (upcomingDaysFilter === 1) setUpcomingDaysFilter(7);
                }}
              />

              <SpotlightKpiTile
                label={MONTH_NAMES[now.getMonth()]}
                value={stats.monthCount}
                icon={<Gift />}
                iconGrad="from-[#A78BFA] via-[#8B5CF6] to-[#6D28D9]"
                glowColor="bg-violet-400/50"
                accentBar="from-[#8B5CF6] to-[#6D28D9]"
                activeBorder="border-violet-400"
                activeRing="ring-violet-400/20"
                dotColor="bg-violet-500"
                textColor="text-violet-700"
                spotlightRgba="rgba(139,92,246,0.12)"
                isActive={activeTab === 'calendar'}
                onClick={() => setActiveTab('calendar')}
              />

              <SpotlightKpiTile
                label="All Students"
                value={stats.totalRegistered}
                icon={<User />}
                iconGrad="from-[#34D399] via-[#10B981] to-[#059669]"
                glowColor="bg-emerald-400/50"
                accentBar="from-[#10B981] to-[#059669]"
                activeBorder="border-emerald-400"
                activeRing="ring-emerald-400/20"
                dotColor="bg-emerald-500"
                textColor="text-emerald-700"
                spotlightRgba="rgba(16,185,129,0.12)"
                isActive={activeTab === 'directory'}
                onClick={() => setActiveTab('directory')}
                className="col-span-2 sm:col-span-1"
              />
            </motion.div>

            {/* ── 3. Sleek Unified Glass Toolbar ── */}
            <div className="bg-white/90 backdrop-blur-md rounded-2xl px-3.5 py-2.5 sm:px-4 shadow-[0_8px_28px_-14px_rgba(15,23,42,0.12)] border border-slate-200/80 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2 pr-1">
                  <span className="w-2 h-2 rounded-full bg-gradient-to-r from-pink-500 to-violet-600 shadow-[0_0_8px_rgba(236,72,153,0.6)]" />
                  <h2 className="text-[13px] sm:text-sm font-black tracking-tight text-slate-900">
                    {currentViewTitle}
                  </h2>
                  <Badge variant="default" className="tabular-nums px-2 py-0.5 text-[10.5px]">
                    {currentViewCount}
                  </Badge>
                </div>

                {/* Animated Upcoming Days Segmented Control */}
                {activeTab === 'upcoming' && (
                  <div className="flex items-center gap-0.5 p-1 bg-slate-100/90 border border-slate-200/70 rounded-xl overflow-x-auto">
                    {[
                      { days: 1, label: 'Tomorrow' },
                      { days: 7, label: '7 Days' },
                      { days: 14, label: '14 Days' },
                      { days: 30, label: '30 Days' },
                    ].map((opt) => {
                      const active = upcomingDaysFilter === opt.days;
                      return (
                        <button
                          key={opt.days}
                          type="button"
                          onClick={() => setUpcomingDaysFilter(opt.days)}
                          className={cn(
                            'relative px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap',
                            active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId="upcoming-days-pill"
                              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                              className="absolute inset-0 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 shadow-sm"
                            />
                          )}
                          <span className="relative z-10">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Animated 4-Layout Switcher */}
                {(activeTab === 'today' || activeTab === 'upcoming') && (
                  <div className="flex items-center gap-0.5 p-1 bg-slate-100/90 border border-slate-200/70 rounded-xl overflow-x-auto">
                    <span className="pl-1.5 pr-1 text-slate-400 shrink-0 hidden sm:inline-flex" aria-hidden>
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </span>
                    {layoutOptions.map((lay) => {
                      const active = cardLayout === lay.id;
                      return (
                        <button
                          key={lay.id}
                          type="button"
                          onClick={() => handleChangeCardLayout(lay.id)}
                          className={cn(
                            'relative px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1',
                            active ? 'text-indigo-700' : 'text-slate-600 hover:text-slate-900'
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId="birthday-layout-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                              className="absolute inset-0 rounded-lg bg-white shadow-sm ring-1 ring-slate-200/80"
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-1">
                            {lay.icon}
                            <span>{lay.label}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Search & Class Filter */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                {activeTab !== 'calendar' && (
                  <div className="relative flex-1 sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search student or roll no..."
                      className="w-full h-9 pl-8 pr-8 rounded-xl bg-slate-50/90 border border-slate-200/80 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none transition-all focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}

                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="h-9 px-3 rounded-xl bg-slate-50/90 hover:bg-white border border-slate-200/80 text-xs font-bold text-slate-700 outline-none transition-all focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 cursor-pointer sm:min-w-[155px]"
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

            {/* ── 4. Active View Stage ── */}
            {isLoading ? (
              <div className="bg-white/95 rounded-3xl border border-slate-200/80 p-16 flex flex-col items-center justify-center shadow-sm">
                <LoadingSpinner size="lg" />
                <p className="text-xs font-bold text-slate-400 mt-3">Loading student birthday records...</p>
              </div>
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                {/* ── VIEW 1 & 2: TODAY & UPCOMING ── */}
                {(activeTab === 'today' || activeTab === 'upcoming') && (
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
                        const isToday = activeTab === 'today';
                        return (
                          <div className="relative overflow-hidden bg-white/95 backdrop-blur-sm rounded-[28px] border border-slate-200/80 shadow-[0_14px_40px_-20px_rgba(15,23,42,0.14)] px-6 py-14 sm:py-16 text-center flex flex-col items-center justify-center">
                            {/* Soft celebration radial backdrop */}
                            <div
                              aria-hidden
                              className="pointer-events-none absolute inset-0"
                              style={{
                                background:
                                  'radial-gradient(circle at 50% 30%, rgba(244,63,94,0.08), transparent 52%), radial-gradient(circle at 20% 80%, rgba(139,92,246,0.07), transparent 45%), radial-gradient(circle at 80% 75%, rgba(245,158,11,0.07), transparent 45%)',
                              }}
                            />

                            {/* Subtle floating accent dots */}
                            <motion.span
                              aria-hidden
                              animate={{ y: [0, -8, 0] }}
                              transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                              className="pointer-events-none absolute top-10 left-[20%] w-2.5 h-2.5 rounded-full bg-pink-400/50"
                            />
                            <motion.span
                              aria-hidden
                              animate={{ y: [0, 7, 0] }}
                              transition={{ duration: 4.1, repeat: Infinity, ease: 'easeInOut' }}
                              className="pointer-events-none absolute top-14 right-[22%] w-2 h-2 rounded-full bg-violet-400/55"
                            />
                            <motion.span
                              aria-hidden
                              animate={{ y: [0, -6, 0] }}
                              transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
                              className="pointer-events-none absolute bottom-12 left-[28%] w-2 h-2 rounded-full bg-amber-400/60"
                            />
                            <motion.span
                              aria-hidden
                              animate={{ y: [0, 6, 0] }}
                              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                              className="pointer-events-none absolute bottom-14 right-[26%] w-2.5 h-2.5 rounded-full bg-emerald-400/45"
                            />

                            {/* 3D Glossy Hero Squircle */}
                            <motion.div
                              initial={{ scale: 0.9, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                              className="relative mb-5"
                            >
                              <div
                                aria-hidden
                                className="absolute -inset-2 rounded-[28px] bg-gradient-to-br from-pink-400/40 via-rose-400/30 to-violet-500/40 blur-xl"
                              />
                              <div className="relative w-20 h-20 rounded-[24px] bg-gradient-to-br from-[#F43F5E] via-[#EC4899] to-[#7C3AED] flex items-center justify-center text-white ring-1 ring-inset ring-white/40 shadow-[0_16px_34px_-10px_rgba(219,39,119,0.45),inset_0_-4px_10px_rgba(0,0,0,0.16)] overflow-hidden">
                                <div
                                  aria-hidden
                                  className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 via-white/10 to-transparent"
                                />
                                <Cake className="relative z-10 w-10 h-10 drop-shadow-[0_3px_6px_rgba(15,23,42,0.3)]" strokeWidth={1.9} />
                              </div>
                            </motion.div>

                            <div className="relative z-10 max-w-md space-y-2">
                              <h3 className="text-lg sm:text-xl font-black tracking-tight text-slate-900">
                                {isToday
                                  ? 'No Birthdays Today'
                                  : `No Birthdays ${upcomingDaysFilter === 1 ? 'Tomorrow' : `in Next ${upcomingDaysFilter} Days`}`}
                              </h3>
                              <p className="text-xs sm:text-[13px] text-slate-500 font-medium leading-relaxed">
                                {isToday
                                  ? stats.tomorrowCount > 0
                                    ? `${stats.tomorrowCount} student${stats.tomorrowCount === 1 ? ' is' : 's are'} celebrating tomorrow. Jump ahead to design posters and prepare wishes.`
                                    : 'No celebrations scheduled for today. Browse upcoming birthdays or the monthly calendar to plan ahead.'
                                  : 'Try expanding the range to 14 or 30 days, or clear your active class and search filters.'}
                              </p>
                            </div>

                            <div className="relative z-10 flex flex-wrap items-center justify-center gap-2.5 mt-6">
                              {isToday ? (
                                <>
                                  {stats.tomorrowCount > 0 && (
                                    <Button
                                      type="button"
                                      variant="gradient"
                                      size="default"
                                      onClick={() => {
                                        setActiveTab('upcoming');
                                        setUpcomingDaysFilter(1);
                                      }}
                                      className="bg-gradient-to-r from-[#EC4899] via-[#DB2777] to-[#7C3AED] shadow-lg shadow-pink-500/25 rounded-xl px-5"
                                    >
                                      <Sparkles className="w-4 h-4" />
                                      <span>View Tomorrow ({stats.tomorrowCount})</span>
                                      <ArrowRight className="w-4 h-4" />
                                    </Button>
                                  )}
                                  <Button
                                    type="button"
                                    variant={stats.tomorrowCount > 0 ? 'outline' : 'gradient'}
                                    size="default"
                                    onClick={() => {
                                      setActiveTab('upcoming');
                                      setUpcomingDaysFilter(30);
                                    }}
                                    className="rounded-xl px-5"
                                  >
                                    <span>Upcoming ({upcomingList.length})</span>
                                    <ArrowRight className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="default"
                                    onClick={() => setActiveTab('calendar')}
                                    className="rounded-xl px-4"
                                  >
                                    <CalendarDays className="w-4 h-4 text-violet-600" />
                                    <span>{MONTH_NAMES[currentMonthIdx - 1]} Calendar</span>
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <Button
                                    type="button"
                                    variant="gradient"
                                    size="default"
                                    onClick={() => setUpcomingDaysFilter(30)}
                                    className="rounded-xl px-5"
                                  >
                                    <span>Show Next 30 Days</span>
                                    <ArrowRight className="w-4 h-4" />
                                  </Button>
                                  {(searchQuery || selectedClassId) && (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="default"
                                      onClick={() => {
                                        setSearchQuery('');
                                        setSelectedClassId('');
                                      }}
                                      className="rounded-xl px-4"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                      <span>Clear Filters</span>
                                    </Button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div className="space-y-3.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                            {visibleStudents.map((student, idx) => (
                              <motion.div
                                key={student.id}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  duration: 0.25,
                                  delay: Math.min(idx * 0.04, 0.28),
                                  ease: EASE_OUT,
                                }}
                              >
                                <BirthdayStudentCard
                                  student={student}
                                  index={(safePage - 1) * perPage + idx}
                                  layout={cardLayout}
                                  isTodayCard={activeTab === 'today'}
                                  isWishSent={Boolean(sentWishes[student.id])}
                                  onSendWish={handleSendWish}
                                  onOpenPoster={handleOpenPosterModal}
                                  onDownloadPoster={handleDownloadDirectPoster}
                                />
                              </motion.div>
                            ))}
                          </div>

                          {totalItems > perPage && (
                            <div className="bg-white/95 backdrop-blur-sm rounded-2xl px-4 py-2.5 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[11.5px] font-semibold text-slate-500">
                                Showing{' '}
                                <span className="font-black text-slate-900 tabular-nums">
                                  {showAllCards
                                    ? `1–${totalItems}`
                                    : `${(safePage - 1) * perPage + 1}–${Math.min(safePage * perPage, totalItems)}`}
                                </span>{' '}
                                of <span className="font-black text-indigo-700 tabular-nums">{totalItems}</span> students
                              </p>

                              <div className="flex items-center gap-1.5 flex-wrap">
                                {!showAllCards && (
                                  <>
                                    <Button
                                      type="button"
                                      variant="secondary"
                                      size="sm"
                                      disabled={safePage <= 1}
                                      onClick={() => setCardsPage((p) => Math.max(1, p - 1))}
                                      className="h-8 px-2.5 text-[11px]"
                                    >
                                      <ChevronLeft className="w-3.5 h-3.5" />
                                      <span>Prev</span>
                                    </Button>

                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                                      <button
                                        key={pageNum}
                                        type="button"
                                        onClick={() => setCardsPage(pageNum)}
                                        className={cn(
                                          'w-8 h-8 rounded-lg text-[11px] font-black transition-all cursor-pointer tabular-nums',
                                          pageNum === safePage
                                            ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                                            : 'bg-slate-50 hover:bg-indigo-50 text-slate-700 border border-slate-200/80'
                                        )}
                                      >
                                        {pageNum}
                                      </button>
                                    ))}

                                    <Button
                                      type="button"
                                      variant="secondary"
                                      size="sm"
                                      disabled={safePage >= totalPages}
                                      onClick={() => setCardsPage((p) => Math.min(totalPages, p + 1))}
                                      className="h-8 px-2.5 text-[11px]"
                                    >
                                      <span>Next</span>
                                      <ChevronRight className="w-3.5 h-3.5" />
                                    </Button>
                                  </>
                                )}

                                <Button
                                  type="button"
                                  variant={showAllCards ? 'default' : 'outline'}
                                  size="sm"
                                  onClick={() => {
                                    setShowAllCards((v) => !v);
                                    setCardsPage(1);
                                  }}
                                  className="h-8 px-3 text-[11px]"
                                >
                                  {showAllCards ? '4 Per Page' : `Show All (${totalItems})`}
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </motion.div>
                )}

                {/* ── VIEW 3: MONTHLY CALENDAR ── */}
                {activeTab === 'calendar' && (
                  <motion.div
                    key={`calendar-${calendarMonth}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="space-y-3.5"
                  >
                    {/* Animated Month Strip */}
                    <div className="bg-white/90 backdrop-blur-md rounded-2xl p-1.5 border border-slate-200/80 shadow-xs flex items-center gap-1 overflow-x-auto scrollbar-none">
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
                              isSelected ? 'text-white' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                            )}
                          >
                            {isSelected && (
                              <motion.span
                                layoutId="calendar-month-pill"
                                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                                className="absolute inset-0 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 shadow-sm"
                              />
                            )}
                            <span className="relative z-10">{mName.slice(0, 3)}</span>
                            <span
                              className={cn(
                                'relative z-10 px-1.5 py-0.2 rounded-full text-[9.5px] font-black tabular-nums',
                                isSelected
                                  ? 'bg-white/25 text-white'
                                  : count > 0
                                    ? 'bg-violet-50 text-violet-700'
                                    : 'bg-slate-100 text-slate-400'
                              )}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Calendar Grid */}
                    <div className="bg-white/95 backdrop-blur-sm rounded-[26px] p-4 sm:p-5 shadow-[0_12px_34px_-18px_rgba(15,23,42,0.14)] border border-slate-200/80">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                            <CalendarDays className="w-4 h-4" />
                          </span>
                          <span>{MONTH_NAMES[calendarMonth - 1]} Birthday Roster</span>
                        </h3>
                        <span className="text-[11px] font-semibold text-slate-500">
                          Click any highlighted date to view celebrating students
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
                        {Array.from({ length: daysInSelectedMonth }, (_, i) => i + 1).map((day) => {
                          const studentsOnDay = calendarDayMap[day] || [];
                          const hasBirthdays = studentsOnDay.length > 0;
                          const isTodayDate = calendarMonth === currentMonthIdx && day === currentDay;

                          return (
                            <motion.div
                              key={day}
                              whileHover={hasBirthdays ? { y: -2, scale: 1.015 } : undefined}
                              transition={{ duration: 0.16 }}
                              onClick={() => {
                                if (hasBirthdays) {
                                  setSelectedDateDetails({ day, month: calendarMonth, students: studentsOnDay });
                                }
                              }}
                              className={cn(
                                'min-h-[92px] rounded-2xl p-2.5 transition-all flex flex-col justify-between relative overflow-hidden',
                                hasBirthdays
                                  ? 'bg-gradient-to-br from-pink-50/90 via-white to-violet-50/80 border border-pink-300/90 shadow-xs hover:shadow-md cursor-pointer'
                                  : 'bg-slate-50/75 border border-slate-100 text-slate-400',
                                isTodayDate && 'ring-2 ring-indigo-500/70'
                              )}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className={cn(
                                    'text-xs font-black tabular-nums',
                                    isTodayDate
                                      ? 'px-1.5 py-0.5 rounded-md bg-indigo-600 text-white'
                                      : hasBirthdays
                                        ? 'text-pink-700'
                                        : 'text-slate-400'
                                  )}
                                >
                                  {day}
                                </span>
                                {hasBirthdays && (
                                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-gradient-to-r from-pink-500 to-violet-600 text-white text-[10px] font-black flex items-center justify-center shadow-xs tabular-nums">
                                    {studentsOnDay.length}
                                  </span>
                                )}
                              </div>

                              {hasBirthdays ? (
                                <div className="mt-1.5 space-y-1">
                                  {studentsOnDay.slice(0, 2).map((s) => (
                                    <p
                                      key={s.id}
                                      className="text-[10px] font-bold text-slate-800 bg-white/80 rounded-md px-1.5 py-0.5 truncate border border-pink-100/80"
                                    >
                                      {s.name.split(' ')[0]}
                                    </p>
                                  ))}
                                  {studentsOnDay.length > 2 && (
                                    <p className="text-[9.5px] font-black text-violet-700 pl-0.5">
                                      +{studentsOnDay.length - 2} more
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-300 font-medium">—</span>
                              )}
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* ── VIEW 4: ALL STUDENTS DIRECTORY ── */}
                {activeTab === 'directory' && (
                  <motion.div
                    key="directory"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="bg-white/95 backdrop-blur-sm rounded-[26px] p-4 sm:p-5 shadow-[0_12px_34px_-18px_rgba(15,23,42,0.14)] border border-slate-200/80 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={directoryMonth}
                          onChange={(e) => setDirectoryMonth(e.target.value)}
                          className="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-indigo-400 cursor-pointer"
                        >
                          <option value="all">All Months</option>
                          {MONTH_NAMES.map((m, idx) => (
                            <option key={m} value={idx + 1}>{m}</option>
                          ))}
                        </select>

                        <select
                          value={directoryGender}
                          onChange={(e) => setDirectoryGender(e.target.value)}
                          className="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-indigo-400 cursor-pointer"
                        >
                          <option value="all">All Genders</option>
                          <option value="MALE">Boys Only</option>
                          <option value="FEMALE">Girls Only</option>
                        </select>
                      </div>

                      <Button
                        type="button"
                        variant="success"
                        size="sm"
                        onClick={handleExportExcel}
                        className="h-9 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 shadow-sm shadow-emerald-600/20"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export Excel</span>
                      </Button>
                    </div>

                    {/* Mobile Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 md:hidden">
                      {filteredDirectory.length === 0 ? (
                        <p className="col-span-full py-10 text-center text-xs text-slate-400 font-bold">
                          No students match the selected criteria.
                        </p>
                      ) : (
                        filteredDirectory.map((student) => (
                          <div
                            key={student.id}
                            className="p-3 rounded-2xl border border-slate-200/80 bg-white flex items-center justify-between gap-2.5 shadow-xs hover:border-indigo-200 transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <StudentBirthdayAvatar
                                photoUrl={student.photoUrl}
                                name={student.name}
                                sizeClass="w-11 h-11 rounded-full border-2 border-indigo-100"
                                textSize="text-sm"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-black text-slate-900 truncate">{student.name}</p>
                                <p className="text-[11px] font-semibold text-indigo-600 truncate">
                                  {student.className} • {MONTH_NAMES[student.birthMonth - 1]?.slice(0, 3)} {student.birthDay}, {student.birthYear}
                                </p>
                                <p className="text-[10px] font-bold text-pink-600">
                                  Turning {student.ageTurning} Yrs
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleSendWish(student)}
                                className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-pointer"
                                title="Send WhatsApp Wish"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenPosterModal(student)}
                                className="p-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 cursor-pointer"
                                title="Manage Poster"
                              >
                                <ImagePlus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200/80">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-gradient-to-r from-slate-900 via-indigo-950 to-violet-950 text-white text-[10.5px] font-extrabold uppercase tracking-wider">
                            <th className="py-3.5 px-4">Student</th>
                            <th className="py-3.5 px-3">Class</th>
                            <th className="py-3.5 px-3">Roll No</th>
                            <th className="py-3.5 px-3">Date of Birth</th>
                            <th className="py-3.5 px-3">Turning Age</th>
                            <th className="py-3.5 px-3">Gender</th>
                            <th className="py-3.5 px-3">Parent Contact</th>
                            <th className="py-3.5 px-4 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {filteredDirectory.length === 0 ? (
                            <tr>
                              <td colSpan={8} className="py-10 text-center text-slate-400 font-bold">
                                No students match the selected criteria.
                              </td>
                            </tr>
                          ) : (
                            filteredDirectory.map((student) => (
                              <tr key={student.id} className="hover:bg-indigo-50/40 transition-colors">
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <StudentBirthdayAvatar
                                      photoUrl={student.photoUrl}
                                      name={student.name}
                                      sizeClass="w-8 h-8 rounded-full border border-slate-200"
                                      textSize="text-xs"
                                    />
                                    <span className="font-bold text-slate-900">{student.name}</span>
                                  </div>
                                </td>
                                <td className="py-3 px-3 font-semibold text-slate-700">{student.className}</td>
                                <td className="py-3 px-3 font-bold text-indigo-600 tabular-nums">{student.rollNo}</td>
                                <td className="py-3 px-3 font-semibold text-slate-600 tabular-nums">
                                  {MONTH_NAMES[student.birthMonth - 1]?.slice(0, 3)} {student.birthDay}, {student.birthYear}
                                </td>
                                <td className="py-3 px-3">
                                  <Badge variant="danger" className="bg-pink-50 text-pink-700 ring-pink-200 tabular-nums">
                                    {student.ageTurning} Yrs
                                  </Badge>
                                </td>
                                <td className="py-3 px-3">
                                  <Badge
                                    variant={student.gender?.toUpperCase() === 'MALE' ? 'info' : 'danger'}
                                    className="text-[10px]"
                                  >
                                    {student.gender || 'N/A'}
                                  </Badge>
                                </td>
                                <td className="py-3 px-3 text-slate-600 font-medium tabular-nums">
                                  {student.phone || student.fatherPhone || student.motherPhone || '—'}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <SimpleTooltip content="Send WhatsApp wish" side="top">
                                      <button
                                        type="button"
                                        onClick={() => handleSendWish(student)}
                                        className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/70 transition-colors cursor-pointer"
                                      >
                                        <MessageCircle className="w-3.5 h-3.5" />
                                      </button>
                                    </SimpleTooltip>
                                    {student.birthdayPosterUrl && (
                                      <SimpleTooltip content="Download active HD poster" side="top">
                                        <button
                                          type="button"
                                          onClick={() => handleDownloadDirectPoster(student)}
                                          className="p-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200/70 transition-colors cursor-pointer"
                                        >
                                          <Download className="w-3.5 h-3.5" />
                                        </button>
                                      </SimpleTooltip>
                                    )}
                                    <SimpleTooltip
                                      content={student.birthdayPosterUrl ? 'Manage poster' : 'Upload or design poster'}
                                      side="top"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => handleOpenPosterModal(student)}
                                        className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/70 transition-colors cursor-pointer"
                                      >
                                        {student.birthdayPosterUrl ? (
                                          <Edit3 className="w-3.5 h-3.5" />
                                        ) : (
                                          <Upload className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                    </SimpleTooltip>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* ═════════════════════════════════════════════════════════════════ */}
        {/* ── MODAL 1: MASTER BIRTHDAY POSTER MANAGER & UPLOADER ── */}
        {/* ═════════════════════════════════════════════════════════════════ */}
        <AnimatePresence>
          {selectedPosterStudent && (
            <motion.div
              key="poster-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 8 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
                className="bg-white rounded-[28px] max-w-4xl w-full shadow-2xl border border-slate-200/80 overflow-hidden my-auto flex flex-col md:flex-row max-h-[92vh]"
              >
                {/* Left Column: Live Poster Preview */}
                <div className="w-full md:w-[420px] bg-slate-950 p-4 sm:p-5 flex flex-col items-center justify-between overflow-y-auto shrink-0">
                  <div className="w-full flex items-center justify-center gap-2 mb-3">
                    <button
                      type="button"
                      onClick={() => setActivePreviewTab('custom')}
                      className={cn(
                        'px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5',
                        activePreviewTab === 'custom'
                          ? 'bg-pink-600 text-white shadow-md shadow-pink-600/30'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      )}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Custom Poster</span>
                      {(selectedPosterStudent.birthdayPosterUrl || posterUploadPreview) && (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setActivePreviewTab('system')}
                      className={cn(
                        'px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5',
                        activePreviewTab === 'system'
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      )}
                    >
                      <Palette className="w-3.5 h-3.5" />
                      <span>9:16 System Canvas</span>
                    </button>
                  </div>

                  {/* Preview Viewport */}
                  <div className="my-auto flex items-center justify-center">
                    {activePreviewTab === 'custom' ? (
                      posterUploadPreview || selectedPosterStudent.birthdayPosterUrl ? (
                        <div className="relative rounded-2xl overflow-hidden shadow-2xl border-2 border-slate-700 max-h-[580px] w-[320px] bg-black flex flex-col items-center justify-center">
                          <img
                            src={posterUploadPreview || getPhotoUrl(selectedPosterStudent.birthdayPosterUrl)}
                            alt="Birthday Poster Preview"
                            className="w-full h-full object-contain max-h-[580px]"
                          />
                          <div className="absolute top-2 inset-x-2 flex items-center justify-between">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500 text-white shadow-md flex items-center gap-1">
                              <CheckCircle className="w-3 h-3" />
                              <span>{posterUploadPreview ? 'Selected for Upload' : 'Active Mobile App Poster'}</span>
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="w-[320px] h-[480px] rounded-2xl border-2 border-dashed border-slate-700 bg-slate-900/70 flex flex-col items-center justify-center text-center p-6 text-slate-400">
                          <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center text-pink-400 mb-3">
                            <ImagePlus className="w-8 h-8" />
                          </div>
                          <h4 className="text-sm font-bold text-slate-200">No Custom Poster Yet</h4>
                          <p className="text-xs text-slate-400 mt-1 max-w-[220px]">
                            Upload your custom poster (Canva/Photoshop) on the right, or switch to the 9:16 System Canvas.
                          </p>
                        </div>
                      )
                    ) : (
                      /* 9:16 Official System Canvas */
                      <div
                        ref={posterRef}
                        className="w-[330px] h-[586px] rounded-2xl overflow-hidden relative shadow-2xl flex flex-col justify-between text-slate-800 select-none shrink-0"
                        style={{
                          background:
                            posterTheme === 'garden'
                              ? 'linear-gradient(180deg, #d4fcd7 0%, #ffffff 32%, #fffde7 70%, #dcfce7 100%)'
                              : posterTheme === 'festive'
                                ? 'linear-gradient(180deg, #fce7f3 0%, #ffffff 35%, #fff1f2 70%, #ffe4e6 100%)'
                                : posterTheme === 'gold'
                                  ? 'linear-gradient(180deg, #fef3c7 0%, #ffffff 35%, #fef9c3 70%, #fde68a 100%)'
                                  : posterTheme === 'royal'
                                    ? 'linear-gradient(180deg, #f3e8ff 0%, #ffffff 35%, #ede9fe 70%, #ddd6fe 100%)'
                                    : 'linear-gradient(180deg, #e0f2fe 0%, #ffffff 35%, #e0e7ff 70%, #bae6fd 100%)',
                          boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
                        }}
                      >
                        <div className="pt-3 px-3 text-center relative z-10">
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <div className="w-13 h-13 rounded-full bg-white p-0.5 shadow-md border border-amber-300 overflow-hidden shrink-0">
                              <img src={brand.logoUrl || '/logo.png'} alt="School Logo" className="w-full h-full object-contain" />
                            </div>
                            <div className="flex-1 text-center px-1">
                              <h2 className="text-[14px] font-black text-[#1E1B4B] tracking-tight leading-tight uppercase font-serif">
                                {brand.schoolName}
                              </h2>
                              {brand.city && (
                                <div className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full bg-[#E11D48] text-white text-[9px] font-black uppercase tracking-wider shadow-xs">
                                  {brand.city.toUpperCase()}
                                </div>
                              )}
                            </div>
                            <div className="w-12 h-12 rounded-2xl bg-amber-50/90 border border-amber-200 flex flex-col items-center justify-center text-center p-1 shadow-xs shrink-0">
                              <span className="text-lg leading-none">🏫</span>
                              <span className="text-[8px] font-black text-amber-800 uppercase leading-none mt-0.5">SCHOOL</span>
                            </div>
                          </div>

                          <div className="relative mt-1.5 mb-1">
                            <span className="absolute -top-2 left-4 text-xs">🦋</span>
                            <span className="absolute -top-1 right-5 text-xs">✨</span>
                            <div className="text-center">
                              <span
                                className="block text-[30px] font-black italic tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-[#DB2777] via-[#E11D48] to-[#EA580C] leading-none"
                                style={{ fontFamily: "'Brush Script MT', cursive, sans-serif" }}
                              >
                                Happy Birthday
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="px-3 flex items-center justify-between gap-2.5 my-auto relative z-10">
                          <div className="relative w-36 h-46 rounded-2xl overflow-hidden shadow-xl border-3 border-white bg-slate-100 shrink-0">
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
                            <div className="w-full py-1.5 px-2 rounded-xl bg-gradient-to-r from-[#831843] via-[#9D174D] to-[#831843] text-white shadow-md border border-amber-300">
                              <p className="text-[11px] font-black uppercase tracking-wider truncate leading-tight">
                                # {selectedPosterStudent.name} ★
                              </p>
                            </div>
                            <div className="w-full py-1 px-2 rounded-lg bg-[#15803D] text-white shadow-xs">
                              <p className="text-[10px] font-black leading-tight">
                                Class: {selectedPosterStudent.className}
                              </p>
                            </div>
                            <div className="w-full p-1.5 rounded-xl bg-white/95 border-2 border-pink-300 shadow-xs flex flex-col items-center">
                              <div className="text-base leading-none">🎂</div>
                              <span className="text-[8px] font-black text-slate-500 uppercase mt-0.5">Date of Birth</span>
                              <span className="text-[11px] font-black text-[#E11D48] leading-tight">
                                {selectedPosterStudent.birthDay}{' '}
                                {MONTH_NAMES[selectedPosterStudent.birthMonth - 1]?.slice(0, 3)}{' '}
                                {selectedPosterStudent.birthYear}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="px-3 pb-3 text-center relative z-10 space-y-1.5">
                          <div className="px-2">
                            <p className="text-[10px] font-extrabold text-[#1E293B] leading-tight">
                              May God bless you with good health, happiness and success in your life.
                            </p>
                            <p
                              className="text-xs font-black text-[#DB2777] italic mt-0.5"
                              style={{ fontFamily: "'Brush Script MT', cursive, sans-serif" }}
                            >
                              Have a Wonderful Birthday!
                            </p>
                          </div>
                          <div className="flex items-center justify-between px-2 pt-0.5">
                            <div className="text-xl leading-none">💐</div>
                            <div className="text-xs font-bold text-amber-700">🎉 🌟 ✨</div>
                            <div className="text-xl leading-none">🎁</div>
                          </div>
                          <div className="w-full py-1.5 px-2 rounded-xl bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#1E3A8A] text-white shadow-md border border-amber-300">
                            <p className="text-[8px] font-black text-amber-300 uppercase tracking-wider leading-tight">
                              Best Wishes from
                            </p>
                            <p className="text-[9px] font-black text-white uppercase tracking-wider leading-tight mt-0.2">
                              ★ {brand.shortName} Management & Staff ★
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-400 text-center mt-2 font-medium">
                    {activePreviewTab === 'custom'
                      ? 'This poster appears automatically inside the mobile app'
                      : '9:16 Aspect Ratio optimized for WhatsApp Status & Mobile Screen'}
                  </p>
                </div>

                {/* Right Column: Controls */}
                <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between overflow-y-auto space-y-4">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                      <div>
                        <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                          <Cake className="w-5 h-5 text-pink-600" />
                          <span>Student Birthday Poster Manager</span>
                        </h3>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">
                          {selectedPosterStudent.name} • Class {selectedPosterStudent.className} (ID: {selectedPosterStudent.rollNo})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPosterStudent(null);
                          setPosterUploadFile(null);
                          setPosterUploadPreview(null);
                        }}
                        className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <input
                      ref={posterFileInputRef}
                      type="file"
                      accept="image/png, image/jpeg, image/jpg, image/webp"
                      onChange={handleFileSelect}
                      className="hidden"
                    />

                    {/* Section 1: Upload Outside Poster */}
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-pink-50/70 via-rose-50/40 to-purple-50/50 border border-pink-200/80 space-y-3 mb-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-sm flex items-center justify-center">
                            <Upload className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-xs font-black text-slate-900">Upload Outside Designed Poster</h4>
                            <p className="text-[10px] text-slate-500 font-medium">Canva, Photoshop, or Gallery Image (JPG/PNG)</p>
                          </div>
                        </div>
                        {selectedPosterStudent.birthdayPosterUrl && (
                          <Badge variant="success">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Active on App</span>
                          </Badge>
                        )}
                      </div>

                      {selectedPosterStudent.birthdayPosterUrl && !posterUploadFile && (
                        <div className="p-3 rounded-xl bg-white/90 border border-emerald-200 text-xs text-emerald-900 space-y-2">
                          <div className="flex items-center gap-2">
                            <PartyPopper className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span className="font-semibold">
                              A custom birthday poster is active and will automatically pop up in the mobile app on their birthday.
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="success"
                              onClick={() => handleDownloadDirectPoster(selectedPosterStudent)}
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => posterFileInputRef.current?.click()}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Change</span>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setConfirmDeleteStudentId(selectedPosterStudent.id)}
                              className="text-rose-700 border-rose-200 hover:bg-rose-50 hover:text-rose-800 hover:border-rose-300"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </Button>
                          </div>
                        </div>
                      )}

                      <div
                        onClick={() => posterFileInputRef.current?.click()}
                        className="border-2 border-dashed border-pink-300 hover:border-pink-500 bg-white/80 rounded-2xl p-4 text-center cursor-pointer transition-all hover:bg-white group"
                      >
                        <ImagePlus className="w-7 h-7 text-pink-500 mx-auto mb-1 group-hover:scale-110 transition-transform" />
                        <p className="text-xs font-black text-slate-800">
                          {posterUploadFile ? posterUploadFile.name : 'Click here to select a Birthday Poster'}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {posterUploadFile
                            ? `${(posterUploadFile.size / 1024).toFixed(1)} KB selected`
                            : 'Supports JPEG, JPG, PNG (Recommended 9:16 Portrait)'}
                        </p>
                      </div>

                      {posterUploadFile && (
                        <div className="flex items-center gap-2 pt-1">
                          <Button
                            type="button"
                            onClick={() => handleUploadCustomPoster(selectedPosterStudent.id)}
                            disabled={isUploadingPoster}
                            className="flex-1 bg-gradient-to-r from-pink-600 to-rose-600 hover:opacity-95 shadow-md shadow-pink-600/20"
                          >
                            <Upload className={cn('w-4 h-4', isUploadingPoster && 'animate-bounce')} />
                            <span>{isUploadingPoster ? 'Uploading Poster...' : 'Upload & Set for Mobile App'}</span>
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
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

                    {/* Section 2: System 9:16 Designer */}
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/70 via-violet-50/40 to-blue-50/50 border border-indigo-200/80 space-y-3 mb-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm flex items-center justify-center">
                            <Palette className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-xs font-black text-slate-900">Or Use System 9:16 Designer</h4>
                            <p className="text-[10px] text-slate-500 font-medium">Auto-generated template with logo & student photo</p>
                          </div>
                        </div>
                        <Badge variant="default">System</Badge>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                          <span>Choose Template Theme:</span>
                          <span className="text-[10px] text-indigo-600 font-black capitalize">{posterTheme}</span>
                        </label>
                        <div className="grid grid-cols-5 gap-1.5">
                          {[
                            { id: 'garden', label: 'Garden', color: 'from-emerald-300 to-green-100' },
                            { id: 'festive', label: 'Festive', color: 'from-pink-300 to-rose-100' },
                            { id: 'gold', label: 'Gold', color: 'from-amber-300 to-yellow-100' },
                            { id: 'royal', label: 'Royal', color: 'from-purple-300 to-violet-100' },
                            { id: 'sky', label: 'Sky', color: 'from-sky-300 to-blue-100' },
                          ].map((th) => (
                            <button
                              key={th.id}
                              type="button"
                              onClick={() => {
                                setPosterTheme(th.id as typeof posterTheme);
                                setActivePreviewTab('system');
                              }}
                              className={cn(
                                'h-9 rounded-xl bg-gradient-to-br border-2 transition-all flex items-center justify-center cursor-pointer',
                                th.color,
                                posterTheme === th.id ? 'border-indigo-600 scale-105 shadow-md' : 'border-white'
                              )}
                            >
                              <span className="text-[9.5px] font-black text-slate-800">{th.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Button
                          type="button"
                          onClick={handleSaveSystemPosterToApp}
                          disabled={isUploadingPoster}
                          size="sm"
                          className="h-9"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                          <span>Set as App Poster</span>
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={handleDownloadPosterImage}
                          disabled={isDownloadingPoster}
                          size="sm"
                          className="h-9"
                        >
                          <Download className={cn('w-3.5 h-3.5', isDownloadingPoster && 'animate-bounce')} />
                          <span>Download 9:16 HD</span>
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Actions */}
                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleSendWish(selectedPosterStudent)}
                      className="flex-1 bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 hover:border-emerald-300"
                    >
                      <MessageCircle className="w-4 h-4 text-emerald-600" />
                      <span>Send Wish on WhatsApp</span>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setSelectedPosterStudent(null);
                        setPosterUploadFile(null);
                        setPosterUploadPreview(null);
                      }}
                    >
                      Close
                    </Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── MODAL 2: CONFIRM DELETE POSTER (SHADCN ALERT DIALOG) ── */}
        <ConfirmDialog
          open={Boolean(confirmDeleteStudentId)}
          onOpenChange={(open) => {
            if (!open) setConfirmDeleteStudentId(null);
          }}
          title="Remove Birthday Poster?"
          description="This will remove the active birthday poster from the student profile and disable the mobile app birthday popup."
          confirmText="Remove Poster"
          cancelText="Cancel"
          variant="destructive"
          onConfirm={() => {
            if (confirmDeleteStudentId) {
              return executeDeleteCustomPoster(confirmDeleteStudentId);
            }
          }}
        />

        {/* ── MODAL 3: WHATSAPP WISH TEMPLATE CUSTOMIZER ── */}
        <AnimatePresence>
          {isTemplateModalOpen && (
            <motion.div
              key="template-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 8 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="bg-white rounded-[26px] p-6 max-w-lg w-full shadow-2xl border border-slate-200/80 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-sm flex items-center justify-center">
                      <Settings2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900">Customize WhatsApp Template</h3>
                      <p className="text-xs text-slate-400 font-medium">Click a variable chip below to insert it</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsTemplateModalOpen(false)}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Clickable Placeholder Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['{name}', '{class}', '{age}'] as const).map((token) => (
                    <button
                      key={token}
                      type="button"
                      onClick={() => setWishTemplate((prev) => `${prev}${token}`)}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      + {token}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">Message Template:</label>
                  <textarea
                    rows={6}
                    value={wishTemplate}
                    onChange={(e) => setWishTemplate(e.target.value)}
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-pink-400 focus:ring-4 focus:ring-pink-500/10 leading-relaxed"
                  />
                </div>

                {/* Live Preview */}
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 mb-1">
                    Live Preview
                  </p>
                  <p className="text-[11.5px] text-slate-700 whitespace-pre-line leading-relaxed max-h-28 overflow-y-auto">
                    {wishTemplate
                      .replace(/{name}/g, previewSampleName)
                      .replace(/{class}/g, previewSampleClass)
                      .replace(/{age}/g, previewSampleAge)}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="secondary"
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
                    type="button"
                    size="sm"
                    onClick={() => {
                      localStorage.setItem('jy_bday_wish_template', wishTemplate);
                      setIsTemplateModalOpen(false);
                      toast.success('Wish message template saved!');
                    }}
                    className="bg-gradient-to-r from-pink-600 to-rose-600 hover:opacity-95 shadow-sm shadow-pink-600/20"
                  >
                    Save Template
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── MODAL 4: CALENDAR DATE DETAILS ── */}
        <AnimatePresence>
          {selectedDateDetails && (
            <motion.div
              key="date-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 8 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="bg-white rounded-[26px] p-6 max-w-lg w-full shadow-2xl border border-slate-200/80 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                      <Cake className="w-4 h-4 text-pink-600" />
                      <span>
                        {MONTH_NAMES[selectedDateDetails.month - 1]} {selectedDateDetails.day} Birthdays
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">
                      {selectedDateDetails.students.length} student{selectedDateDetails.students.length === 1 ? '' : 's'} celebrating
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDateDetails(null)}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
                  {selectedDateDetails.students.map((st) => (
                    <div
                      key={st.id}
                      className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between gap-3 hover:bg-white transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <StudentBirthdayAvatar
                          photoUrl={st.photoUrl}
                          name={st.name}
                          sizeClass="w-10 h-10 rounded-full"
                          textSize="text-sm"
                        />
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-slate-900 truncate">{st.name}</h4>
                          <p className="text-xs text-slate-500 font-medium">
                            {st.className} • Turning {st.ageTurning}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <SimpleTooltip content="Send WhatsApp wish" side="top">
                          <button
                            type="button"
                            onClick={() => handleSendWish(st)}
                            className="p-2 rounded-xl bg-[#25D366] text-white hover:bg-[#20ba59] transition-colors cursor-pointer"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </button>
                        </SimpleTooltip>
                        <SimpleTooltip content="Open Poster Designer" side="top">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDateDetails(null);
                              handleOpenPosterModal(st);
                            }}
                            className="p-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                          >
                            <Palette className="w-4 h-4" />
                          </button>
                        </SimpleTooltip>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </TooltipProvider>
  );
};

export default StudentBirthdayPage;
