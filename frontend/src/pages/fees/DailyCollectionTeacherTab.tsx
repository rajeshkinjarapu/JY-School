import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Layers,
  List,
  MessageCircle,
  Phone,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { shareFileNatively } from '../../utils/nativeShare';
import { SCHOOL_SHORT_NAME } from '../../config/branding';

interface DailyCollectionTeacherTabProps {
  students: any[];
  structures: any[];
  payments: any[];
  classes: any[];
  onPrintReceipt?: (paymentId: string) => void;
}

type DatePreset = 'TODAY' | 'YESTERDAY' | 'LAST_7_DAYS' | 'THIS_MONTH' | 'CUSTOM';
type ViewMode = 'GROUPED' | 'TABLE';

interface EnrichedDailyPayment {
  id: string;
  receiptNo: string;
  studentId: string;
  rollNo: string;
  studentName: string;
  fatherName: string;
  phone: string;
  classId: string;
  className: string;
  teacherKey: string;
  teacherName: string;
  teacherPhone: string;
  teacherEmpId: string;
  teacherPhoto: string;
  feeCategory: string;
  amountPaid: number;
  method: string;
  status: string;
  remarks: string;
  balanceDue: number;
  totalExpected: number;
  localDateKey: string;
  displayDate: string;
  displayTime: string;
  sortTimestamp: number;
}

interface TeacherCollectionGroup {
  teacherKey: string;
  teacherName: string;
  teacherPhone: string;
  teacherEmpId: string;
  teacherPhoto: string;
  classNames: string[];
  rows: EnrichedDailyPayment[];
  totalCollected: number;
  cashAmount: number;
  upiAmount: number;
  otherAmount: number;
  uniqueStudentCount: number;
  pendingCount: number;
}

const toLocalYMD = (d: Date): string => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const formatReadableDate = (ymd: string): string => {
  const d = new Date(`${ymd}T00:00:00`);
  if (isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const getEffectivePaymentDate = (p: any): Date => {
  let d = new Date(p.paymentDate || p.createdAt || Date.now());
  if (isNaN(d.getTime()) || d.getFullYear() < 2000) {
    d = new Date(p.createdAt || Date.now());
  }
  return d;
};

const normalizeMethodBucket = (method: string): 'CASH' | 'UPI' | 'OTHER' => {
  const m = String(method || '').toUpperCase();
  if (m.includes('CASH')) return 'CASH';
  if (m.includes('UPI') || m.includes('PHONEPE') || m.includes('GPAY')) return 'UPI';
  return 'OTHER';
};

export const DailyCollectionTeacherTab: React.FC<DailyCollectionTeacherTabProps> = ({
  students,
  structures,
  payments,
  classes,
  onPrintReceipt,
}) => {
  const todayStr = useMemo(() => toLocalYMD(new Date()), []);

  const [datePreset, setDatePreset] = useState<DatePreset>('TODAY');
  const [fromDate, setFromDate] = useState<string>(todayStr);
  const [toDate, setToDate] = useState<string>(todayStr);

  const [viewMode, setViewMode] = useState<ViewMode>('GROUPED');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedTeacherKey, setSelectedTeacherKey] = useState<string>('ALL');
  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');
  const [methodFilter, setMethodFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [collapsedTeachers, setCollapsedTeachers] = useState<Record<string, boolean>>({});

  const applyDatePreset = (preset: DatePreset) => {
    setDatePreset(preset);
    const now = new Date();
    const today = toLocalYMD(now);

    if (preset === 'TODAY') {
      setFromDate(today);
      setToDate(today);
    } else if (preset === 'YESTERDAY') {
      const yest = new Date(now);
      yest.setDate(now.getDate() - 1);
      const yStr = toLocalYMD(yest);
      setFromDate(yStr);
      setToDate(yStr);
    } else if (preset === 'LAST_7_DAYS') {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      setFromDate(toLocalYMD(start));
      setToDate(today);
    } else if (preset === 'THIS_MONTH') {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      setFromDate(toLocalYMD(first));
      setToDate(today);
    }
  };

  const shiftDay = (deltaDays: number) => {
    const base = new Date(`${fromDate}T00:00:00`);
    if (isNaN(base.getTime())) return;
    base.setDate(base.getDate() + deltaDays);
    const nextYMD = toLocalYMD(base);
    setFromDate(nextYMD);
    setToDate(nextYMD);
    if (nextYMD === todayStr) {
      setDatePreset('TODAY');
    } else {
      const yest = new Date();
      yest.setDate(yest.getDate() - 1);
      setDatePreset(nextYMD === toLocalYMD(yest) ? 'YESTERDAY' : 'CUSTOM');
    }
  };

  const lookupMaps = useMemo(() => {
    const studentsById = new Map<string, any>();
    students.forEach((s) => {
      if (s?.id) studentsById.set(String(s.id), s);
    });

    const classesById = new Map<string, any>();
    const classesByNameSec = new Map<string, any>();
    classes.forEach((c) => {
      if (c?.id) classesById.set(String(c.id), c);
      const key = `${String(c.name || '').trim().toLowerCase()}|${String(c.section || '').trim().toLowerCase()}`;
      if (key !== '|') classesByNameSec.set(key, c);
    });

    const classFeeMap = new Map<string, number>();
    const studentFeeMap = new Map<string, number>();
    structures.forEach((st) => {
      const amt = Number(st.amount) || 0;
      if (st.classId) {
        const k = String(st.classId);
        classFeeMap.set(k, (classFeeMap.get(k) || 0) + amt);
      }
      if (st.studentId) {
        const k = String(st.studentId);
        studentFeeMap.set(k, (studentFeeMap.get(k) || 0) + amt);
      }
    });

    const studentTotalPaidMap = new Map<string, number>();
    payments.forEach((p) => {
      if (p.status === 'PAID' || p.status === 'PARTIAL') {
        const k = String(p.studentId);
        studentTotalPaidMap.set(k, (studentTotalPaidMap.get(k) || 0) + (Number(p.amountPaid) || 0));
      }
    });

    return { studentsById, classesById, classesByNameSec, classFeeMap, studentFeeMap, studentTotalPaidMap };
  }, [students, classes, structures, payments]);

  const { allEnrichedPayments, recentCollectionDates } = useMemo(() => {
    const { studentsById, classesById, classesByNameSec, classFeeMap, studentFeeMap, studentTotalPaidMap } = lookupMaps;
    const dateTotals = new Map<string, { count: number; amount: number }>();

    const enriched: EnrichedDailyPayment[] = payments.map((p) => {
      const studObj = studentsById.get(String(p.studentId)) || p.student || {};
      const paymentClass = p.student?.class;

      const rawClassId = String(studObj.classId || paymentClass?.id || '');
      let classObj = rawClassId ? classesById.get(rawClassId) : null;

      if (!classObj && paymentClass) {
        const nameKey = `${String(paymentClass.name || '').trim().toLowerCase()}|${String(paymentClass.section || '').trim().toLowerCase()}`;
        classObj = classesByNameSec.get(nameKey) || paymentClass;
      }

      const resolvedClassId = String(classObj?.id || rawClassId || '');
      const className = classObj
        ? `${classObj.name || ''}${classObj.section ? ` - ${classObj.section}` : ''}`.trim()
        : paymentClass
          ? `${paymentClass.name || ''}${paymentClass.section ? ` - ${paymentClass.section}` : ''}`.trim()
          : 'General';

      const teacherObj = classObj?.classTeacher || paymentClass?.classTeacher || null;
      const teacherName = teacherObj?.user?.name || teacherObj?.name || 'Not Assigned';
      const teacherPhone = String(teacherObj?.user?.phone || teacherObj?.phone || '');
      const teacherEmpId = String(teacherObj?.employeeId || '');
      const teacherPhoto = String(teacherObj?.user?.photoUrl || '');
      const teacherKey = teacherObj?.id
        ? String(teacherObj.id)
        : teacherName !== 'Not Assigned'
          ? `name:${teacherName.toLowerCase()}`
          : 'UNASSIGNED';

      const studentName = p.student?.user?.name || studObj?.user?.name || 'Student';
      const rollNo = String(p.student?.rollNo || studObj?.rollNo || '-');
      const fatherName = String(studObj?.fatherName || p.student?.fatherName || '-');
      const phone = String(studObj?.fatherPhone || studObj?.user?.phone || p.student?.user?.phone || '-');

      const totalExpected =
        (resolvedClassId ? classFeeMap.get(resolvedClassId) || 0 : 0) +
        (studentFeeMap.get(String(p.studentId)) || 0);
      const overallPaid = studentTotalPaidMap.get(String(p.studentId)) || Number(p.amountPaid) || 0;
      const balanceDue = Math.max(0, totalExpected - overallPaid);

      const effDate = getEffectivePaymentDate(p);
      const localDateKey = toLocalYMD(effDate);
      const displayDate = effDate.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const timeSource = p.createdAt ? new Date(p.createdAt) : effDate;
      const displayTime = isNaN(timeSource.getTime())
        ? ''
        : timeSource.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

      const amt = Number(p.amountPaid) || 0;
      const prevDateStat = dateTotals.get(localDateKey) || { count: 0, amount: 0 };
      dateTotals.set(localDateKey, {
        count: prevDateStat.count + 1,
        amount: prevDateStat.amount + amt,
      });

      return {
        id: String(p.id),
        receiptNo: String(p.receiptNo || String(p.id).slice(0, 8)),
        studentId: String(p.studentId),
        rollNo,
        studentName,
        fatherName,
        phone,
        classId: resolvedClassId,
        className: className || 'General',
        teacherKey,
        teacherName,
        teacherPhone,
        teacherEmpId,
        teacherPhoto,
        feeCategory: String(p.feeStructure?.name || 'School Fee'),
        amountPaid: amt,
        method: String(p.method || 'CASH'),
        status: String(p.status || 'PAID'),
        remarks: String(p.remarks || ''),
        balanceDue,
        totalExpected,
        localDateKey,
        displayDate,
        displayTime,
        sortTimestamp: timeSource.getTime() || effDate.getTime(),
      };
    });

    const recentDates = Array.from(dateTotals.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 6)
      .map(([dateKey, stat]) => ({ dateKey, ...stat }));

    return { allEnrichedPayments: enriched, recentCollectionDates: recentDates };
  }, [payments, lookupMaps]);

  const teacherFilterOptions = useMemo(() => {
    const map = new Map<string, { key: string; name: string; classesLabel: string }>();
    classes.forEach((c) => {
      const t = c.classTeacher;
      const key = t?.id ? String(t.id) : 'UNASSIGNED';
      const name = t?.user?.name || t?.name || 'Not Assigned (No Teacher)';
      const clsStr = `${c.name}${c.section ? `-${c.section}` : ''}`;
      const existing = map.get(key);
      if (existing) {
        if (!existing.classesLabel.includes(clsStr)) {
          existing.classesLabel = `${existing.classesLabel}, ${clsStr}`;
        }
      } else {
        map.set(key, { key, name, classesLabel: clsStr });
      }
    });
    allEnrichedPayments.forEach((p) => {
      if (!map.has(p.teacherKey)) {
        map.set(p.teacherKey, {
          key: p.teacherKey,
          name: p.teacherName === 'Not Assigned' ? 'Not Assigned (No Teacher)' : p.teacherName,
          classesLabel: p.className,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => {
      if (a.key === 'UNASSIGNED') return 1;
      if (b.key === 'UNASSIGNED') return -1;
      return a.name.localeCompare(b.name);
    });
  }, [classes, allEnrichedPayments]);

  const filteredRows = useMemo(() => {
    const start = fromDate <= toDate ? fromDate : toDate;
    const end = fromDate <= toDate ? toDate : fromDate;
    const term = searchTerm.trim().toLowerCase();

    return allEnrichedPayments
      .filter((row) => {
        if (start && row.localDateKey < start) return false;
        if (end && row.localDateKey > end) return false;

        if (selectedTeacherKey !== 'ALL' && row.teacherKey !== selectedTeacherKey) return false;
        if (selectedClassId !== 'ALL' && row.classId !== selectedClassId) return false;
        if (methodFilter !== 'ALL' && row.method.toUpperCase() !== methodFilter.toUpperCase()) return false;
        if (statusFilter !== 'ALL' && row.status.toUpperCase() !== statusFilter.toUpperCase()) return false;

        if (term) {
          const hit =
            row.studentName.toLowerCase().includes(term) ||
            row.rollNo.toLowerCase().includes(term) ||
            row.fatherName.toLowerCase().includes(term) ||
            row.phone.toLowerCase().includes(term) ||
            row.receiptNo.toLowerCase().includes(term) ||
            row.className.toLowerCase().includes(term) ||
            row.teacherName.toLowerCase().includes(term) ||
            row.teacherPhone.toLowerCase().includes(term) ||
            row.feeCategory.toLowerCase().includes(term);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => b.sortTimestamp - a.sortTimestamp);
  }, [allEnrichedPayments, fromDate, toDate, selectedTeacherKey, selectedClassId, methodFilter, statusFilter, searchTerm]);

  const teacherGroups = useMemo<TeacherCollectionGroup[]>(() => {
    const groupsMap = new Map<string, TeacherCollectionGroup>();

    filteredRows.forEach((row) => {
      let grp = groupsMap.get(row.teacherKey);
      if (!grp) {
        grp = {
          teacherKey: row.teacherKey,
          teacherName: row.teacherName,
          teacherPhone: row.teacherPhone,
          teacherEmpId: row.teacherEmpId,
          teacherPhoto: row.teacherPhoto,
          classNames: [],
          rows: [],
          totalCollected: 0,
          cashAmount: 0,
          upiAmount: 0,
          otherAmount: 0,
          uniqueStudentCount: 0,
          pendingCount: 0,
        };
        groupsMap.set(row.teacherKey, grp);
      }
      grp.rows.push(row);
      grp.totalCollected += row.amountPaid;
      const bucket = normalizeMethodBucket(row.method);
      if (bucket === 'CASH') grp.cashAmount += row.amountPaid;
      else if (bucket === 'UPI') grp.upiAmount += row.amountPaid;
      else grp.otherAmount += row.amountPaid;

      if (row.status === 'PENDING') grp.pendingCount += 1;
      if (row.className && !grp.classNames.includes(row.className)) {
        grp.classNames.push(row.className);
      }
    });

    return Array.from(groupsMap.values())
      .map((g) => ({
        ...g,
        uniqueStudentCount: new Set(g.rows.map((r) => r.studentId)).size,
      }))
      .sort((a, b) => {
        if (a.teacherKey === 'UNASSIGNED') return 1;
        if (b.teacherKey === 'UNASSIGNED') return -1;
        return b.totalCollected - a.totalCollected;
      });
  }, [filteredRows]);

  const summaryStats = useMemo(() => {
    let totalCollected = 0;
    let cashTotal = 0;
    let upiTotal = 0;
    let otherTotal = 0;
    let pendingCount = 0;
    const studentSet = new Set<string>();

    filteredRows.forEach((r) => {
      totalCollected += r.amountPaid;
      const b = normalizeMethodBucket(r.method);
      if (b === 'CASH') cashTotal += r.amountPaid;
      else if (b === 'UPI') upiTotal += r.amountPaid;
      else otherTotal += r.amountPaid;
      if (r.status === 'PENDING') pendingCount += 1;
      studentSet.add(r.studentId);
    });

    const assignedTeachersCount = teacherGroups.filter((g) => g.teacherKey !== 'UNASSIGNED').length;
    return {
      totalCollected,
      cashTotal,
      upiTotal,
      otherTotal,
      pendingCount,
      transactionCount: filteredRows.length,
      uniqueStudentCount: studentSet.size,
      assignedTeachersCount,
    };
  }, [filteredRows, teacherGroups]);

  const dateRangeLabel = useMemo(() => {
    if (fromDate === toDate) {
      const formatted = formatReadableDate(fromDate);
      return fromDate === todayStr ? `Today · ${formatted}` : formatted;
    }
    return `${formatReadableDate(fromDate)} – ${formatReadableDate(toDate)}`;
  }, [fromDate, toDate, todayStr]);

  const toggleTeacherCollapse = (key: string) => {
    setCollapsedTeachers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const selectSpecificDate = (ymd: string) => {
    setDatePreset(ymd === todayStr ? 'TODAY' : 'CUSTOM');
    setFromDate(ymd);
    setToDate(ymd);
  };

  const resetFilters = () => {
    applyDatePreset('TODAY');
    setSearchTerm('');
    setSelectedTeacherKey('ALL');
    setSelectedClassId('ALL');
    setMethodFilter('ALL');
    setStatusFilter('ALL');
  };

  const exportPDF = async (group?: TeacherCollectionGroup) => {
    const targetRows = group ? group.rows : filteredRows;
    if (targetRows.length === 0) {
      toast.error('No fee payments found to export');
      return;
    }

    const toastId = toast.loading('Generating PDF report...');
    try {
      const jspdfModule: any = await import('jspdf');
      const jsPDF = jspdfModule.jsPDF || jspdfModule.default || jspdfModule;
      const autoTableModule: any = await import('jspdf-autotable');
      const autoTable = autoTableModule.default || autoTableModule;

      const doc = new jsPDF('l', 'mm', 'a4');
      doc.setFontSize(17);
      doc.setTextColor(79, 70, 229);
      doc.setFont('helvetica', 'bold');
      doc.text(SCHOOL_SHORT_NAME, 148.5, 13, { align: 'center' });

      doc.setFontSize(11.5);
      doc.setTextColor(30, 41, 59);
      const reportTitle = group
        ? `Daily Fee Collection Report - Class Teacher: ${group.teacherName}`
        : 'Daily Fee Collection Report (Student & Class Teacher Wise)';
      doc.text(reportTitle, 148.5, 20, { align: 'center' });

      const totalAmt = targetRows.reduce((s, r) => s + r.amountPaid, 0);
      const cashAmt = targetRows
        .filter((r) => normalizeMethodBucket(r.method) === 'CASH')
        .reduce((s, r) => s + r.amountPaid, 0);
      const upiAmt = targetRows
        .filter((r) => normalizeMethodBucket(r.method) === 'UPI')
        .reduce((s, r) => s + r.amountPaid, 0);
      const otherAmt = totalAmt - cashAmt - upiAmt;

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(`Date: ${dateRangeLabel}`, 14, 27);
      doc.text(
        `Total: Rs. ${totalAmt.toLocaleString('en-IN')} (Cash: Rs. ${cashAmt.toLocaleString('en-IN')} | UPI: Rs. ${upiAmt.toLocaleString('en-IN')} | Other: Rs. ${otherAmt.toLocaleString('en-IN')})`,
        148.5,
        27,
        { align: 'center' }
      );
      doc.text(`Transactions: ${targetRows.length}`, 283, 27, { align: 'right' });

      const head = group
        ? [['S.No', 'Receipt #', 'Student ID', 'Student Name', 'Father Name', 'Phone', 'Class', 'Fee Head', 'Mode', 'Paid (Rs)', 'Balance (Rs)']]
        : [['S.No', 'Date', 'Receipt #', 'Student ID', 'Student Name', 'Phone', 'Class', 'Class Teacher', 'Fee Head', 'Mode', 'Paid (Rs)', 'Balance (Rs)']];

      const body = targetRows.map((r, idx) =>
        group
          ? [
              idx + 1,
              r.receiptNo,
              r.rollNo,
              r.studentName,
              r.fatherName,
              r.phone,
              r.className,
              r.feeCategory,
              r.method,
              `Rs. ${r.amountPaid.toLocaleString('en-IN')}`,
              `Rs. ${r.balanceDue.toLocaleString('en-IN')}`,
            ]
          : [
              idx + 1,
              r.displayDate,
              r.receiptNo,
              r.rollNo,
              r.studentName,
              r.phone,
              r.className,
              `${r.teacherName}${r.teacherPhone ? `\n(${r.teacherPhone})` : ''}`,
              r.feeCategory,
              r.method,
              `Rs. ${r.amountPaid.toLocaleString('en-IN')}`,
              `Rs. ${r.balanceDue.toLocaleString('en-IN')}`,
            ]
      );

      autoTable(doc, {
        head,
        body,
        startY: 32,
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2, valign: 'middle' },
        headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
      });

      const safeFileDate = fromDate === toDate ? fromDate : `${fromDate}_to_${toDate}`;
      const fileName = group
        ? `Daily_Fee_${group.teacherName.replace(/[^a-zA-Z0-9]/g, '_')}_${safeFileDate}.pdf`
        : `Daily_Fee_Collection_ClassTeacher_${safeFileDate}.pdf`;

      doc.save(fileName);
      toast.success('PDF downloaded successfully!', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate PDF', { id: toastId });
    }
  };

  const exportExcel = async (group?: TeacherCollectionGroup) => {
    const targetRows = group ? group.rows : filteredRows;
    if (targetRows.length === 0) {
      toast.error('No fee payments found to export');
      return;
    }

    try {
      const XLSX = await import('xlsx');
      const headers = [
        'S.No',
        'Date',
        'Time',
        'Receipt No',
        'Student ID',
        'Student Name',
        'Father Name',
        'Parent Phone',
        'Class & Section',
        'Class Teacher',
        'Teacher Emp ID',
        'Teacher Phone',
        'Fee Category',
        'Payment Mode',
        'Status',
        'Amount Paid (Rs)',
        'Remaining Balance (Rs)',
      ];

      const sheetRows = targetRows.map((r, idx) => [
        idx + 1,
        r.displayDate,
        r.displayTime,
        r.receiptNo,
        r.rollNo,
        r.studentName,
        r.fatherName,
        r.phone,
        r.className,
        r.teacherName,
        r.teacherEmpId || '-',
        r.teacherPhone || '-',
        r.feeCategory,
        r.method,
        r.status,
        r.amountPaid,
        r.balanceDue,
      ]);

      const totalPaid = targetRows.reduce((s, r) => s + r.amountPaid, 0);
      sheetRows.push([
        '', '', '', '', '', 'TOTAL', '', '', '', '', '', '', '', '', `${targetRows.length} txns`, totalPaid, '',
      ]);

      const ws = XLSX.utils.aoa_to_sheet([headers, ...sheetRows]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Daily Collection');
      const safeFileDate = fromDate === toDate ? fromDate : `${fromDate}_to_${toDate}`;
      const fileName = group
        ? `Daily_Fee_${group.teacherName.replace(/[^a-zA-Z0-9]/g, '_')}_${safeFileDate}.xlsx`
        : `Daily_Fee_Collection_ClassTeacher_${safeFileDate}.xlsx`;
      XLSX.writeFile(wb, fileName);
      toast.success('Excel exported successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to export Excel');
    }
  };

  const shareToClassTeacherWhatsApp = async (group: TeacherCollectionGroup) => {
    const lines = group.rows.slice(0, 25).map(
      (r, idx) =>
        `${idx + 1}. ${r.studentName} (${r.rollNo}) - Rs.${r.amountPaid.toLocaleString('en-IN')} [${r.method}]${r.balanceDue > 0 ? ` | Bal: Rs.${r.balanceDue.toLocaleString('en-IN')}` : ' | Cleared'}`
    );
    const extraNote = group.rows.length > 25 ? `\n...and ${group.rows.length - 25} more payments.` : '';
    const message =
      `*${SCHOOL_SHORT_NAME} - Daily Fee Collection Update*\n` +
      `Date: *${dateRangeLabel}*\n` +
      `Class Teacher: *${group.teacherName}*\n` +
      `Classes: ${group.classNames.join(', ')}\n` +
      `Total Collected: *Rs.${group.totalCollected.toLocaleString('en-IN')}* (${group.rows.length} payments)\n\n` +
      lines.join('\n') +
      extraNote;

    const cleanPhone = group.teacherPhone.replace(/\D/g, '');
    const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    if (waPhone) {
      window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`, '_blank');
      return;
    }

    const shared = await shareFileNatively(
      new Blob([message], { type: 'text/plain' }),
      `Daily_Fee_${dateRangeLabel}.txt`,
      message
    );
    if (!shared) {
      try {
        await navigator.clipboard.writeText(message);
        toast.success('Summary copied! Paste it in WhatsApp.');
      } catch {
        toast.error('Teacher phone number not registered.');
      }
    }
  };

  const hasActiveFilters =
    datePreset !== 'TODAY' ||
    fromDate !== todayStr ||
    toDate !== todayStr ||
    searchTerm !== '' ||
    selectedTeacherKey !== 'ALL' ||
    selectedClassId !== 'ALL' ||
    methodFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  const latestDay = recentCollectionDates[0] || null;

  return (
    <div className="space-y-4 animate-fade-in max-w-[1600px] mx-auto">
      {/* ── 1. Compact Header & Toolbar Card ── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Top Row: Title + Quick Date Switcher + View Mode + Export */}
        <div className="px-4 py-3.5 md:px-5 border-b border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base md:text-lg font-black text-slate-900 tracking-tight">
                  Daily Fee Collection &amp; Class Teacher
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-extrabold">
                  {dateRangeLabel}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-500">
                Track fee payments with full student details grouped by responsible Class Teacher
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Day Stepper + Presets */}
            <div className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1 gap-0.5">
              <button
                type="button"
                onClick={() => shiftDay(-1)}
                title="Previous Day"
                className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-indigo-700 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {(
                [
                  { id: 'TODAY', label: 'Today' },
                  { id: 'YESTERDAY', label: 'Yesterday' },
                  { id: 'LAST_7_DAYS', label: '7 Days' },
                  { id: 'THIS_MONTH', label: 'Month' },
                ] as { id: DatePreset; label: string }[]
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyDatePreset(preset.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    datePreset === preset.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => shiftDay(1)}
                title="Next Day"
                className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-indigo-700 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* View Toggle */}
            <div className="inline-flex rounded-xl bg-slate-50 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('GROUPED')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'GROUPED'
                    ? 'bg-white text-indigo-700 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                By Teacher
              </button>
              <button
                type="button"
                onClick={() => setViewMode('TABLE')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'TABLE'
                    ? 'bg-white text-indigo-700 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                Flat Table
              </button>
            </div>

            {/* Exports */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => exportPDF()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white border border-indigo-200 text-xs font-bold transition-all cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={() => exportExcel()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 text-xs font-bold transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Excel
              </button>
            </div>
          </div>
        </div>

        {/* Second Row: Clean Proportional Search + Filters + Date Inputs */}
        <div className="px-4 py-3 md:px-5 bg-slate-50/60 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search student, ID, receipt, or class teacher..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none"
            />
          </div>

          <select
            value={selectedTeacherKey}
            onChange={(e) => setSelectedTeacherKey(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-400 cursor-pointer max-w-[220px]"
          >
            <option value="ALL">All Class Teachers ({teacherFilterOptions.length})</option>
            {teacherFilterOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.name} ({opt.classesLabel})
              </option>
            ))}
          </select>

          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-400 cursor-pointer"
          >
            <option value="ALL">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.section ? `- ${c.section}` : ''}
              </option>
            ))}
          </select>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-400 cursor-pointer"
          >
            <option value="ALL">All Modes</option>
            <option value="CASH">Cash</option>
            <option value="UPI">UPI</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="CARD">Card</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-400 cursor-pointer"
          >
            <option value="ALL">All Status</option>
            <option value="PAID">Paid</option>
            <option value="PARTIAL">Partial</option>
            <option value="PENDING">Pending</option>
          </select>

          {/* Compact Date Range Picker */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setDatePreset('CUSTOM');
                setFromDate(e.target.value);
              }}
              className="bg-transparent text-xs font-bold text-slate-700 outline-none cursor-pointer"
            />
            <span className="text-slate-300 text-xs font-bold">–</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setDatePreset('CUSTOM');
                setToDate(e.target.value);
              }}
              className="bg-transparent text-xs font-bold text-slate-700 outline-none cursor-pointer"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-xs font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* ── 2. Compact 4-Metric Summary Strip ── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
        <div className="px-4 py-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Collected</p>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-black text-slate-900">
                ₹{summaryStats.totalCollected.toLocaleString('en-IN')}
              </span>
              <span className="text-[11px] font-bold text-emerald-700">
                {summaryStats.uniqueStudentCount} students
              </span>
            </div>
          </div>
        </div>

        <div className="px-4 py-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center shrink-0">
            <CreditCard className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Cash &amp; UPI Split</p>
            <div className="flex flex-wrap items-center gap-x-2.5 text-xs font-extrabold text-slate-800 mt-0.5">
              <span>Cash: <span className="text-emerald-700">₹{summaryStats.cashTotal.toLocaleString('en-IN')}</span></span>
              <span className="text-slate-300">|</span>
              <span>UPI: <span className="text-indigo-700">₹{summaryStats.upiTotal.toLocaleString('en-IN')}</span></span>
              {summaryStats.otherTotal > 0 && (
                <>
                  <span className="text-slate-300">|</span>
                  <span>Other: <span className="text-sky-700">₹{summaryStats.otherTotal.toLocaleString('en-IN')}</span></span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="px-4 py-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 border border-sky-200 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Class Teachers</p>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-black text-slate-900">{summaryStats.assignedTeachersCount}</span>
              <span className="text-[11px] font-semibold text-slate-500">
                {summaryStats.transactionCount} receipts
              </span>
            </div>
          </div>
        </div>

        <div className="px-4 py-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Approval Status</p>
            <div className="mt-0.5">
              {summaryStats.pendingCount === 0 ? (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  All Verified
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                  {summaryStats.pendingCount} Pending Approval
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Main Content Area ── */}
      {filteredRows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 md:p-8 text-center">
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 mx-auto flex items-center justify-center">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                No Fee Payments Recorded on {dateRangeLabel}
              </h3>
              <p className="text-xs font-medium text-slate-500 mt-1">
                {latestDay
                  ? `Latest fee collection was on ${formatReadableDate(latestDay.dateKey)} (₹${latestDay.amount.toLocaleString('en-IN')}). Pick a recent collection date below to inspect students and class teachers:`
                  : 'Select another date or adjust filters above to inspect payments.'}
              </p>
            </div>

            {recentCollectionDates.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-2 text-left">
                {recentCollectionDates.map((d) => (
                  <button
                    key={d.dateKey}
                    type="button"
                    onClick={() => selectSpecificDate(d.dateKey)}
                    className="group p-3 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 transition-all flex items-center justify-between cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-black text-slate-800 group-hover:text-indigo-700">
                        {formatReadableDate(d.dateKey)}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        {d.count} {d.count === 1 ? 'payment' : 'payments'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-black text-emerald-700">
                        ₹{d.amount.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] font-bold text-indigo-600 group-hover:underline">
                        View →
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : viewMode === 'GROUPED' ? (
        /* ── VIEW MODE 1: GROUPED BY CLASS TEACHER ── */
        <div className="space-y-4">
          {teacherGroups.map((group) => {
            const isCollapsed = !!collapsedTeachers[group.teacherKey];
            const isUnassigned = group.teacherKey === 'UNASSIGNED';

            return (
              <div
                key={group.teacherKey}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
              >
                {/* Teacher Header Card */}
                <div className="px-4 py-3.5 md:px-5 bg-gradient-to-r from-indigo-50/70 via-white to-emerald-50/40 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    {group.teacherPhoto ? (
                      <img
                        src={group.teacherPhoto}
                        alt={group.teacherName}
                        className="w-11 h-11 rounded-2xl object-cover border border-indigo-200 shrink-0"
                      />
                    ) : (
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-base shrink-0 border ${
                          isUnassigned
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        }`}
                      >
                        {group.teacherName.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700">
                          Class Teacher
                        </span>
                        <h3 className="text-base font-black text-slate-900 truncate">
                          {group.teacherName}
                        </h3>
                        {group.teacherEmpId && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-white text-slate-600 border border-slate-200">
                            {group.teacherEmpId}
                          </span>
                        )}
                        {group.teacherPhone && (
                          <a
                            href={`tel:${group.teacherPhone}`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-indigo-700"
                          >
                            <Phone className="w-3 h-3 text-indigo-500" />
                            {group.teacherPhone}
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        {group.classNames.map((cn) => (
                          <span
                            key={cn}
                            className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-bold text-slate-700"
                          >
                            {cn}
                          </span>
                        ))}
                        <span className="text-slate-300">•</span>
                        <span className="font-bold text-slate-600">
                          {group.uniqueStudentCount} Students ({group.rows.length} Receipts)
                        </span>
                        {group.cashAmount > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                            Cash: ₹{group.cashAmount.toLocaleString('en-IN')}
                          </span>
                        )}
                        {group.upiAmount > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                            UPI: ₹{group.upiAmount.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Actions & Teacher Total */}
                  <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                    <div className="px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-right mr-1">
                      <div className="text-[10px] font-bold uppercase text-emerald-700">Collected</div>
                      <div className="text-sm md:text-base font-black text-emerald-800">
                        ₹{group.totalCollected.toLocaleString('en-IN')}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => shareToClassTeacherWhatsApp(group)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all cursor-pointer"
                      title="Send WhatsApp summary to Class Teacher"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => exportPDF(group)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 hover:border-indigo-200 text-xs font-bold transition-all cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportExcel(group)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 border border-slate-200 hover:border-emerald-200 text-xs font-bold transition-all cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      Excel
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleTeacherCollapse(group.teacherKey)}
                      className="p-2 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer"
                      title={isCollapsed ? 'Expand Students' : 'Collapse Students'}
                    >
                      {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Student Payments Table inside Class Teacher Card */}
                {!isCollapsed && (
                  <>
                    {/* Mobile Cards */}
                    <div className="md:hidden divide-y divide-slate-100">
                      {group.rows.map((r, idx) => (
                        <div key={r.id} className="p-4 space-y-2 bg-white">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-bold text-slate-400">#{idx + 1}</span>
                                <span className="text-sm font-black text-slate-900">{r.studentName}</span>
                              </div>
                              <p className="text-xs font-semibold text-slate-500">
                                ID: {r.rollNo} · {r.className}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Father: {r.fatherName} · {r.phone}
                              </p>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-black text-emerald-700">
                                ₹{r.amountPaid.toLocaleString('en-IN')}
                              </div>
                              <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 mt-0.5">
                                {r.method}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-slate-100">
                            <span className="font-semibold text-slate-500">
                              {r.feeCategory} · #{r.receiptNo}
                            </span>
                            <span className={`font-bold ${r.balanceDue > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                              {r.balanceDue > 0 ? `Bal: ₹${r.balanceDue.toLocaleString('en-IN')}` : 'Fee Cleared'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-black uppercase tracking-wider text-[11px]">
                            <th className="px-4 py-2.5 text-center w-12">S.No</th>
                            <th className="px-4 py-2.5">Date &amp; Receipt</th>
                            <th className="px-4 py-2.5">Student Details</th>
                            <th className="px-4 py-2.5">Father &amp; Contact</th>
                            <th className="px-4 py-2.5">Class</th>
                            <th className="px-4 py-2.5">Fee Head</th>
                            <th className="px-4 py-2.5 text-center">Mode &amp; Status</th>
                            <th className="px-4 py-2.5 text-right">Paid</th>
                            <th className="px-4 py-2.5 text-right">Balance</th>
                            {onPrintReceipt && <th className="px-4 py-2.5 text-center">Receipt</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {group.rows.map((r, idx) => (
                            <tr key={r.id} className="hover:bg-indigo-50/30 transition-colors">
                              <td className="px-4 py-3 text-center font-bold text-slate-400">{idx + 1}</td>
                              <td className="px-4 py-3">
                                <div className="font-bold text-slate-800">{r.displayDate}</div>
                                <div className="text-[11px] text-slate-500 font-mono">
                                  #{r.receiptNo} {r.displayTime ? `· ${r.displayTime}` : ''}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center justify-center font-black text-xs shrink-0">
                                    {r.studentName.charAt(0).toUpperCase()}
                                  </div>
                                  <div>
                                    <div className="font-extrabold text-slate-900 text-sm">{r.studentName}</div>
                                    <div className="text-[11px] font-bold text-indigo-600 font-mono">ID: {r.rollNo}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="font-semibold text-slate-700">{r.fatherName}</div>
                                <div className="text-[11px] text-slate-500">{r.phone}</div>
                              </td>
                              <td className="px-4 py-3">
                                <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold border border-slate-200">
                                  {r.className}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-semibold text-slate-700">{r.feeCategory}</td>
                              <td className="px-4 py-3 text-center">
                                <div className="inline-flex items-center gap-1.5">
                                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-black text-[10px]">
                                    {r.method}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                                      r.status === 'PENDING'
                                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                        : r.status === 'PARTIAL'
                                          ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    }`}
                                  >
                                    {r.status}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-right font-black text-emerald-700 text-sm">
                                ₹{r.amountPaid.toLocaleString('en-IN')}
                              </td>
                              <td className="px-4 py-3 text-right font-bold">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[11px] ${
                                    r.balanceDue > 0
                                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  }`}
                                >
                                  {r.balanceDue > 0 ? `₹${r.balanceDue.toLocaleString('en-IN')}` : 'Cleared'}
                                </span>
                              </td>
                              {onPrintReceipt && (
                                <td className="px-4 py-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => onPrintReceipt(r.id)}
                                    className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white border border-indigo-200 transition-colors cursor-pointer"
                                    title="Download Fee Receipt"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* ── VIEW MODE 2: FLAT TABLE WITH CLASS TEACHER COLUMN ── */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                All Payments ({filteredRows.length}) — {dateRangeLabel}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Showing every paid transaction alongside Student &amp; Class Teacher details
              </p>
            </div>
            <div className="text-sm font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
              Total: ₹{summaryStats.totalCollected.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-indigo-600 text-white font-black uppercase tracking-wider text-[11px]">
                  <th className="px-4 py-3 text-center w-12">S.No</th>
                  <th className="px-4 py-3">Date &amp; Receipt</th>
                  <th className="px-4 py-3">Student Details</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Class Teacher</th>
                  <th className="px-4 py-3">Fee Head</th>
                  <th className="px-4 py-3 text-center">Mode</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                  {onPrintReceipt && <th className="px-4 py-3 text-center">Receipt</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map((r, idx) => (
                  <tr key={r.id} className="hover:bg-indigo-50/40 transition-colors">
                    <td className="px-4 py-3 text-center font-bold text-slate-400">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{r.displayDate}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        #{r.receiptNo} {r.displayTime ? `· ${r.displayTime}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-extrabold text-slate-900 text-sm">{r.studentName}</div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        ID: {r.rollNo} · F: {r.fatherName} · {r.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold border border-slate-200">
                        {r.className}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-extrabold text-indigo-700">{r.teacherName}</div>
                      {r.teacherPhone && (
                        <div className="text-[11px] text-slate-500 font-semibold">{r.teacherPhone}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">{r.feeCategory}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-black text-[10px]">
                        {r.method}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-black text-emerald-700 text-sm">
                      ₹{r.amountPaid.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right font-bold">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] ${
                          r.balanceDue > 0
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {r.balanceDue > 0 ? `₹${r.balanceDue.toLocaleString('en-IN')}` : 'Cleared'}
                      </span>
                    </td>
                    {onPrintReceipt && (
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => onPrintReceipt(r.id)}
                          className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white border border-indigo-200 transition-colors cursor-pointer"
                          title="Download Fee Receipt"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
