import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit2,
  Plus,
  Sun,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { AttendanceNavTabs } from './AttendanceNavTabs';
import { SCHOOL_NAME, getSchoolBranding } from '../../config/branding';

type AuditScope = 'staff' | 'student';

interface HolidayItem {
  id: string;
  title: string;
  category: string;
  note: string;
  startDate: string;
  endDate: string;
  targetRoles: string;
}

interface RecordedMonthItem {
  year: number;
  month: number;
  workingDays: number;
  recordCount: number;
}

interface StudentAuditData {
  totalClasses: number;
  classes: { id: string; label: string; studentCount: number }[];
  markedByDate: Record<string, { markedClasses: number; markedStudents: number; classIds: string[] }>;
  recordedMonths: RecordedMonthItem[];
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const formatLocalYMD = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const getRecordYMD = (rawDate: string): string => {
  if (!rawDate) return '';
  const str = String(rawDate);
  if (str.includes('T00:00:00')) return str.split('T')[0];
  return formatLocalYMD(new Date(rawDate));
};

const extractArray = <T = any>(res: any): T[] => {
  const payload = res?.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const parseHolidayDescription = (desc?: string | null): { category: string; note: string } | null => {
  if (!desc || !desc.startsWith('HOLIDAY:')) return null;
  const raw = desc.replace('HOLIDAY:', '').trim();
  const sepIdx = raw.indexOf(' - ');
  if (sepIdx !== -1) {
    return {
      category: raw.slice(0, sepIdx).trim() || 'OTHER',
      note: raw.slice(sepIdx + 3).trim(),
    };
  }
  return { category: raw || 'OTHER', note: '' };
};

export const AttendanceMissingDatesPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialScope: AuditScope =
    searchParams.get('scope') === 'student' ? 'student' : 'staff';

  const now = new Date();
  const [auditScope, setAuditScope] = useState<AuditScope>(initialScope);
  const [selectedYear, setSelectedYear] = useState<number>(() => {
    const qy = Number(searchParams.get('year'));
    return qy > 2020 && qy < 2100 ? qy : now.getFullYear();
  });
  const [selectedMonth, setSelectedMonth] = useState<number>(() => {
    const qm = Number(searchParams.get('month'));
    return qm >= 1 && qm <= 12 ? qm - 1 : now.getMonth();
  });

  const [loading, setLoading] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Staff records state
  const [staffRecords, setStaffRecords] = useState<any[]>([]);
  const [staffRecordedMonths, setStaffRecordedMonths] = useState<RecordedMonthItem[]>([]);
  const [staffCount, setStaffCount] = useState<number>(0);

  // Student audit state
  const [studentAudit, setStudentAudit] = useState<StudentAuditData>({
    totalClasses: 0,
    classes: [],
    markedByDate: {},
    recordedMonths: [],
  });

  // Shared holidays state (/api/events)
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [holidayModal, setHolidayModal] = useState<{
    id?: string;
    startDate: string;
    endDate: string;
    title: string;
    category: string;
    note: string;
    targetRoles: string;
  } | null>(null);
  const [savingHoliday, setSavingHoliday] = useState(false);
  const [selectedInspectYmd, setSelectedInspectYmd] = useState<string | null>(null);

  const [schoolInfo, setSchoolInfo] = useState<{ name: string; address: string }>(() => {
    const b = getSchoolBranding();
    return {
      name: b.schoolName,
      address: b.address,
    };
  });

  useEffect(() => {
    const qsScope = searchParams.get('scope');
    if (qsScope === 'student' || qsScope === 'staff') {
      setAuditScope(qsScope);
    }
  }, [searchParams]);

  const handleSwitchScope = (next: AuditScope) => {
    setAuditScope(next);
    setSelectedInspectYmd(null);
    const params = new URLSearchParams(searchParams);
    params.set('scope', next);
    setSearchParams(params, { replace: true });
  };

  const fetchHolidays = async () => {
    try {
      const res: any = await api.get('/api/events');
      const list = extractArray(res);
      const mapped: HolidayItem[] = [];
      for (const ev of list) {
        const parsed = parseHolidayDescription(ev.description);
        if (!parsed) continue;
        const startYmd = getRecordYMD(ev.startDate);
        const endYmd = ev.endDate ? getRecordYMD(ev.endDate) : startYmd;
        mapped.push({
          id: ev.id,
          title: ev.title || 'School Holiday',
          category: parsed.category,
          note: parsed.note,
          startDate: startYmd,
          endDate: endYmd >= startYmd ? endYmd : startYmd,
          targetRoles: ev.targetRoles || 'STUDENT,TEACHER',
        });
      }
      setHolidays(mapped);
    } catch {
      // ignore fallback
    }
  };

  const fetchAuditData = async () => {
    setLoading(true);
    try {
      if (auditScope === 'staff') {
        const [recRes, monthsRes, teachersRes]: any = await Promise.all([
          api.get('/api/teacher-attendance', {
            params: { month: selectedMonth + 1, year: selectedYear },
          }),
          api.get('/api/teacher-attendance/recorded-months').catch(() => ({ data: {} })),
          api.get('/api/teachers', { params: { limit: 500 } }).catch(() => ({ data: [] })),
        ]);
        setStaffRecords(extractArray(recRes));
        setStaffCount(extractArray(teachersRes).length);
        const mPayload = monthsRes?.data?.data || monthsRes?.data || {};
        if (Array.isArray(mPayload.months)) {
          setStaffRecordedMonths(mPayload.months);
        }
      } else {
        const res: any = await api.get('/api/attendance/month-audit', {
          params: { month: selectedMonth + 1, year: selectedYear },
        });
        const d = res?.data?.data || res?.data || {};
        setStudentAudit({
          totalClasses: Number(d.totalClasses || 0),
          classes: Array.isArray(d.classes) ? d.classes : [],
          markedByDate: d.markedByDate && typeof d.markedByDate === 'object' ? d.markedByDate : {},
          recordedMonths: Array.isArray(d.recordedMonths) ? d.recordedMonths : [],
        });
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load attendance audit');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHolidays();
    api
      .get('/api/settings')
      .then((res: any) => {
        const s = res?.data?.data || res?.data || {};
        if (s.schoolName || s.schoolAddress || s.headerAddress) {
          setSchoolInfo((prev) => ({
            name: s.schoolName || prev.name,
            address: s.schoolAddress || s.headerAddress || prev.address,
          }));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchAuditData();
  }, [auditScope, selectedMonth, selectedYear]);

  // Expand holidays applicable to selected scope into a YYYY-MM-DD map
  const holidayByYmd = useMemo(() => {
    const map: Record<string, HolidayItem> = {};
    const targetRoleToken = auditScope === 'staff' ? 'TEACHER' : 'STUDENT';
    for (const h of holidays) {
      const roles = (h.targetRoles || '').toUpperCase();
      const applies =
        !roles || roles.includes('ALL') || roles.includes(targetRoleToken);
      if (!applies || !h.startDate) continue;

      const cur = new Date(`${h.startDate}T00:00:00`);
      const end = new Date(`${h.endDate || h.startDate}T00:00:00`);
      let guard = 0;
      while (cur <= end && guard < 90) {
        const ymd = formatLocalYMD(cur);
        map[ymd] = h;
        cur.setDate(cur.getDate() + 1);
        guard++;
      }
    }
    return map;
  }, [holidays, auditScope]);

  // Build day-by-day audit model for selected month
  const monthAudit = useMemo(() => {
    const todayYmd = formatLocalYMD(new Date());
    const daysCount = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const firstWeekday = new Date(selectedYear, selectedMonth, 1).getDay();

    const staffMarkedCountByYmd: Record<string, number> = {};
    if (auditScope === 'staff') {
      const seenByDay: Record<string, Set<string>> = {};
      for (const r of staffRecords) {
        const ymd = getRecordYMD(r.date);
        if (!ymd) continue;
        if (!seenByDay[ymd]) seenByDay[ymd] = new Set();
        if (r.teacherId) seenByDay[ymd].add(r.teacherId);
      }
      for (const [ymd, set] of Object.entries(seenByDay)) {
        staffMarkedCountByYmd[ymd] = set.size;
      }
    }

    type DayState = 'MARKED' | 'PARTIAL' | 'HOLIDAY' | 'UNMARKED' | 'SUNDAY' | 'UPCOMING';

    const dayItems = Array.from({ length: daysCount }, (_, i) => {
      const day = i + 1;
      const dObj = new Date(selectedYear, selectedMonth, day);
      const ymd = formatLocalYMD(dObj);
      const weekdayShort = WEEKDAYS[dObj.getDay()];
      const weekdayLong = dObj.toLocaleDateString('en-US', { weekday: 'long' });
      const isSunday = dObj.getDay() === 0;
      const isFuture = ymd > todayYmd;
      const holiday = holidayByYmd[ymd] || null;

      let markedClasses = 0;
      let markedStudents = 0;
      let markedClassIds: string[] = [];
      let markedStaffCount = 0;

      let state: DayState = 'UPCOMING';

      if (auditScope === 'staff') {
        markedStaffCount = staffMarkedCountByYmd[ymd] || 0;
        if (markedStaffCount > 0) {
          state = 'MARKED';
        } else if (holiday) {
          state = 'HOLIDAY';
        } else if (isSunday) {
          state = 'SUNDAY';
        } else if (!isFuture) {
          state = 'UNMARKED';
        }
      } else {
        const stuDay = studentAudit.markedByDate[ymd];
        markedClasses = stuDay?.markedClasses || 0;
        markedStudents = stuDay?.markedStudents || 0;
        markedClassIds = stuDay?.classIds || [];

        if (markedClasses > 0) {
          state =
            studentAudit.totalClasses > 0 && markedClasses < studentAudit.totalClasses && !holiday
              ? 'PARTIAL'
              : 'MARKED';
        } else if (holiday) {
          state = 'HOLIDAY';
        } else if (isSunday) {
          state = 'SUNDAY';
        } else if (!isFuture) {
          state = 'UNMARKED';
        }
      }

      const missingClasses =
        auditScope === 'student'
          ? studentAudit.classes.filter((c) => !markedClassIds.includes(c.id))
          : [];

      const diffMs = new Date(`${todayYmd}T00:00:00`).getTime() - new Date(`${ymd}T00:00:00`).getTime();
      const daysAgo = Math.round(diffMs / (1000 * 60 * 60 * 24));

      return {
        day,
        ymd,
        weekdayShort,
        weekdayLong,
        isSunday,
        isFuture,
        isToday: ymd === todayYmd,
        holiday,
        state,
        markedStaffCount,
        markedClasses,
        markedStudents,
        missingClasses,
        daysAgo,
      };
    });

    const markedDays = dayItems.filter((d) => d.state === 'MARKED' || d.state === 'PARTIAL');
    const partialDays = dayItems.filter((d) => d.state === 'PARTIAL');
    const unmarkedDays = dayItems.filter((d) => d.state === 'UNMARKED');
    const holidayDays = dayItems.filter((d) => d.state === 'HOLIDAY');
    const sundayDays = dayItems.filter((d) => d.state === 'SUNDAY');

    const monthPrefix = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;
    const uniqueMonthHolidaysMap = new Map<string, HolidayItem & { dayLabels: string[] }>();
    for (const d of dayItems) {
      if (!d.holiday) continue;
      if (!uniqueMonthHolidaysMap.has(d.holiday.id)) {
        uniqueMonthHolidaysMap.set(d.holiday.id, { ...d.holiday, dayLabels: [] });
      }
      uniqueMonthHolidaysMap.get(d.holiday.id)!.dayLabels.push(`${String(d.day).padStart(2, '0')} ${MONTHS[selectedMonth].slice(0, 3)}`);
    }
    const monthHolidaysList = Array.from(uniqueMonthHolidaysMap.values()).filter(
      (h) => h.dayLabels.length > 0 || h.startDate.startsWith(monthPrefix),
    );

    return {
      firstWeekday,
      dayItems,
      markedDays,
      partialDays,
      unmarkedDays,
      holidayDays,
      sundayDays,
      monthHolidaysList,
    };
  }, [auditScope, selectedYear, selectedMonth, staffRecords, studentAudit, holidayByYmd]);

  const recordedMonths = auditScope === 'staff' ? staffRecordedMonths : studentAudit.recordedMonths;

  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const openHolidayModal = (ymd: string) => {
    const existing = holidayByYmd[ymd];
    if (existing) {
      setHolidayModal({
        id: existing.id,
        startDate: existing.startDate,
        endDate: existing.endDate,
        title: existing.title,
        category: existing.category,
        note: existing.note,
        targetRoles: existing.targetRoles || 'STUDENT,TEACHER',
      });
    } else {
      setHolidayModal({
        startDate: ymd,
        endDate: ymd,
        title: '',
        category: 'FESTIVAL',
        note: '',
        targetRoles: 'STUDENT,TEACHER',
      });
    }
  };

  const handleSaveHolidayReason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayModal) return;
    if (!holidayModal.title.trim()) {
      toast.error('Please enter why this day is a holiday');
      return;
    }

    setSavingHoliday(true);
    try {
      const desc = `HOLIDAY:${holidayModal.category}${
        holidayModal.note.trim() ? ` - ${holidayModal.note.trim()}` : ''
      }`;
      const payload = {
        title: holidayModal.title.trim(),
        description: desc,
        startDate: holidayModal.startDate,
        endDate: holidayModal.endDate || holidayModal.startDate,
        allDay: true,
        targetRoles: holidayModal.targetRoles || 'STUDENT,TEACHER',
      };

      if (holidayModal.id) {
        await api.put(`/api/events/${holidayModal.id}`, payload);
        toast.success('Holiday reason updated!');
      } else {
        await api.post('/api/events', payload);
        toast.success('Holiday & reason saved!');
      }
      setHolidayModal(null);
      await fetchHolidays();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save holiday reason');
    } finally {
      setSavingHoliday(false);
    }
  };

  const handleDeleteHoliday = async (id: string, title: string) => {
    if (!window.confirm(`Remove holiday "${title}"?`)) return;
    try {
      await api.delete(`/api/events/${id}`);
      toast.success('Holiday removed');
      await fetchHolidays();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to remove holiday');
    }
  };

  const goToMarkDate = (ymd: string) => {
    if (auditScope === 'staff') {
      navigate(`/teacher-attendance?date=${ymd}`);
    } else {
      navigate(`/attendance/mark?date=${ymd}`);
    }
  };

  const handleDownloadAuditPdf = () => {
    setExportingPdf(true);
    const toastId = toast.loading('Generating Attendance Audit PDF...');
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const marginX = 12;
      const monthLabel = `${MONTHS[selectedMonth].toUpperCase()} ${selectedYear}`;
      const scopeLabel = auditScope === 'staff' ? 'STAFF ATTENDANCE' : 'STUDENT ATTENDANCE';

      doc.setFillColor(91, 33, 182);
      doc.rect(0, 0, pageWidth, 3.5, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(30, 27, 75);
      doc.text(schoolInfo.name.toUpperCase(), pageWidth / 2, 12, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(schoolInfo.address, pageWidth / 2, 17, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(91, 33, 182);
      doc.text(
        `${scopeLabel} AUDIT: UNMARKED DATES & HOLIDAYS (${monthLabel})`,
        pageWidth / 2,
        24,
        { align: 'center' },
      );

      // Summary Row
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(
        `Working Days Marked: ${monthAudit.markedDays.length}   |   Attendance Not Marked: ${monthAudit.unmarkedDays.length}   |   Declared Holidays: ${monthAudit.holidayDays.length}   |   Sundays: ${monthAudit.sundayDays.length}`,
        pageWidth / 2,
        30,
        { align: 'center' },
      );

      const unmarkedRows =
        monthAudit.unmarkedDays.length > 0
          ? monthAudit.unmarkedDays.map((d, idx) => [
              String(idx + 1),
              d.ymd,
              d.weekdayLong,
              d.isToday ? 'Today (Pending)' : `${d.daysAgo} day(s) ago`,
              'Attendance Not Marked & No Holiday Reason',
            ])
          : [['-', '-', '-', '-', 'All working days in this month are accounted for!']];

      autoTable(doc, {
        head: [['#', 'Date', 'Day', 'Pending Since', 'Audit Status']],
        body: unmarkedRows,
        startY: 35,
        theme: 'grid',
        margin: { left: marginX, right: marginX, bottom: 20 },
        styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2.3, textColor: [30, 27, 75] },
        headStyles: { fillColor: [225, 29, 72], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [255, 245, 247] },
      });

      const afterFirstY = ((doc as any).lastAutoTable?.finalY || 80) + 10;
      const holidayRows =
        monthAudit.monthHolidaysList.length > 0
          ? monthAudit.monthHolidaysList.map((h, i) => [
              String(i + 1),
              h.dayLabels.join(', '),
              h.title,
              h.category,
              h.note || '-',
            ])
          : [['-', '-', 'No holidays declared in this month', '-', '-']];

      autoTable(doc, {
        head: [['#', 'Date(s)', 'Holiday Reason / Occasion', 'Category', 'Details / Remarks']],
        body: holidayRows,
        startY: afterFirstY,
        theme: 'grid',
        margin: { left: marginX, right: marginX, bottom: 20 },
        styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2.3, textColor: [30, 27, 75] },
        headStyles: { fillColor: [180, 83, 9], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [255, 251, 235] },
        didDrawPage: (data: any) => {
          const h = doc.internal.pageSize.getHeight();
          doc.setFontSize(7.5);
          doc.setTextColor(100, 116, 139);
          doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, marginX, h - 8);
          doc.text(
            `Principal Signature: ___________________   Page ${data.pageNumber}`,
            pageWidth - marginX,
            h - 8,
            { align: 'right' },
          );
        },
      });

      doc.save(
        `JY_School_${auditScope === 'staff' ? 'Staff' : 'Student'}_Attendance_Audit_${MONTHS[selectedMonth]}_${selectedYear}.pdf`,
      );
      toast.success('Attendance Audit PDF downloaded!', { id: toastId });
    } catch (err: any) {
      toast.error('Failed to generate PDF: ' + (err?.message || 'Error'), { id: toastId });
    } finally {
      setExportingPdf(false);
    }
  };

  const inspectedDay = selectedInspectYmd
    ? monthAudit.dayItems.find((d) => d.ymd === selectedInspectYmd) || null
    : null;

  return (
    <div className="flex flex-col h-full bg-[#F4F7FC] text-slate-800 overflow-hidden">
      <PageHeader
        title="Attendance Audit & Unmarked Dates"
        icon={<AlertCircle className="w-5 h-5 text-white" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                navigate(auditScope === 'staff' ? '/teacher-attendance' : '/attendance')
              }
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{auditScope === 'staff' ? 'Staff Register' : 'Student Dashboard'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                openHolidayModal(
                  `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(
                    Math.min(new Date().getDate(), new Date(selectedYear, selectedMonth + 1, 0).getDate()),
                  ).padStart(2, '0')}`,
                )
              }
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Declare Holiday &amp; Reason</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadAuditPdf}
              disabled={exportingPdf}
              className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-[#1E1B4B] text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer transition-all disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-rose-600" />
              <span>{exportingPdf ? 'Generating...' : 'Audit PDF'}</span>
            </button>
          </div>
        }
      />

      <div className="flex-1 overflow-auto p-4 sm:p-6">
        <div className="w-full max-w-7xl mx-auto space-y-5 pb-10">
          {/* Student Sub-Tabs when in Student mode */}
          {auditScope === 'student' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <AttendanceNavTabs />
            </div>
          )}

          {/* Top Control Strip: Scope Switch (Staff vs Student) + Month Switcher */}
          <div className="bg-white rounded-[20px] border border-[#DDD7F3] shadow-[0_6px_22px_-6px_rgba(91,33,182,0.08)] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center p-1 bg-[#F4F2FC] rounded-xl border border-indigo-100">
              <button
                type="button"
                onClick={() => handleSwitchScope('staff')}
                className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                  auditScope === 'staff'
                    ? 'bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white shadow-sm'
                    : 'text-slate-600 hover:text-indigo-700'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Staff Attendance Audit</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchScope('student')}
                className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                  auditScope === 'student'
                    ? 'bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white shadow-sm'
                    : 'text-slate-600 hover:text-indigo-700'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Student Attendance Audit</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-[#FAF9FF] border border-[#DDD6FE] rounded-xl px-1.5 py-1">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1.5 rounded-lg hover:bg-white text-slate-600 cursor-pointer"
                  title="Previous Month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-3 text-xs font-black text-[#1E1B4B] min-w-[130px] text-center">
                  {MONTHS[selectedMonth]} {selectedYear}
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-1.5 rounded-lg hover:bg-white text-slate-600 cursor-pointer"
                  title="Next Month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Recorded Months Quick Selector Strip */}
          {recordedMonths.length > 0 && (
            <div className="bg-white rounded-2xl border border-indigo-100 px-4 py-2.5 flex flex-wrap items-center gap-2 shadow-2xs">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mr-1">
                <Calendar className="w-3.5 h-3.5 text-[#5B21B6]" />
                Saved Months in DB:
              </span>
              {recordedMonths.slice(0, 8).map((rm) => {
                const active = rm.year === selectedYear && rm.month - 1 === selectedMonth;
                return (
                  <button
                    key={`${rm.year}-${rm.month}`}
                    type="button"
                    onClick={() => {
                      setSelectedYear(rm.year);
                      setSelectedMonth(rm.month - 1);
                      setSelectedInspectYmd(null);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border cursor-pointer transition-all ${
                      active
                        ? 'bg-[#5B21B6] text-white border-[#5B21B6] shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50 hover:border-indigo-200'
                    }`}
                  >
                    {MONTHS[rm.month - 1]?.slice(0, 3)} {rm.year} ({rm.workingDays}d)
                  </button>
                );
              })}
            </div>
          )}

          {/* 4 Pastel Summary KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="relative overflow-hidden rounded-[20px] px-4 py-4 border bg-gradient-to-br from-[#E5FAEF] to-[#C2F2D9] border-[#ACEAD0] shadow-[0_6px_18px_-6px_rgba(15,23,42,0.10)]">
              <div className="relative z-10 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                    Attendance Marked
                  </p>
                  <p className="text-2xl font-black text-[#065F46] mt-0.5">
                    {monthAudit.markedDays.length} Days
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center text-white shadow-md">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[20px] px-4 py-4 border bg-gradient-to-br from-[#FFEFEF] to-[#FFD2D7] border-[#FFC0C7] shadow-[0_6px_18px_-6px_rgba(15,23,42,0.10)]">
              <div className="relative z-10 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                    Attendance Not Marked
                  </p>
                  <p className="text-2xl font-black text-[#BE123C] mt-0.5">
                    {monthAudit.unmarkedDays.length} Days
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#F43F5E] to-[#E11D48] flex items-center justify-center text-white shadow-md">
                  <AlertCircle className="w-5 h-5" />
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[20px] px-4 py-4 border bg-gradient-to-br from-[#FFFBEB] to-[#FDE68A]/70 border-[#FCD34D] shadow-[0_6px_18px_-6px_rgba(15,23,42,0.10)]">
              <div className="relative z-10 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                    Holidays (With Reason)
                  </p>
                  <p className="text-2xl font-black text-[#B45309] mt-0.5">
                    {monthAudit.holidayDays.length} Days
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center text-white shadow-md">
                  <Sun className="w-5 h-5" />
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[20px] px-4 py-4 border bg-gradient-to-br from-[#F1F5F9] to-[#E2E8F0] border-[#CBD5E1] shadow-[0_6px_18px_-6px_rgba(15,23,42,0.08)]">
              <div className="relative z-10 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                    Sundays
                  </p>
                  <p className="text-2xl font-black text-slate-700 mt-0.5">
                    {monthAudit.sundayDays.length} Days
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-500 to-slate-600 flex items-center justify-center text-white shadow-md">
                  <CalendarCheck className="w-5 h-5" />
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-[20px] border border-indigo-100 p-16 flex flex-col items-center justify-center">
              <LoadingSpinner size="lg" />
              <p className="text-xs font-bold text-slate-500 mt-3">
                Checking attendance records for {MONTHS[selectedMonth]} {selectedYear}...
              </p>
            </div>
          ) : (
            <>
              {/* Interactive Full-Month Visual Calendar */}
              <div className="bg-white rounded-[20px] border border-[#DDD7F3] shadow-[0_12px_32px_-6px_rgba(91,33,182,0.08)] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-indigo-100/80 bg-[#FAF9FF] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xs font-black uppercase tracking-wider text-[#1E1B4B] flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#5B21B6]" />
                      <span>
                        {auditScope === 'staff' ? 'Staff' : 'Student'} Attendance Calendar &bull;{' '}
                        {MONTHS[selectedMonth]} {selectedYear}
                      </span>
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                      Click any date tile to mark missing attendance or record/edit a holiday reason.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold">
                    <span className="px-2 py-0.5 rounded bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]">
                      Marked
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]">
                      Not Marked
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]">
                      Holiday + Reason
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                      Sunday
                    </span>
                  </div>
                </div>

                <div className="p-4 sm:p-5">
                  <div className="grid grid-cols-7 gap-2 mb-2">
                    {WEEKDAYS.map((wd) => (
                      <div
                        key={wd}
                        className={`text-center text-[11px] font-black uppercase tracking-wider py-1 ${
                          wd === 'Sun' ? 'text-rose-500' : 'text-slate-500'
                        }`}
                      >
                        {wd}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-2">
                    {Array.from({ length: monthAudit.firstWeekday }).map((_, idx) => (
                      <div key={`pad-${idx}`} className="min-h-[76px] rounded-xl bg-slate-50/40" />
                    ))}

                    {monthAudit.dayItems.map((d) => {
                      const isSelected = selectedInspectYmd === d.ymd;
                      const tileCls =
                        d.state === 'MARKED'
                          ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46] hover:bg-[#D1FAE5]'
                          : d.state === 'PARTIAL'
                            ? 'bg-sky-50 border-sky-300 text-sky-900 hover:bg-sky-100/80'
                            : d.state === 'UNMARKED'
                              ? 'bg-[#FFF1F2] border-[#FDA4AF] text-[#BE123C] hover:bg-[#FFE4E6] shadow-xs'
                              : d.state === 'HOLIDAY'
                                ? 'bg-[#FFFBEB] border-[#FCD34D] text-[#92400E] hover:bg-[#FEF3C7]'
                                : d.state === 'SUNDAY'
                                  ? 'bg-slate-50 border-slate-200 text-slate-500'
                                  : 'bg-white border-slate-100 text-slate-400';

                      return (
                        <button
                          key={d.ymd}
                          type="button"
                          onClick={() => setSelectedInspectYmd(isSelected ? null : d.ymd)}
                          className={`min-h-[78px] rounded-2xl border p-2 text-left flex flex-col justify-between transition-all cursor-pointer ${tileCls} ${
                            isSelected ? 'ring-2 ring-indigo-500 ring-offset-1' : ''
                          } ${d.isToday ? 'ring-2 ring-[#5B21B6]/50' : ''}`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-sm font-black leading-none">{d.day}</span>
                            {d.isToday && (
                              <span className="px-1.5 py-0.5 rounded bg-[#5B21B6] text-white text-[8px] font-black uppercase">
                                Today
                              </span>
                            )}
                          </div>

                          <div className="w-full space-y-0.5 mt-1">
                            {d.state === 'MARKED' && (
                              <div className="text-[10px] font-extrabold leading-tight truncate">
                                ✓ Marked
                                <span className="block text-[9px] font-semibold opacity-80">
                                  {auditScope === 'staff'
                                    ? `${d.markedStaffCount}/${staffCount || d.markedStaffCount} Staff`
                                    : `${d.markedClasses}/${studentAudit.totalClasses || d.markedClasses} Cls`}
                                </span>
                              </div>
                            )}
                            {d.state === 'PARTIAL' && (
                              <div className="text-[10px] font-extrabold leading-tight truncate text-sky-800">
                                {d.markedClasses}/{studentAudit.totalClasses} Cls
                                <span className="block text-[8.5px] text-rose-600 font-bold">
                                  {d.missingClasses.length} missed
                                </span>
                              </div>
                            )}
                            {d.state === 'UNMARKED' && (
                              <div className="text-[10px] font-black leading-tight text-rose-700">
                                ✕ Not Marked
                              </div>
                            )}
                            {d.state === 'HOLIDAY' && d.holiday && (
                              <div className="text-[9.5px] font-extrabold leading-tight truncate text-amber-900">
                                ☀ {d.holiday.title}
                              </div>
                            )}
                            {d.state === 'SUNDAY' && (
                              <div className="text-[9.5px] font-bold text-slate-400">Sunday</div>
                            )}
                            {d.state === 'UPCOMING' && (
                              <div className="text-[9px] font-semibold text-slate-400">Upcoming</div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick Selected Day Action Strip */}
                  {inspectedDay && (
                    <div className="mt-4 rounded-2xl border border-indigo-200 bg-[#FAF9FF] p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-xs font-black text-[#1E1B4B]">
                          {inspectedDay.ymd} ({inspectedDay.weekdayLong}) &mdash;{' '}
                          {inspectedDay.state === 'MARKED'
                            ? 'Attendance Marked'
                            : inspectedDay.state === 'PARTIAL'
                              ? `Partial Student Attendance (${inspectedDay.missingClasses.length} classes missed)`
                              : inspectedDay.state === 'HOLIDAY'
                                ? `Holiday: ${inspectedDay.holiday?.title}`
                                : inspectedDay.state === 'SUNDAY'
                                  ? 'Sunday'
                                  : inspectedDay.state === 'UNMARKED'
                                    ? 'Attendance Not Marked Yet'
                                    : 'Upcoming Date'}
                        </div>
                        {inspectedDay.holiday?.note && (
                          <p className="text-[11px] font-semibold text-amber-800">
                            Holiday Note: {inspectedDay.holiday.note}
                          </p>
                        )}
                        {inspectedDay.missingClasses.length > 0 && (
                          <p className="text-[11px] font-semibold text-rose-700">
                            Unmarked Classes:{' '}
                            {inspectedDay.missingClasses.map((c) => c.label).join(', ')}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!inspectedDay.isFuture && (
                          <button
                            type="button"
                            onClick={() => goToMarkDate(inspectedDay.ymd)}
                            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white text-xs font-extrabold cursor-pointer shadow-xs"
                          >
                            {inspectedDay.state === 'MARKED' ? 'Open Register →' : 'Mark Attendance →'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openHolidayModal(inspectedDay.ymd)}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-extrabold cursor-pointer"
                        >
                          {inspectedDay.holiday ? 'Edit Holiday Reason' : '+ Declare Holiday & Reason'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Split Panels: Missing Attendance Dates + Declared Holidays & Reasons */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Panel 1: Attendance Not Marked Dates */}
                <div className="bg-white rounded-[20px] border border-rose-200 shadow-[0_8px_24px_-6px_rgba(225,29,72,0.08)] overflow-hidden flex flex-col">
                  <div className="px-5 py-3.5 bg-rose-50/80 border-b border-rose-200/80 flex items-center justify-between gap-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-rose-900 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                      <span>
                        Attendance Not Marked Dates ({monthAudit.unmarkedDays.length})
                      </span>
                    </h3>
                    {monthAudit.partialDays.length > 0 && auditScope === 'student' && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                        +{monthAudit.partialDays.length} Partial Days
                      </span>
                    )}
                  </div>

                  {monthAudit.unmarkedDays.length === 0 ? (
                    <div className="p-8 text-center space-y-2">
                      <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                      <p className="text-sm font-extrabold text-emerald-800">
                        Zero Unmarked Working Days!
                      </p>
                      <p className="text-xs text-slate-500">
                        Every working day up to today in {MONTHS[selectedMonth]} {selectedYear} has either marked attendance or a declared holiday reason.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-rose-100 max-h-[380px] overflow-y-auto">
                      {monthAudit.unmarkedDays.map((d) => (
                        <div
                          key={d.ymd}
                          className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-rose-50/40 transition-colors"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-slate-900">
                                {String(d.day).padStart(2, '0')} {MONTHS[selectedMonth].slice(0, 3)} {selectedYear}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-extrabold">
                                {d.weekdayLong}
                              </span>
                              <span className="text-[10px] font-bold text-slate-500">
                                {d.isToday ? 'Today' : `${d.daysAgo}d ago`}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openHolidayModal(d.ymd)}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-[11px] font-extrabold cursor-pointer transition-colors"
                            >
                              + Holiday Reason
                            </button>
                            <button
                              type="button"
                              onClick={() => goToMarkDate(d.ymd)}
                              className="px-3 py-1 rounded-lg bg-[#5B21B6] hover:opacity-95 text-white text-[11px] font-extrabold cursor-pointer transition-all"
                            >
                              Mark Attendance →
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Panel 2: Declared Holidays & Reasons */}
                <div className="bg-white rounded-[20px] border border-amber-200 shadow-[0_8px_24px_-6px_rgba(217,119,6,0.08)] overflow-hidden flex flex-col">
                  <div className="px-5 py-3.5 bg-amber-50/85 border-b border-amber-200/80 flex items-center justify-between gap-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-amber-900 flex items-center gap-2">
                      <Sun className="w-4 h-4 text-amber-600" />
                      <span>
                        Declared Holidays &amp; Reasons ({monthAudit.monthHolidaysList.length})
                      </span>
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        openHolidayModal(
                          `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-01`,
                        )
                      }
                      className="text-[11px] font-extrabold text-amber-900 hover:underline cursor-pointer"
                    >
                      + Add Holiday
                    </button>
                  </div>

                  {monthAudit.monthHolidaysList.length === 0 ? (
                    <div className="p-8 text-center space-y-2">
                      <Sun className="w-10 h-10 text-amber-300 mx-auto" />
                      <p className="text-sm font-extrabold text-slate-700">
                        No Holidays Declared Yet
                      </p>
                      <p className="text-xs text-slate-500">
                        Click &ldquo;+ Holiday Reason&rdquo; next to any missed date if the school was closed on that day.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-amber-100 max-h-[380px] overflow-y-auto">
                      {monthAudit.monthHolidaysList.map((h) => (
                        <div
                          key={h.id}
                          className="px-5 py-3 flex items-start justify-between gap-2 hover:bg-amber-50/40 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-black">
                                {h.dayLabels.join(', ')}
                              </span>
                              <span className="text-xs font-black text-slate-900">
                                {h.title}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-white border border-amber-200 text-[9.5px] font-bold text-amber-700 uppercase">
                                {h.category}
                              </span>
                            </div>
                            {h.note && (
                              <p className="text-[11px] font-medium text-slate-600 mt-1">
                                {h.note}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openHolidayModal(h.startDate)}
                              className="p-1.5 rounded-lg hover:bg-amber-100 text-amber-700 cursor-pointer"
                              title="Edit Holiday Reason"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteHoliday(h.id, h.title)}
                              className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-600 cursor-pointer"
                              title="Delete Holiday"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* DECLARE / EDIT HOLIDAY REASON MODAL (LIGHT THEME) */}
      {holidayModal && (
        <div className="fixed inset-0 z-[200] bg-slate-500/25 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7]/60 border-b border-amber-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700">
                  <Sun className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    {holidayModal.id ? 'Edit Holiday Reason' : 'Declare Holiday & Reason'}
                  </h3>
                  <p className="text-[11px] font-semibold text-amber-800">
                    Record why attendance was not taken on this date
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHolidayModal(null)}
                className="p-1.5 rounded-full hover:bg-amber-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveHolidayReason} className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Quick Reason Presets
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { title: 'Second Saturday Holiday', cat: 'PUBLIC' },
                    { title: 'Festival Holiday', cat: 'FESTIVAL' },
                    { title: 'Heavy Rain / Weather Holiday', cat: 'WEATHER' },
                    { title: 'Government / Public Holiday', cat: 'NATIONAL' },
                    { title: 'School Annual Function Off', cat: 'EVENT' },
                  ].map((preset) => (
                    <button
                      key={preset.title}
                      type="button"
                      onClick={() =>
                        setHolidayModal((prev) =>
                          prev ? { ...prev, title: preset.title, category: preset.cat } : null,
                        )
                      }
                      className="px-2.5 py-1 rounded-full bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-[11px] font-bold text-slate-700 cursor-pointer transition-all"
                    >
                      {preset.title}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={holidayModal.startDate}
                    onChange={(e) =>
                      setHolidayModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              startDate: e.target.value,
                              endDate: prev.endDate < e.target.value ? e.target.value : prev.endDate,
                            }
                          : null,
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">End Date (Optional)</label>
                  <input
                    type="date"
                    value={holidayModal.endDate}
                    min={holidayModal.startDate}
                    onChange={(e) =>
                      setHolidayModal((prev) => (prev ? { ...prev, endDate: e.target.value } : null))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Holiday Reason / Occasion *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Deepavali, Collector Rain Holiday..."
                    value={holidayModal.title}
                    onChange={(e) =>
                      setHolidayModal((prev) => (prev ? { ...prev, title: e.target.value } : null))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Category</label>
                  <select
                    value={holidayModal.category}
                    onChange={(e) =>
                      setHolidayModal((prev) => (prev ? { ...prev, category: e.target.value } : null))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="FESTIVAL">Festival</option>
                    <option value="NATIONAL">National / Govt</option>
                    <option value="PUBLIC">Public / Bandh</option>
                    <option value="WEATHER">Rain / Weather</option>
                    <option value="EVENT">School Event</option>
                    <option value="VACATION">Vacation</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Applies To</label>
                <select
                  value={holidayModal.targetRoles}
                  onChange={(e) =>
                    setHolidayModal((prev) => (prev ? { ...prev, targetRoles: e.target.value } : null))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="STUDENT,TEACHER">Both Students &amp; Staff (Full School Holiday)</option>
                  <option value="TEACHER">Staff Only</option>
                  <option value="STUDENT">Students Only (Staff Working Day)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Additional Details / Circular Note (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Holiday declared as per District Collector order..."
                  value={holidayModal.note}
                  onChange={(e) =>
                    setHolidayModal((prev) => (prev ? { ...prev, note: e.target.value } : null))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setHolidayModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingHoliday}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] hover:opacity-95 text-white text-xs font-extrabold shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {savingHoliday ? 'Saving...' : holidayModal.id ? 'Update Holiday' : 'Save Holiday Reason'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceMissingDatesPage;
