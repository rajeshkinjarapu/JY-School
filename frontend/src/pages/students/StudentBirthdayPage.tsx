import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { toPng } from 'html-to-image';
import {
  ArrowRight,
  ArrowUpDown,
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
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Label,
  PageContainer,
  SaaSPageHeader,
  SearchInput,
  Sheet,
  SkeletonCard,
  SkeletonTable,
  StatCard,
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
    accentStrip: 'bg-gradient-to-r from-rose-500 to-pink-500',
    stageBg: 'bg-gradient-to-b from-rose-50/90 via-pink-50/60 to-white dark:from-rose-950/35 dark:via-slate-900 dark:to-slate-900',
    badgeSoft: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
    monogram: 'from-rose-500 to-pink-600',
    pillText: 'text-rose-700 dark:text-rose-300',
  },
  {
    accentStrip: 'bg-gradient-to-r from-indigo-500 to-violet-500',
    stageBg: 'bg-gradient-to-b from-indigo-50/90 via-violet-50/60 to-white dark:from-indigo-950/35 dark:via-slate-900 dark:to-slate-900',
    badgeSoft: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
    monogram: 'from-indigo-500 to-violet-600',
    pillText: 'text-indigo-700 dark:text-indigo-300',
  },
  {
    accentStrip: 'bg-gradient-to-r from-amber-500 to-orange-500',
    stageBg: 'bg-gradient-to-b from-amber-50/90 via-orange-50/50 to-white dark:from-amber-950/35 dark:via-slate-900 dark:to-slate-900',
    badgeSoft: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    monogram: 'from-amber-500 to-orange-600',
    pillText: 'text-amber-700 dark:text-amber-300',
  },
  {
    accentStrip: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    stageBg: 'bg-gradient-to-b from-emerald-50/90 via-teal-50/50 to-white dark:from-emerald-950/35 dark:via-slate-900 dark:to-slate-900',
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
        'relative overflow-hidden flex items-center justify-center select-none',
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
            className="absolute inset-0 w-full h-full object-cover blur-xl scale-125 opacity-25 pointer-events-none"
          />
          <img
            src={resolvedUrl}
            alt={name}
            onError={() => setHasError(true)}
            className="relative z-10 w-full h-full object-contain p-2 drop-shadow-[0_6px_14px_rgba(15,23,42,0.12)] transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        </>
      ) : (
        <div className="relative z-10 flex flex-col items-center justify-center p-4 text-center">
          <div
            className={cn(
              'w-16 h-16 rounded-2xl bg-gradient-to-br flex items-center justify-center text-white text-2xl font-bold shadow-md ring-4 ring-white dark:ring-slate-800',
              palette.monogram,
            )}
          >
            {initial}
          </div>
          <span className="mt-2.5 px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-800/90 text-[10px] font-medium uppercase tracking-wider text-[var(--ds-fg-muted)] border border-[var(--ds-border)]">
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
        'relative overflow-hidden border border-[var(--ds-border)] bg-[var(--ds-surface-muted)] shrink-0 flex items-center justify-center',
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
            'w-full h-full bg-gradient-to-br flex items-center justify-center text-white text-xs font-semibold',
            gradientClass,
          )}
        >
          {initial}
        </div>
      )}
    </div>
  );
};

/* ── Editorial 4-Layout Birthday Celebration Card ── */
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
    ? 'Today'
    : isTomorrow
      ? 'Tomorrow'
      : `In ${student.daysLeft ?? 0}d`;
  const dobLabel = `${String(student.birthDay).padStart(2, '0')} ${MONTH_NAMES[student.birthMonth - 1]?.slice(0, 3)} ${student.birthYear}`;

  const actionRow = (
    <div className="flex items-center gap-1.5 pt-3 border-t border-[var(--ds-border)]">
      <Button
        variant={isWishSent ? 'secondary' : 'outline'}
        size="sm"
        onClick={(e) => {
          e.stopPropagation();
          onSendWish(student);
        }}
        className={cn(
          'flex-1 h-8 text-xs',
          isWishSent
            ? 'text-emerald-700 bg-emerald-50 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
            : 'text-emerald-700 border-emerald-200/80 hover:bg-emerald-50 hover:border-emerald-300 dark:text-emerald-300 dark:border-emerald-500/30 dark:hover:bg-emerald-500/10',
        )}
      >
        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">{isWishSent ? 'Wish Sent' : 'WhatsApp'}</span>
      </Button>

      {student.birthdayPosterUrl ? (
        <>
          <Tooltip content="Download active HD poster">
            <Button
              variant="primary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onDownloadPoster(student);
              }}
              className="h-8 px-2.5 text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Poster</span>
            </Button>
          </Tooltip>
          <Tooltip content="Edit or replace poster">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Edit poster"
              onClick={(e) => {
                e.stopPropagation();
                onOpenPoster(student);
              }}
            >
              <Edit3 className="w-3.5 h-3.5" />
            </Button>
          </Tooltip>
        </>
      ) : (
        <Button
          variant="primary"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onOpenPoster(student);
          }}
          className="flex-1 h-8 text-xs"
        >
          <ImagePlus className="w-3.5 h-3.5" />
          <span>Poster</span>
        </Button>
      )}
    </div>
  );

  // LAYOUT: Poster (Full Bleed Editorial)
  if (layout === 'poster') {
    return (
      <Card
        interactive
        onClick={() => onSelectStudent(student)}
        className="group overflow-hidden flex flex-col justify-between cursor-pointer h-full"
      >
        <div className="relative">
          <StudentPortrait
            photoUrl={student.photoUrl}
            name={student.name}
            paletteIndex={index}
            className="w-full h-52"
          />
          <div className="absolute top-2.5 inset-x-2.5 z-20 flex items-center justify-between gap-1.5">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full bg-white/95 dark:bg-slate-900/90 border border-[var(--ds-border)] px-2 py-0.5 text-[10px] font-semibold shadow-xs backdrop-blur-sm',
                palette.pillText,
              )}
            >
              {isTodayCard && <Sparkles className="w-3 h-3" />}
              <span>{statusLabel}</span>
            </span>
            <Badge variant="default" className="bg-white/95 dark:bg-slate-900/90 ds-tabular shadow-xs">
              {student.ageTurning} yrs
            </Badge>
          </div>
          {student.birthdayPosterUrl && (
            <Badge
              variant="success"
              dot
              className="absolute bottom-2.5 right-2.5 z-20 shadow-xs bg-white/95 dark:bg-slate-900/90"
            >
              Poster Live
            </Badge>
          )}
        </div>

        <div className="p-4 flex flex-col gap-3">
          <div>
            <h4
              className="text-sm font-semibold tracking-tight text-[var(--ds-fg)] truncate"
              title={student.name}
            >
              {student.name}
            </h4>
            <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[var(--ds-fg-muted)]">
              <span className="truncate">{student.className}</span>
              <span className="ds-tabular shrink-0">{dobLabel}</span>
            </div>
          </div>
          {actionRow}
        </div>
      </Card>
    );
  }

  // LAYOUT: Split (Portrait + Info Side-by-Side)
  if (layout === 'split') {
    return (
      <Card
        interactive
        onClick={() => onSelectStudent(student)}
        className="group overflow-hidden flex flex-col justify-between p-3.5 gap-3 cursor-pointer h-full"
      >
        <div className="flex items-stretch gap-3 flex-1 min-h-0">
          <div className="w-[52%] shrink-0 rounded-xl overflow-hidden border border-[var(--ds-border)]">
            <StudentPortrait
              photoUrl={student.photoUrl}
              name={student.name}
              paletteIndex={index}
              className="w-full h-40"
            />
          </div>

          <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
            <div className="space-y-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium',
                  palette.badgeSoft,
                )}
              >
                {isTodayCard && <Sparkles className="w-2.5 h-2.5" />}
                <span>{statusLabel}</span>
              </span>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[var(--ds-fg-muted)] font-medium">
                  Turning
                </p>
                <p className="text-xl font-bold tracking-tight text-[var(--ds-fg)] ds-tabular leading-tight">
                  {student.ageTurning} yrs
                </p>
              </div>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div className="rounded-lg bg-[var(--ds-surface-muted)] px-2 py-1">
                <p className="text-[9px] uppercase tracking-wider text-[var(--ds-fg-muted)]">Class</p>
                <p className="font-semibold text-[var(--ds-fg)] truncate">{student.className}</p>
              </div>
              <div className="rounded-lg bg-[var(--ds-surface-muted)] px-2 py-1">
                <p className="text-[9px] uppercase tracking-wider text-[var(--ds-fg-muted)]">DOB</p>
                <p className="font-medium text-[var(--ds-fg)] ds-tabular truncate">{dobLabel}</p>
              </div>
            </div>
          </div>
        </div>

        <h4 className="text-sm font-semibold tracking-tight text-[var(--ds-fg)] truncate" title={student.name}>
          {student.name}
        </h4>
        {actionRow}
      </Card>
    );
  }

  // LAYOUT: Royal (Soft Framed Portrait)
  if (layout === 'royal') {
    return (
      <Card
        interactive
        onClick={() => onSelectStudent(student)}
        className={cn(
          'group overflow-hidden flex flex-col justify-between p-3 gap-3 cursor-pointer h-full',
          palette.stageBg,
        )}
      >
        <div className="flex items-center justify-between gap-2 px-0.5">
          <Badge variant="default" className={cn('bg-white/90 dark:bg-slate-900/90', palette.pillText)}>
            {isTodayCard && <Sparkles className="w-3 h-3" />}
            <span>{statusLabel}</span>
          </Badge>
          <span className="text-[11px] font-semibold text-[var(--ds-fg-muted)] ds-tabular">
            Age {student.ageTurning}
          </span>
        </div>

        <div className="rounded-xl bg-[var(--ds-surface)] p-1.5 border border-[var(--ds-border)] shadow-[var(--ds-shadow-xs)]">
          <StudentPortrait
            photoUrl={student.photoUrl}
            name={student.name}
            paletteIndex={index}
            className="w-full h-40 rounded-lg"
          />
        </div>

        <div className="rounded-xl bg-[var(--ds-surface)] border border-[var(--ds-border)] p-3 flex flex-col gap-3">
          <div>
            <h4 className="text-sm font-semibold tracking-tight text-[var(--ds-fg)] truncate" title={student.name}>
              {student.name}
            </h4>
            <p className="mt-0.5 text-xs text-[var(--ds-fg-muted)] ds-tabular truncate">
              {student.className} · {dobLabel}
            </p>
          </div>
          {actionRow}
        </div>
      </Card>
    );
  }

  // LAYOUT: Studio (Default Clean Lovable Card)
  return (
    <Card
      interactive
      onClick={() => onSelectStudent(student)}
      className="group overflow-hidden flex flex-col justify-between cursor-pointer h-full"
    >
      <div className={cn('h-1 w-full', palette.accentStrip)} />

      <div className="p-3 pb-0">
        <div className="relative rounded-xl overflow-hidden border border-[var(--ds-border)]">
          <StudentPortrait
            photoUrl={student.photoUrl}
            name={student.name}
            paletteIndex={index}
            className="w-full h-44"
          />
          <div className="absolute top-2 inset-x-2 z-20 flex items-center justify-between gap-1.5">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full bg-white/95 dark:bg-slate-900/90 border border-[var(--ds-border)] px-2 py-0.5 text-[10px] font-semibold shadow-xs backdrop-blur-sm',
                palette.pillText,
              )}
            >
              {isTodayCard && <Sparkles className="w-2.5 h-2.5" />}
              <span>{statusLabel}</span>
            </span>
            <span className="rounded-full bg-slate-900/80 text-white px-2 py-0.5 text-[10px] font-semibold ds-tabular backdrop-blur-sm">
              {student.ageTurning} yrs
            </span>
          </div>
          {student.birthdayPosterUrl && (
            <Badge
              variant="success"
              dot
              className="absolute bottom-2 right-2 z-20 bg-white/95 dark:bg-slate-900/90 shadow-xs"
            >
              App Poster
            </Badge>
          )}
        </div>
      </div>

      <div className="p-4 pt-3 flex-1 flex flex-col justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold tracking-tight text-[var(--ds-fg)] truncate" title={student.name}>
            {student.name}
          </h4>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <Badge variant="primary" className="truncate max-w-[55%]">
              {student.className}
            </Badge>
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ds-fg-muted)] ds-tabular shrink-0">
              <Calendar className="w-3 h-3" />
              {dobLabel}
            </span>
          </div>
        </div>
        {actionRow}
      </div>
    </Card>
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
      if (selectedPosterStudent && selectedPosterStudent.id === studentId) {
        setSelectedPosterStudent((prev) => (prev ? { ...prev, birthdayPosterUrl: newPosterUrl } : null));
      }
      if (profileStudent && profileStudent.id === studentId) {
        setProfileStudent((prev) => (prev ? { ...prev, birthdayPosterUrl: newPosterUrl } : null));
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
      if (profileStudent && profileStudent.id === studentId) {
        setProfileStudent((prev) => (prev ? { ...prev, birthdayPosterUrl: null } : null));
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
      if (profileStudent && profileStudent.id === selectedPosterStudent.id) {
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

  const toggleSort = (key: DirectorySortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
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
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const rows = listToPrint
      .map(
        (s, idx) => `
      <tr>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${idx + 1}</td>
        <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">${s.name}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${s.className}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${s.rollNo}</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${s.ageTurning} Years</td>
        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${s.fatherPhone || s.phone || '-'}</td>
      </tr>
    `,
      )
      .join('');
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

  return (
    <div className="ds-canvas flex flex-col h-full min-h-0 overflow-hidden">
      {/* ── 1. Clean Lovable-Style SaaS Page Header ── */}
      <SaaSPageHeader
        title="Student Birthdays"
        subtitle="Celebrate students, craft 9:16 mobile app posters, and send parent wishes."
        icon={<Cake className="w-4 h-4" />}
        badge={
          stats.todayCount > 0 ? (
            <Badge variant="destructive" dot className="ds-tabular">
              {stats.todayCount} Today
            </Badge>
          ) : (
            <Badge variant="default" className="ds-tabular">
              {MONTH_NAMES[currentMonthIdx - 1]}
            </Badge>
          )
        }
        actions={
          <>
            <Tooltip content="Customize WhatsApp birthday message">
              <Button variant="outline" size="sm" onClick={() => setIsTemplateModalOpen(true)}>
                <Settings2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Wish Template</span>
              </Button>
            </Tooltip>

            <Tooltip content="Print morning assembly announcement sheet">
              <Button variant="primary" size="sm" onClick={handlePrintAssemblySheet}>
                <Printer className="w-3.5 h-3.5" />
                <span>Assembly List</span>
              </Button>
            </Tooltip>

            <Tooltip content="Refresh birthday records">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Refresh birthdays"
                disabled={isFetching}
                onClick={() => {
                  refetch();
                  toast.success('Birthdays refreshed');
                }}
              >
                <RefreshCw className={cn('w-3.5 h-3.5', isFetching && 'animate-spin')} />
              </Button>
            </Tooltip>
          </>
        }
      />

      {/* ── Scrollable Workspace Body ── */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        <PageContainer className="space-y-5">
          {/* ── 2. Bento KPI Strip (Click any card to filter) ── */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5"
          >
            <StatCard
              label="Today"
              value={stats.todayCount}
              icon={<PartyPopper className="w-4 h-4" />}
              tone="destructive"
              hint={stats.todayCount > 0 ? 'Tap to celebrate' : 'No celebrations today'}
              onClick={() => setActiveTab('today')}
              className={cn(activeTab === 'today' && 'ring-2 ring-rose-500/35 border-rose-300 dark:border-rose-500/50')}
            />
            <StatCard
              label="Tomorrow"
              value={stats.tomorrowCount}
              icon={<Clock className="w-4 h-4" />}
              tone="warning"
              hint="Prepare posters ahead"
              onClick={() => {
                setActiveTab('upcoming');
                setUpcomingDaysFilter(1);
              }}
              className={cn(
                activeTab === 'upcoming' &&
                  upcomingDaysFilter === 1 &&
                  'ring-2 ring-amber-500/35 border-amber-300 dark:border-amber-500/50',
              )}
            />
            <StatCard
              label="This Week"
              value={stats.upcomingWeekCount}
              icon={<Calendar className="w-4 h-4" />}
              tone="primary"
              hint="Next 7 days"
              onClick={() => {
                setActiveTab('upcoming');
                if (upcomingDaysFilter === 1) setUpcomingDaysFilter(7);
              }}
              className={cn(
                activeTab === 'upcoming' &&
                  upcomingDaysFilter !== 1 &&
                  'ring-2 ring-indigo-500/35 border-indigo-300 dark:border-indigo-500/50',
              )}
            />
            <StatCard
              label={MONTH_NAMES[currentMonthIdx - 1]}
              value={stats.monthCount}
              icon={<Gift className="w-4 h-4" />}
              tone="info"
              hint="Monthly calendar"
              onClick={() => setActiveTab('calendar')}
              className={cn(activeTab === 'calendar' && 'ring-2 ring-sky-500/35 border-sky-300 dark:border-sky-500/50')}
            />
            <StatCard
              label="All Students"
              value={stats.totalRegistered}
              icon={<Users className="w-4 h-4" />}
              tone="success"
              hint="Full birthday directory"
              onClick={() => setActiveTab('directory')}
              className={cn(
                'col-span-2 sm:col-span-1',
                activeTab === 'directory' && 'ring-2 ring-emerald-500/35 border-emerald-300 dark:border-emerald-500/50',
              )}
            />
          </motion.div>

          {/* ── 3. Unified Calm Control Toolbar ── */}
          <Card className="p-3.5 sm:px-4 flex flex-col gap-3">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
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
                  className="h-9 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] px-3 text-xs font-medium text-[var(--ds-fg)] shadow-[var(--ds-shadow-xs)] outline-none focus:border-[var(--ds-primary)] focus:ring-2 focus:ring-[var(--ds-ring)] cursor-pointer sm:min-w-[155px]"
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

            {/* Contextual Secondary Filters */}
            {(activeTab === 'today' || activeTab === 'upcoming') && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-[var(--ds-border)]">
                <div className="flex items-center gap-2 flex-wrap">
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
                    <p className="text-xs text-[var(--ds-fg-muted)]">
                      Click any student card to inspect parent details, phone number, or manage poster.
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ds-fg-muted)]">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <SkeletonCard className="h-72" />
                <SkeletonCard className="h-72" />
                <SkeletonCard className="h-72" />
                <SkeletonCard className="h-72" />
              </div>
            )
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              {/* ── TODAY & UPCOMING GRID ── */}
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
                        <Card className="p-5">
                          <EmptyState
                            icon={<Cake className="w-6 h-6 text-rose-500" />}
                            title={
                              isToday
                                ? 'No birthdays today'
                                : `No birthdays ${upcomingDaysFilter === 1 ? 'tomorrow' : `in the next ${upcomingDaysFilter} days`}`
                            }
                            description={
                              isToday
                                ? stats.tomorrowCount > 0
                                  ? `${stats.tomorrowCount} student${stats.tomorrowCount === 1 ? ' is' : 's are'} celebrating tomorrow. Jump ahead to prepare posters and wishes.`
                                  : 'No celebrations scheduled for today. Browse upcoming birthdays or the monthly calendar to plan ahead.'
                                : 'Try expanding the range to 14 or 30 days, or clear your active class and search filters.'
                            }
                            action={
                              isToday ? (
                                <>
                                  {stats.tomorrowCount > 0 && (
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      onClick={() => {
                                        setActiveTab('upcoming');
                                        setUpcomingDaysFilter(1);
                                      }}
                                    >
                                      <Sparkles className="w-3.5 h-3.5" />
                                      View Tomorrow ({stats.tomorrowCount})
                                      <ArrowRight className="w-3.5 h-3.5" />
                                    </Button>
                                  )}
                                  <Button
                                    variant={stats.tomorrowCount > 0 ? 'outline' : 'primary'}
                                    size="sm"
                                    onClick={() => {
                                      setActiveTab('upcoming');
                                      setUpcomingDaysFilter(30);
                                    }}
                                  >
                                    Upcoming ({upcomingList.length})
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setActiveTab('calendar')}
                                  >
                                    <CalendarDays className="w-3.5 h-3.5" />
                                    {MONTH_NAMES[currentMonthIdx - 1]} Calendar
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={() => setUpcomingDaysFilter(30)}
                                  >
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
                              )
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
                              <span className="font-semibold text-[var(--ds-fg)]">
                                {showAllCards
                                  ? `1–${totalItems}`
                                  : `${(safePage - 1) * perPage + 1}–${Math.min(safePage * perPage, totalItems)}`}
                              </span>{' '}
                              of <span className="font-semibold text-[var(--ds-fg)]">{totalItems}</span> students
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
                                        'w-8 h-8 rounded-lg text-xs font-semibold ds-tabular transition-colors cursor-pointer',
                                        pageNum === safePage
                                          ? 'bg-[var(--ds-primary)] text-white shadow-[var(--ds-shadow-xs)]'
                                          : 'border border-[var(--ds-border)] bg-[var(--ds-surface)] text-[var(--ds-fg-muted)] hover:bg-[var(--ds-surface-muted)] hover:text-[var(--ds-fg)]',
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

              {/* ── MONTHLY CALENDAR VIEW ── */}
              {activeTab === 'calendar' && (
                <motion.div
                  key={`calendar-${calendarMonth}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="space-y-4"
                >
                  <Card className="p-2 flex items-center gap-1 overflow-x-auto">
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
                            'relative px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer shrink-0 flex items-center gap-1.5',
                            isSelected ? 'text-white' : 'text-[var(--ds-fg-muted)] hover:text-[var(--ds-fg)]',
                          )}
                        >
                          {isSelected && (
                            <motion.span
                              layoutId="bday-month-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                              className="absolute inset-0 rounded-xl bg-[var(--ds-primary)] shadow-[var(--ds-shadow-xs)]"
                            />
                          )}
                          <span className="relative z-10">{mName.slice(0, 3)}</span>
                          <span
                            className={cn(
                              'relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ds-tabular',
                              isSelected
                                ? 'bg-white/20 text-white'
                                : count > 0
                                  ? 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary)]'
                                  : 'bg-[var(--ds-surface-muted)] text-[var(--ds-fg-subtle)]',
                            )}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </Card>

                  <Card className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[var(--ds-primary-soft)] text-[var(--ds-primary)] flex items-center justify-center">
                          <CalendarDays className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold tracking-tight text-[var(--ds-fg)]">
                            {MONTH_NAMES[calendarMonth - 1]} Birthday Roster
                          </h3>
                          <p className="text-xs text-[var(--ds-fg-muted)]">
                            Click any highlighted date to open the celebration drawer.
                          </p>
                        </div>
                      </div>
                      <Badge variant="default" className="ds-tabular">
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
                              'min-h-[92px] rounded-xl p-2.5 text-left transition-all flex flex-col justify-between border',
                              hasBirthdays
                                ? 'bg-rose-50/45 dark:bg-rose-500/10 border-rose-200/80 dark:border-rose-500/30 hover:border-rose-300 hover:shadow-[var(--ds-shadow-xs)] cursor-pointer'
                                : 'bg-[var(--ds-surface-muted)]/45 border-[var(--ds-border)]/70 cursor-default',
                              isTodayDate && 'ring-2 ring-[var(--ds-primary)] border-[var(--ds-primary)]',
                            )}
                          >
                            <div className="flex items-center justify-between gap-1 w-full">
                              <span
                                className={cn(
                                  'text-xs font-semibold ds-tabular',
                                  isTodayDate
                                    ? 'rounded-md bg-[var(--ds-primary)] px-1.5 py-0.5 text-white'
                                    : hasBirthdays
                                      ? 'text-rose-700 dark:text-rose-300'
                                      : 'text-[var(--ds-fg-subtle)]',
                                )}
                              >
                                {day}
                              </span>
                              {hasBirthdays && (
                                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold flex items-center justify-center ds-tabular">
                                  {studentsOnDay.length}
                                </span>
                              )}
                            </div>

                            {hasBirthdays ? (
                              <div className="mt-2 space-y-1 w-full">
                                {studentsOnDay.slice(0, 2).map((s) => (
                                  <p
                                    key={s.id}
                                    className="text-[10.5px] font-medium text-[var(--ds-fg)] bg-[var(--ds-surface)] border border-[var(--ds-border)] rounded-md px-1.5 py-0.5 truncate"
                                  >
                                    {s.name.split(' ')[0]}
                                  </p>
                                ))}
                                {studentsOnDay.length > 2 && (
                                  <p className="text-[10px] font-semibold text-rose-600 dark:text-rose-300 pl-0.5">
                                    +{studentsOnDay.length - 2} more
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="text-[10px] text-[var(--ds-fg-subtle)]">—</span>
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
                  <Card className="overflow-hidden">
                    {/* Directory Toolbar */}
                    <div className="px-5 py-3.5 border-b border-[var(--ds-border)] flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={directoryMonth}
                          onChange={(e) => setDirectoryMonth(e.target.value)}
                          className="h-8 rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface)] px-2.5 text-xs font-medium text-[var(--ds-fg)] outline-none focus:border-[var(--ds-primary)] cursor-pointer"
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
                          className="h-8 rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface)] px-2.5 text-xs font-medium text-[var(--ds-fg)] outline-none focus:border-[var(--ds-primary)] cursor-pointer"
                        >
                          <option value="all">All Genders</option>
                          <option value="MALE">Boys Only</option>
                          <option value="FEMALE">Girls Only</option>
                        </select>
                      </div>

                      <Button variant="outline" size="sm" onClick={handleExportExcel}>
                        <Download className="w-3.5 h-3.5 text-emerald-600" />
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
                              className="p-3 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] hover:bg-[var(--ds-surface-hover)] flex items-center justify-between gap-2.5 cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <StudentAvatar photoUrl={student.photoUrl} name={student.name} sizeClass="w-10 h-10 rounded-full" />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-[var(--ds-fg)] truncate">{student.name}</p>
                                  <p className="text-[11px] text-[var(--ds-fg-muted)] ds-tabular truncate">
                                    {student.className} · {MONTH_NAMES[student.birthMonth - 1]?.slice(0, 3)} {student.birthDay}, {student.birthYear}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label="Send WhatsApp wish"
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
                                  aria-label="Manage poster"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenPosterModal(student);
                                  }}
                                  className="text-[var(--ds-primary)]"
                                >
                                  <ImagePlus className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>

                    {/* Desktop Crisp SaaS Table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[var(--ds-surface-muted)]/65 border-b border-[var(--ds-border)] text-[11px] font-semibold uppercase tracking-wider text-[var(--ds-fg-muted)]">
                            <th className="py-3 px-5">
                              <button
                                type="button"
                                onClick={() => toggleSort('name')}
                                className="inline-flex items-center gap-1 hover:text-[var(--ds-fg)] cursor-pointer"
                              >
                                Student
                                <ArrowUpDown className="w-3 h-3" />
                              </button>
                            </th>
                            <th className="py-3 px-3">
                              <button
                                type="button"
                                onClick={() => toggleSort('className')}
                                className="inline-flex items-center gap-1 hover:text-[var(--ds-fg)] cursor-pointer"
                              >
                                Class
                                <ArrowUpDown className="w-3 h-3" />
                              </button>
                            </th>
                            <th className="py-3 px-3">Roll No</th>
                            <th className="py-3 px-3">
                              <button
                                type="button"
                                onClick={() => toggleSort('dob')}
                                className="inline-flex items-center gap-1 hover:text-[var(--ds-fg)] cursor-pointer"
                              >
                                Date of Birth
                                <ArrowUpDown className="w-3 h-3" />
                              </button>
                            </th>
                            <th className="py-3 px-3">
                              <button
                                type="button"
                                onClick={() => toggleSort('ageTurning')}
                                className="inline-flex items-center gap-1 hover:text-[var(--ds-fg)] cursor-pointer"
                              >
                                Age
                                <ArrowUpDown className="w-3 h-3" />
                              </button>
                            </th>
                            <th className="py-3 px-3">Poster</th>
                            <th className="py-3 px-3">Contact</th>
                            <th className="py-3 px-5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--ds-border)] text-[13px]">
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
                                className="hover:bg-[var(--ds-surface-muted)]/50 transition-colors cursor-pointer"
                              >
                                <td className="py-3 px-5">
                                  <div className="flex items-center gap-2.5">
                                    <StudentAvatar photoUrl={student.photoUrl} name={student.name} sizeClass="w-8 h-8 rounded-full" />
                                    <div className="min-w-0">
                                      <p className="font-medium text-[var(--ds-fg)] truncate">{student.name}</p>
                                      <p className="text-[11px] text-[var(--ds-fg-muted)]">{student.gender || 'Student'}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-[var(--ds-fg)] font-medium">{student.className}</td>
                                <td className="py-3 px-3 text-[var(--ds-fg-muted)] ds-tabular">{student.rollNo}</td>
                                <td className="py-3 px-3 text-[var(--ds-fg)] ds-tabular">
                                  {MONTH_NAMES[student.birthMonth - 1]?.slice(0, 3)} {student.birthDay}, {student.birthYear}
                                </td>
                                <td className="py-3 px-3">
                                  <Badge variant="primary" className="ds-tabular">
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
                                <td className="py-3 px-3 text-[var(--ds-fg-muted)] ds-tabular">
                                  {student.phone || student.fatherPhone || student.motherPhone || '—'}
                                </td>
                                <td className="py-3 px-5">
                                  <div
                                    className="flex items-center justify-end gap-1"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Tooltip content="Send WhatsApp wish">
                                      <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        aria-label="Send WhatsApp wish"
                                        onClick={() => handleSendWish(student)}
                                        className="text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/15"
                                      >
                                        <MessageCircle className="w-3.5 h-3.5" />
                                      </Button>
                                    </Tooltip>
                                    {student.birthdayPosterUrl && (
                                      <Tooltip content="Download active HD poster">
                                        <Button
                                          variant="ghost"
                                          size="icon-sm"
                                          aria-label="Download poster"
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
                                        aria-label="Manage poster"
                                        onClick={() => handleOpenPosterModal(student)}
                                        className="text-[var(--ds-primary)]"
                                      >
                                        {student.birthdayPosterUrl ? (
                                          <Edit3 className="w-3.5 h-3.5" />
                                        ) : (
                                          <Upload className="w-3.5 h-3.5" />
                                        )}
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
        </PageContainer>
      </div>

      {/* ── DRAWER 1: Student Quick Profile Sheet ── */}
      <Sheet
        open={Boolean(profileStudent)}
        onOpenChange={(open) => {
          if (!open) setProfileStudent(null);
        }}
        title={profileStudent?.name}
        description={
          profileStudent
            ? `${profileStudent.className} · Roll No ${profileStudent.rollNo}`
            : undefined
        }
        footer={
          profileStudent ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSendWish(profileStudent)}
                className="text-emerald-700 border-emerald-200 hover:bg-emerald-50 dark:text-emerald-300"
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
              <StudentPortrait
                photoUrl={profileStudent.photoUrl}
                name={profileStudent.name}
                paletteIndex={profileStudent.birthDay}
                className="w-full h-56"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-muted)]/50 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ds-fg-muted)]">
                  Date of Birth
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--ds-fg)] ds-tabular">
                  {String(profileStudent.birthDay).padStart(2, '0')}{' '}
                  {MONTH_NAMES[profileStudent.birthMonth - 1]?.slice(0, 3)} {profileStudent.birthYear}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-muted)]/50 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ds-fg-muted)]">
                  Turning Age
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--ds-fg)] ds-tabular">
                  {profileStudent.ageTurning} Years
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--ds-border)] divide-y divide-[var(--ds-border)] text-sm">
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-xs text-[var(--ds-fg-muted)] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  Father
                </span>
                <span className="text-xs font-medium text-[var(--ds-fg)]">
                  {profileStudent.fatherName || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-xs text-[var(--ds-fg-muted)] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  Mother
                </span>
                <span className="text-xs font-medium text-[var(--ds-fg)]">
                  {profileStudent.motherName || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-xs text-[var(--ds-fg-muted)] flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  Parent Phone
                </span>
                <span className="text-xs font-semibold text-[var(--ds-fg)] ds-tabular">
                  {profileStudent.phone || profileStudent.fatherPhone || profileStudent.motherPhone || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-xs text-[var(--ds-fg-muted)]">Mobile App Poster</span>
                {profileStudent.birthdayPosterUrl ? (
                  <Badge variant="success" dot>
                    Active
                  </Badge>
                ) : (
                  <Badge variant="default">Not Set</Badge>
                )}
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
        title={
          selectedDateDetails
            ? `${MONTH_NAMES[selectedDateDetails.month - 1]} ${selectedDateDetails.day} Birthdays`
            : undefined
        }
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
                className="p-3 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] hover:bg-[var(--ds-surface-muted)]/40 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <StudentAvatar photoUrl={st.photoUrl} name={st.name} sizeClass="w-10 h-10 rounded-full" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--ds-fg)] truncate">{st.name}</p>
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
                      aria-label="Send WhatsApp wish"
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
                      aria-label="Open Poster Studio"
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
                className="text-emerald-700 border-emerald-200 hover:bg-emerald-50 dark:text-emerald-300"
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
            {/* Left Live Preview Stage (Dot Grid) */}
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
                    <div className="relative rounded-2xl overflow-hidden shadow-[var(--ds-shadow-md)] border border-[var(--ds-border)] max-h-[480px] w-[280px] bg-slate-950 flex items-center justify-center">
                      <img
                        src={posterUploadPreview || getPhotoUrl(selectedPosterStudent.birthdayPosterUrl)}
                        alt="Birthday Poster Preview"
                        className="w-full h-full object-contain max-h-[480px]"
                      />
                      <Badge
                        variant="success"
                        dot
                        className="absolute top-2.5 left-2.5 bg-white/95 dark:bg-slate-900/90 shadow-xs"
                      >
                        {posterUploadPreview ? 'Ready to Upload' : 'Active on App'}
                      </Badge>
                    </div>
                  ) : (
                    <div className="w-[280px] h-[420px] rounded-2xl border border-dashed border-[var(--ds-border-strong)] bg-[var(--ds-surface)] flex flex-col items-center justify-center text-center p-6">
                      <div className="w-12 h-12 rounded-2xl bg-[var(--ds-primary-soft)] text-[var(--ds-primary)] flex items-center justify-center mb-3">
                        <ImagePlus className="w-6 h-6" />
                      </div>
                      <h4 className="text-sm font-semibold text-[var(--ds-fg)]">No Custom Poster Yet</h4>
                      <p className="text-xs text-[var(--ds-fg-muted)] mt-1 max-w-[210px] leading-relaxed">
                        Upload a designed Canva/Photoshop poster on the right, or switch to the 9:16 System Canvas.
                      </p>
                    </div>
                  )
                ) : (
                  /* Official 9:16 Exportable Poster Canvas */
                  <div
                    ref={posterRef}
                    className="w-[300px] h-[534px] rounded-2xl overflow-hidden relative shadow-[var(--ds-shadow-md)] flex flex-col justify-between text-slate-800 select-none shrink-0"
                    style={{ background: activePosterThemeObj.bg }}
                  >
                    <div className="pt-3 px-3 text-center relative z-10">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <div className="w-[46px] h-[46px] rounded-full bg-white p-0.5 shadow-sm border border-amber-300 overflow-hidden shrink-0">
                          <img
                            src={brand.logoUrl || '/logo.png'}
                            alt="School Logo"
                            className="w-full h-full object-contain"
                          />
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
                          <span className="text-[7px] font-bold text-amber-800 uppercase leading-none mt-0.5">
                            SCHOOL
                          </span>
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
                          <p className="text-[9.5px] font-bold leading-tight">
                            Class: {selectedPosterStudent.className}
                          </p>
                        </div>
                        <div className="w-full p-1.5 rounded-xl bg-white/95 border border-pink-300 flex flex-col items-center">
                          <span className="text-sm leading-none">🎂</span>
                          <span className="text-[7.5px] font-bold text-slate-500 uppercase mt-0.5">
                            Date of Birth
                          </span>
                          <span className="text-[10px] font-bold text-[#E11D48] leading-tight ds-tabular">
                            {selectedPosterStudent.birthDay}{' '}
                            {MONTH_NAMES[selectedPosterStudent.birthMonth - 1]?.slice(0, 3)}{' '}
                            {selectedPosterStudent.birthYear}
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
                        <p className="text-[7.5px] font-bold text-amber-300 uppercase tracking-wider leading-tight">
                          Best Wishes from
                        </p>
                        <p className="text-[8.5px] font-bold text-white uppercase tracking-wider leading-tight mt-0.5">
                          {brand.shortName} Management & Staff
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <p className="text-[11px] text-[var(--ds-fg-muted)] text-center">
                {activePreviewTab === 'custom'
                  ? 'Displays automatically inside the student mobile app on their birthday.'
                  : '9:16 Portrait ratio — ideal for WhatsApp Status & mobile popups.'}
              </p>
            </div>

            {/* Right Controls Column */}
            <div className="md:col-span-6 space-y-4">
              <input
                ref={posterFileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/jpg, image/webp"
                onChange={handleFileSelect}
                className="hidden"
              />

              {/* Section 1: Upload Outside Poster */}
              <div className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300 flex items-center justify-center shrink-0">
                      <Upload className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-[var(--ds-fg)]">Upload Custom Poster</h4>
                      <p className="text-[11px] text-[var(--ds-fg-muted)]">Canva, Photoshop, or Gallery (JPG/PNG)</p>
                    </div>
                  </div>
                  {selectedPosterStudent.birthdayPosterUrl && (
                    <Badge variant="success" dot>
                      Active
                    </Badge>
                  )}
                </div>

                {selectedPosterStudent.birthdayPosterUrl && !posterUploadFile && (
                  <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/30 p-3 space-y-2.5">
                    <p className="text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Active poster will automatically appear inside the mobile app on this student's birthday.</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button variant="primary" size="sm" onClick={() => handleDownloadDirectPoster(selectedPosterStudent)}>
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => posterFileInputRef.current?.click()}>
                        <Edit3 className="w-3.5 h-3.5" />
                        Replace
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmDeleteStudentId(selectedPosterStudent.id)}
                        className="text-rose-600 border-rose-200 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </Button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => posterFileInputRef.current?.click()}
                  className="w-full rounded-xl border border-dashed border-[var(--ds-border-strong)] hover:border-[var(--ds-primary)] bg-[var(--ds-surface-muted)]/50 hover:bg-[var(--ds-primary-soft)]/40 p-5 text-center cursor-pointer transition-colors"
                >
                  <ImagePlus className="w-6 h-6 text-[var(--ds-primary)] mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-[var(--ds-fg)]">
                    {posterUploadFile ? posterUploadFile.name : 'Click to choose a birthday poster image'}
                  </p>
                  <p className="text-[11px] text-[var(--ds-fg-muted)] mt-0.5 ds-tabular">
                    {posterUploadFile
                      ? `${(posterUploadFile.size / 1024).toFixed(1)} KB selected`
                      : 'JPG, PNG, or WebP (Recommended 9:16 Portrait)'}
                  </p>
                </button>

                {posterUploadFile && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      loading={isUploadingPoster}
                      onClick={() => handleUploadCustomPoster(selectedPosterStudent.id)}
                      className="flex-1"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {isUploadingPoster ? 'Uploading...' : 'Upload & Set for App'}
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

              {/* Section 2: System 9:16 Theme Generator */}
              <div className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[var(--ds-primary-soft)] text-[var(--ds-primary)] flex items-center justify-center shrink-0">
                      <Palette className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-[var(--ds-fg)]">System 9:16 Generator</h4>
                      <p className="text-[11px] text-[var(--ds-fg-muted)]">Auto-built with school logo & student photo</p>
                    </div>
                  </div>
                  <Badge variant="primary">5 Themes</Badge>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <Label className="mb-0">Template Theme</Label>
                    <span className="text-[11px] font-medium text-[var(--ds-primary)] capitalize">{posterTheme}</span>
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
                          posterTheme === th.id
                            ? 'border-[var(--ds-primary)] ring-2 ring-[var(--ds-ring)]'
                            : 'border-white dark:border-slate-700',
                        )}
                      >
                        <span className="text-[10px] font-semibold text-slate-800">{th.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    variant="primary"
                    size="sm"
                    loading={isUploadingPoster}
                    onClick={handleSaveSystemPosterToApp}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Set as App Poster
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    loading={isDownloadingPoster}
                    onClick={handleDownloadPosterImage}
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download 9:16 HD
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
          if (confirmDeleteStudentId) {
            return executeDeleteCustomPoster(confirmDeleteStudentId);
          }
        }}
      />

      {/* ── MODAL 3: WHATSAPP WISH TEMPLATE CUSTOMIZER ── */}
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
                className="rounded-lg border border-[var(--ds-border)] bg-[var(--ds-primary-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ds-primary)] hover:opacity-85 transition-opacity cursor-pointer"
              >
                + {token}
              </button>
            ))}
          </div>

          <div>
            <Label htmlFor="bday-wish-template">Message Template</Label>
            <Textarea
              id="bday-wish-template"
              rows={6}
              value={wishTemplate}
              onChange={(e) => setWishTemplate(e.target.value)}
            />
          </div>

          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-500/10 p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 mb-1">
              Live Preview
            </p>
            <p className="text-xs text-[var(--ds-fg)] whitespace-pre-line leading-relaxed max-h-32 overflow-y-auto">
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
