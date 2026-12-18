import type {
  SchoolBrandingInfo,
  TalentTestConfigData,
  TalentTestRegistrationData,
} from './talentTestPdf';
import { SCHOOL_NAME } from '../../config/branding';

export type RegistrationSortField =
  | 'HALL_TICKET'
  | 'VILLAGE'
  | 'REFERENCE_TEACHER'
  | 'CLASS'
  | 'SCHOOL'
  | 'STUDENT_NAME'
  | 'LATEST';

export type RegistrationGroupMode = 'NONE' | 'VILLAGE' | 'REFERENCE_TEACHER' | 'CLASS';

export interface RegistrationFacetOption {
  value: string;
  label: string;
  count: number;
}

export interface RegistrationGroupBucket {
  groupKey: string;
  groupLabel: string;
  items: TalentTestRegistrationData[];
  verifiedCount: number;
  pendingCount: number;
  rejectedCount: number;
  totalFee: number;
}

export const SORT_FIELD_LABELS: Record<RegistrationSortField, string> = {
  HALL_TICKET: 'Hall Ticket No (A–Z)',
  VILLAGE: 'Village / Town (A–Z)',
  REFERENCE_TEACHER: 'Reference Teacher (A–Z)',
  CLASS: 'Class (Ascending)',
  SCHOOL: 'School Name (A–Z)',
  STUDENT_NAME: 'Candidate Name (A–Z)',
  LATEST: 'Newest Registered First',
};

export const GROUP_MODE_LABELS: Record<RegistrationGroupMode, string> = {
  NONE: 'Standard List',
  VILLAGE: 'Village-Wise',
  REFERENCE_TEACHER: 'Teacher-Wise',
  CLASS: 'Class-Wise',
};

const normalizeText = (val?: string | null): string => String(val || '').trim();

const smartCompare = (a?: string | null, b?: string | null): number =>
  normalizeText(a).localeCompare(normalizeText(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  });

export const buildRegistrationFacets = (
  registrations: TalentTestRegistrationData[],
  configClasses: string[] = []
): {
  classes: RegistrationFacetOption[];
  villages: RegistrationFacetOption[];
  teachers: RegistrationFacetOption[];
} => {
  const classCounts = new Map<string, number>();
  configClasses.forEach((c) => {
    const key = normalizeText(c);
    if (key && !classCounts.has(key)) classCounts.set(key, 0);
  });

  const villageMap = new Map<string, { label: string; count: number }>();
  const teacherMap = new Map<string, { label: string; count: number }>();
  let noVillageCount = 0;
  let noTeacherCount = 0;

  for (const r of registrations) {
    const cls = normalizeText(r.classStudying);
    if (cls) {
      classCounts.set(cls, (classCounts.get(cls) || 0) + 1);
    }

    const vil = normalizeText(r.village);
    if (vil) {
      const k = vil.toUpperCase();
      const prev = villageMap.get(k);
      villageMap.set(k, { label: prev ? prev.label : vil.toUpperCase(), count: (prev?.count || 0) + 1 });
    } else {
      noVillageCount++;
    }

    const tch = normalizeText(r.referenceTeacher);
    if (tch) {
      const k = tch.toUpperCase();
      const prev = teacherMap.get(k);
      teacherMap.set(k, { label: prev ? prev.label : tch, count: (prev?.count || 0) + 1 });
    } else {
      noTeacherCount++;
    }
  }

  const classes: RegistrationFacetOption[] = Array.from(classCounts.entries())
    .sort(([a], [b]) => smartCompare(a, b))
    .map(([value, count]) => ({ value, label: value, count }));

  const villages: RegistrationFacetOption[] = Array.from(villageMap.entries())
    .sort(([, a], [, b]) => smartCompare(a.label, b.label))
    .map(([value, meta]) => ({ value, label: meta.label, count: meta.count }));
  if (noVillageCount > 0) {
    villages.push({ value: '__NONE__', label: 'Not Specified', count: noVillageCount });
  }

  const teachers: RegistrationFacetOption[] = Array.from(teacherMap.entries())
    .sort(([, a], [, b]) => smartCompare(a.label, b.label))
    .map(([value, meta]) => ({ value, label: meta.label, count: meta.count }));
  if (noTeacherCount > 0) {
    teachers.push({ value: '__NONE__', label: 'Direct / No Reference Teacher', count: noTeacherCount });
  }

  return { classes, villages, teachers };
};

export interface RegistrationFilterParams {
  searchTerm: string;
  classFilter: string;
  villageFilter: string;
  teacherFilter: string;
  paymentStatusFilter: string;
  sortBy: RegistrationSortField;
}

export const filterAndSortRegistrations = (
  registrations: TalentTestRegistrationData[],
  params: RegistrationFilterParams
): TalentTestRegistrationData[] => {
  const term = params.searchTerm.trim().toLowerCase();

  const filtered = registrations.filter((r) => {
    if (params.classFilter !== 'ALL' && normalizeText(r.classStudying) !== params.classFilter) {
      return false;
    }

    if (params.paymentStatusFilter !== 'ALL' && r.paymentStatus !== params.paymentStatusFilter) {
      return false;
    }

    if (params.villageFilter !== 'ALL') {
      const vilKey = normalizeText(r.village).toUpperCase();
      if (params.villageFilter === '__NONE__') {
        if (vilKey) return false;
      } else if (vilKey !== params.villageFilter) {
        return false;
      }
    }

    if (params.teacherFilter !== 'ALL') {
      const tchKey = normalizeText(r.referenceTeacher).toUpperCase();
      if (params.teacherFilter === '__NONE__') {
        if (tchKey) return false;
      } else if (tchKey !== params.teacherFilter) {
        return false;
      }
    }

    if (term) {
      const hit =
        normalizeText(r.studentName).toLowerCase().includes(term) ||
        normalizeText(r.fatherName).toLowerCase().includes(term) ||
        normalizeText(r.hallTicketNo).toLowerCase().includes(term) ||
        normalizeText(r.phone).toLowerCase().includes(term) ||
        normalizeText(r.schoolName).toLowerCase().includes(term) ||
        normalizeText(r.village).toLowerCase().includes(term) ||
        normalizeText(r.referenceTeacher).toLowerCase().includes(term);
      if (!hit) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (params.sortBy) {
      case 'VILLAGE': {
        const av = normalizeText(a.village) || 'ZZZZ';
        const bv = normalizeText(b.village) || 'ZZZZ';
        const cmp = smartCompare(av, bv);
        return cmp !== 0 ? cmp : smartCompare(a.hallTicketNo, b.hallTicketNo);
      }
      case 'REFERENCE_TEACHER': {
        const at = normalizeText(a.referenceTeacher) || 'ZZZZ';
        const bt = normalizeText(b.referenceTeacher) || 'ZZZZ';
        const cmp = smartCompare(at, bt);
        return cmp !== 0 ? cmp : smartCompare(a.hallTicketNo, b.hallTicketNo);
      }
      case 'CLASS': {
        const cmp = smartCompare(a.classStudying, b.classStudying);
        return cmp !== 0 ? cmp : smartCompare(a.studentName, b.studentName);
      }
      case 'SCHOOL': {
        const cmp = smartCompare(a.schoolName, b.schoolName);
        return cmp !== 0 ? cmp : smartCompare(a.studentName, b.studentName);
      }
      case 'STUDENT_NAME': {
        const cmp = smartCompare(a.studentName, b.studentName);
        return cmp !== 0 ? cmp : smartCompare(a.hallTicketNo, b.hallTicketNo);
      }
      case 'LATEST': {
        const at = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bt !== at ? bt - at : smartCompare(b.hallTicketNo, a.hallTicketNo);
      }
      case 'HALL_TICKET':
      default:
        return smartCompare(a.hallTicketNo, b.hallTicketNo);
    }
  });
};

export const groupRegistrationsByMode = (
  registrations: TalentTestRegistrationData[],
  groupBy: RegistrationGroupMode,
  fallbackFee = 0
): RegistrationGroupBucket[] => {
  if (groupBy === 'NONE') {
    const verifiedCount = registrations.filter((r) => r.paymentStatus === 'VERIFIED').length;
    const pendingCount = registrations.filter((r) => r.paymentStatus === 'PENDING_VERIFICATION').length;
    const rejectedCount = registrations.filter((r) => r.paymentStatus === 'REJECTED').length;
    const totalFee = registrations
      .filter((r) => r.paymentStatus === 'VERIFIED')
      .reduce((acc, r) => acc + Number(r.feeAmount ?? fallbackFee ?? 0), 0);
    return [
      {
        groupKey: 'ALL',
        groupLabel: 'All Candidates',
        items: registrations,
        verifiedCount,
        pendingCount,
        rejectedCount,
        totalFee,
      },
    ];
  }

  const map = new Map<string, { label: string; items: TalentTestRegistrationData[] }>();

  for (const r of registrations) {
    let rawLabel = '';
    if (groupBy === 'VILLAGE') {
      rawLabel = normalizeText(r.village).toUpperCase() || 'Not Specified';
    } else if (groupBy === 'REFERENCE_TEACHER') {
      rawLabel = normalizeText(r.referenceTeacher) || 'Direct / No Reference Teacher';
    } else if (groupBy === 'CLASS') {
      rawLabel = normalizeText(r.classStudying) || 'Unassigned Class';
    }

    const key = rawLabel.toUpperCase();
    const bucket = map.get(key);
    if (bucket) {
      bucket.items.push(r);
    } else {
      map.set(key, { label: rawLabel, items: [r] });
    }
  }

  return Array.from(map.entries())
    .sort(([, a], [, b]) => {
      const aEmpty = a.label.startsWith('Not ') || a.label.startsWith('Direct ') || a.label.startsWith('Unassigned');
      const bEmpty = b.label.startsWith('Not ') || b.label.startsWith('Direct ') || b.label.startsWith('Unassigned');
      if (aEmpty !== bEmpty) return aEmpty ? 1 : -1;
      return smartCompare(a.label, b.label);
    })
    .map(([groupKey, entry]) => {
      const verifiedCount = entry.items.filter((r) => r.paymentStatus === 'VERIFIED').length;
      const pendingCount = entry.items.filter((r) => r.paymentStatus === 'PENDING_VERIFICATION').length;
      const rejectedCount = entry.items.filter((r) => r.paymentStatus === 'REJECTED').length;
      const totalFee = entry.items
        .filter((r) => r.paymentStatus === 'VERIFIED')
        .reduce((acc, r) => acc + Number(r.feeAmount ?? fallbackFee ?? 0), 0);

      return {
        groupKey,
        groupLabel: entry.label,
        items: entry.items,
        verifiedCount,
        pendingCount,
        rejectedCount,
        totalFee,
      };
    });
};

export const buildActiveFilterSummary = (params: RegistrationFilterParams, groupBy: RegistrationGroupMode): string => {
  const parts: string[] = [];
  if (params.villageFilter !== 'ALL') {
    parts.push(`Village: ${params.villageFilter === '__NONE__' ? 'Not Specified' : params.villageFilter}`);
  }
  if (params.teacherFilter !== 'ALL') {
    parts.push(
      `Ref Teacher: ${params.teacherFilter === '__NONE__' ? 'Direct / No Ref' : params.teacherFilter}`
    );
  }
  if (params.classFilter !== 'ALL') parts.push(`Class: ${params.classFilter}`);
  if (params.paymentStatusFilter !== 'ALL') {
    parts.push(
      `Status: ${
        params.paymentStatusFilter === 'VERIFIED'
          ? 'Verified'
          : params.paymentStatusFilter === 'REJECTED'
            ? 'Rejected'
            : 'Pending'
      }`
    );
  }
  if (params.searchTerm.trim()) parts.push(`Search: "${params.searchTerm.trim()}"`);
  if (groupBy !== 'NONE') parts.push(`Grouped: ${GROUP_MODE_LABELS[groupBy]}`);
  parts.push(`Sorted: ${SORT_FIELD_LABELS[params.sortBy]}`);
  return parts.join('  |  ');
};

export async function exportStructuredRegisterPDF(options: {
  registrations: TalentTestRegistrationData[];
  config: TalentTestConfigData;
  passLabel: string;
  groupBy: RegistrationGroupMode;
  filterSummary?: string;
  customSubtitle?: string;
  fileNameSuffix?: string;
}): Promise<void> {
  const { registrations, config, passLabel, groupBy, filterSummary, customSubtitle, fileNameSuffix } = options;
  if (registrations.length === 0) return;

  const jspdfModule: any = await import('jspdf');
  const jsPDF = jspdfModule.jsPDF || jspdfModule.default || jspdfModule;
  const autoTableModule: any = await import('jspdf-autotable');
  const autoTable = autoTableModule.default || autoTableModule;

  const doc = new jsPDF('l', 'mm', 'a4');
  doc.setFontSize(15);
  doc.setTextColor(12, 46, 122);
  doc.setFont('helvetica', 'bold');
  doc.text((config.title || 'EVENT REGISTRATION REGISTER').toUpperCase(), 148.5, 13, { align: 'center' });

  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    customSubtitle ||
      `CANDIDATE ATTENDANCE & VERIFICATION REGISTER (${registrations.length} Candidates)`,
    148.5,
    18.5,
    { align: 'center' }
  );

  let startY = 23.5;
  if (filterSummary) {
    doc.setFontSize(8.5);
    doc.setTextColor(67, 56, 202);
    doc.text(filterSummary, 148.5, 23.5, { align: 'center', maxWidth: 270 });
    startY = 27.5;
  }

  const buckets = groupRegistrationsByMode(
    registrations,
    groupBy,
    Number(config.registrationFee || 0)
  );

  const bodyRows: any[] = [];
  let runningIdx = 1;

  for (const bucket of buckets) {
    if (groupBy !== 'NONE') {
      const prefix =
        groupBy === 'VILLAGE'
          ? 'VILLAGE / TOWN'
          : groupBy === 'REFERENCE_TEACHER'
            ? 'REFERENCE TEACHER'
            : 'CLASS';
      bodyRows.push([
        {
          content: `${prefix}: ${bucket.groupLabel}   •   Total: ${bucket.items.length}   |   Verified: ${bucket.verifiedCount}   |   Pending: ${bucket.pendingCount}`,
          colSpan: 11,
          styles: {
            fillColor: [238, 242, 255],
            textColor: [30, 58, 138],
            fontStyle: 'bold',
            fontSize: 8.5,
            halign: 'left',
          },
        },
      ]);
    }

    for (const r of bucket.items) {
      bodyRows.push([
        runningIdx++,
        r.hallTicketNo,
        r.studentName,
        r.fatherName,
        r.phone,
        r.classStudying,
        r.schoolName,
        r.village || '-',
        r.referenceTeacher || '-',
        `${Number(r.feeAmount ?? 0) <= 0 ? 'FREE' : `Rs.${r.feeAmount}`} (${
          r.paymentStatus === 'VERIFIED' ? 'Verified' : r.paymentStatus === 'REJECTED' ? 'Rejected' : 'Pending'
        })`,
        '',
      ]);
    }
  }

  autoTable(doc, {
    head: [
      [
        'S.No',
        `${passLabel} No`,
        'Candidate Name',
        'Father Name',
        'Mobile',
        'Class',
        'School Name',
        'Village / Town',
        'Ref Teacher',
        'Fee / Status',
        'Signature',
      ],
    ],
    body: bodyRows,
    startY,
    theme: 'grid',
    styles: { fontSize: 7.8, cellPadding: 1.8, overflow: 'linebreak' },
    headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 10 },
      1: { cellWidth: 24 },
      4: { cellWidth: 23 },
      5: { cellWidth: 18 },
      10: { cellWidth: 22 },
    },
  });

  const fileSlug = (config.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');
  const suffixPart = fileNameSuffix
    ? `_${fileNameSuffix.replace(/[^a-z0-9-_]+/gi, '_')}`
    : '';
  doc.save(`${fileSlug}_Register${suffixPart}.pdf`);
}

/**
 * Compact single-class (or all-classes) candidate list PDF.
 * Columns: S.No | Student Name | Class | Hall Ticket No | Mobile Number.
 * Portrait A4, lists exactly the candidates of the chosen class.
 */
export async function exportClassWiseCandidateListPDF(options: {
  registrations: TalentTestRegistrationData[];
  config: TalentTestConfigData;
  school: SchoolBrandingInfo;
  passLabel: string;
  classLabel?: string;
}): Promise<void> {
  const { registrations, config, school, passLabel, classLabel } = options;
  if (registrations.length === 0) return;

  // Always list candidates hall-ticket-serial-wise (ascending, numeric aware).
  const ordered = [...registrations].sort((a, b) => smartCompare(a.hallTicketNo, b.hallTicketNo));

  const jspdfModule: any = await import('jspdf');
  const jsPDF = jspdfModule.jsPDF || jspdfModule.default || jspdfModule;
  const autoTableModule: any = await import('jspdf-autotable');
  const autoTable = autoTableModule.default || autoTableModule;

  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const centerX = pageWidth / 2;

  doc.setFontSize(14);
  doc.setTextColor(30, 27, 75);
  doc.setFont('helvetica', 'bold');
  doc.text((school.schoolName || SCHOOL_NAME).toUpperCase(), centerX, 13, { align: 'center', maxWidth: pageWidth - 24 });

  const schoolAddr = school.schoolAddress || school.address || '';
  if (schoolAddr) {
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(schoolAddr, centerX, 18, { align: 'center', maxWidth: pageWidth - 24 });
  }

  doc.setDrawColor(67, 56, 202);
  doc.setLineWidth(0.5);
  doc.line(12, 22, pageWidth - 12, 22);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text((config.title || 'EVENT REGISTRATION').toUpperCase(), centerX, 28.5, { align: 'center', maxWidth: pageWidth - 24 });

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(67, 56, 202);
  doc.text(
    `${classLabel ? `${classLabel} — ` : ''}CANDIDATE LIST (${registrations.length} Students)`,
    centerX,
    34,
    { align: 'center', maxWidth: pageWidth - 24 }
  );

  const body = ordered.map((r, i) => [
    i + 1,
    r.studentName,
    r.classStudying,
    r.hallTicketNo,
    r.phone,
  ]);

  autoTable(doc, {
    head: [['S.No', 'Student Name', 'Class', `${passLabel} No`, 'Mobile Number']],
    body,
    startY: 39,
    theme: 'grid',
    styles: { fontSize: 9.5, cellPadding: 2.2, overflow: 'linebreak', valign: 'middle' },
    headStyles: {
      fillColor: [67, 56, 202],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
      fontSize: 9.5,
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 15, halign: 'center', fontStyle: 'bold', textColor: [100, 116, 139] },
      1: { cellWidth: 66, fontStyle: 'bold', textColor: [15, 23, 42] },
      2: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
      3: { cellWidth: 35, font: 'courier', fontStyle: 'bold', textColor: [30, 27, 75] },
      4: { cellWidth: 36 },
    },
    didDrawPage: (data: any) => {
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(148, 163, 184);
      const totalPages = doc.getNumberOfPages();
      doc.text(
        `Generated on ${new Date().toLocaleDateString('en-IN')}`,
        12,
        pageHeight - 6
      );
      doc.text(`Page ${data.pageNumber} of ${totalPages}`, pageWidth - 12, pageHeight - 6, { align: 'right' });
    },
  });

  const fileSlug = (config.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');
  const classSlug = classLabel ? `_${classLabel.replace(/[^a-z0-9-_]+/gi, '_')}` : '_AllClasses';
  doc.save(`${fileSlug}_ClassWise${classSlug}.pdf`);
}

/**
 * Printable blank marks sheet for a single class — candidate rows with empty
 * Marks / Total cells so invigilators can fill them by hand.
 */
export async function downloadEmptyMarksSheetPDF(options: {
  registrations: TalentTestRegistrationData[];
  config: TalentTestConfigData;
  passLabel: string;
  classLabel?: string;
  subjectLabels: string[];
  totalLabel?: string;
}): Promise<void> {
  const { registrations, config, passLabel, classLabel, subjectLabels, totalLabel = 'TOTAL' } =
    options;
  if (registrations.length === 0) return;

  const ordered = [...registrations].sort((a, b) => smartCompare(a.hallTicketNo, b.hallTicketNo));

  const jspdfModule: any = await import('jspdf');
  const jsPDF = jspdfModule.jsPDF || jspdfModule.default || jspdfModule;

  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const centerX = pageWidth / 2;

  // Compact header (no school name/address) — keeps the full class on ONE page.
  doc.setFontSize(12.5);
  doc.setTextColor(30, 27, 75);
  doc.setFont('helvetica', 'bold');
  doc.text((config.title || 'EVENT REGISTRATION').toUpperCase(), centerX, 12, {
    align: 'center',
    maxWidth: pageWidth - 24,
  });

  doc.setFontSize(9.5);
  doc.setTextColor(67, 56, 202);
  doc.text(
    `${classLabel ? `${classLabel} — ` : ''}MARKS ENTRY SHEET (${registrations.length} Students)`,
    centerX,
    17.5,
    { align: 'center', maxWidth: pageWidth - 24 }
  );

  doc.setDrawColor(67, 56, 202);
  doc.setLineWidth(0.5);
  doc.line(12, 20.5, pageWidth - 12, 20.5);

  // ---- Column layout (widths sum to the printable width = 186mm) -----------
  const cols: { label: string; width: number; align: 'left' | 'center' }[] = [
    { label: 'S.No', width: 10, align: 'center' },
    { label: `${passLabel} No`, width: 24, align: 'center' },
    { label: 'Candidate Name', width: 52, align: 'left' },
    { label: 'Father Name', width: 36, align: 'left' },
    { label: 'Class', width: 16, align: 'center' },
    ...subjectLabels.map((s) => ({ label: s, width: 16, align: 'center' as const })),
    { label: totalLabel, width: 16, align: 'center' },
  ];

  const marginLeft = 12;
  const marginRight = 12;
  const tableWidth = pageWidth - marginLeft - marginRight; // 186mm
  const rawWidth = cols.reduce((a, c) => a + c.width, 0);
  const widthScale = tableWidth / rawWidth;
  cols.forEach((c) => (c.width = c.width * widthScale));

  // ---- Fit the WHOLE class on ONE A4 page, no matter how many candidates ----
  // Rows are drawn directly at an exact height derived from the usable space so
  // the table always ends at the footer and never spills onto a second page.
  const tableTop = 23;
  const headerRowHeight = 8;
  const footerReserve = 12;
  const usableBottom = pageHeight - footerReserve;
  const totalRows = ordered.length;
  const rowHeight = Math.min(9, (usableBottom - tableTop - headerRowHeight) / Math.max(1, totalRows));

  const headerFontSize = Math.max(4.6, Math.min(9, rowHeight * 1.6));
  const bodyFontSize = Math.max(3.8, Math.min(9, rowHeight * 1.55));

  const drawCell = (
    text: string,
    x: number,
    y: number,
    width: number,
    height: number,
    align: 'left' | 'center',
    fontSize: number,
    bold: boolean,
    color: [number, number, number]
  ) => {
    doc.setFontSize(fontSize);
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setTextColor(color[0], color[1], color[2]);
    const label = String(text ?? '');
    // Shrink only this cell's font when the text is wider than its column so
    // every value always stays on a single line.
    const available = width - 1.8;
    const measured = doc.getTextWidth(label);
    if (measured > available && measured > 0) {
      doc.setFontSize(Math.max(3.2, fontSize * (available / measured)));
    }
    const tx = align === 'left' ? x + 0.9 : x + width / 2;
    doc.text(label, tx, y + height / 2, {
      align: align === 'left' ? 'left' : 'center',
      baseline: 'middle',
    });
  };

  // ---- Header row ----------------------------------------------------------
  doc.setFillColor(67, 56, 202);
  doc.rect(marginLeft, tableTop, tableWidth, headerRowHeight, 'F');
  let cursorX = marginLeft;
  cols.forEach((c) => {
    drawCell(c.label, cursorX, tableTop, c.width, headerRowHeight, 'center', headerFontSize, true, [
      255, 255, 255,
    ]);
    cursorX += c.width;
  });

  // ---- Body rows -----------------------------------------------------------
  const headerBottom = tableTop + headerRowHeight;
  let cursorY = headerBottom;
  ordered.forEach((r, i) => {
    if (i % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(marginLeft, cursorY, tableWidth, rowHeight, 'F');
    }
    const cells = [
      String(i + 1),
      r.hallTicketNo,
      r.studentName,
      r.fatherName || '-',
      r.classStudying,
      ...subjectLabels.map(() => ''),
      '',
    ];
    let cx = marginLeft;
    cols.forEach((c, ci) => {
      const isName = ci === 2;
      const isMeta = ci === 0 || ci === 1;
      const color: [number, number, number] = isMeta ? [71, 85, 105] : [15, 23, 42];
      drawCell(cells[ci] ?? '', cx, cursorY, c.width, rowHeight, c.align, bodyFontSize, isName || isMeta, color);
      cx += c.width;
    });
    cursorY += rowHeight;
  });

  // ---- Grid lines ----------------------------------------------------------
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.15);
  let gridX = marginLeft;
  doc.line(gridX, tableTop, gridX, cursorY);
  cols.forEach((c) => {
    gridX += c.width;
    doc.line(gridX, tableTop, gridX, cursorY);
  });
  doc.line(marginLeft, tableTop, marginLeft + tableWidth, tableTop);
  doc.line(marginLeft, headerBottom, marginLeft + tableWidth, headerBottom);
  for (let ri = 1; ri <= totalRows; ri++) {
    const ly = headerBottom + ri * rowHeight;
    doc.line(marginLeft, ly, marginLeft + tableWidth, ly);
  }

  // ---- Footer --------------------------------------------------------------
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated on ${new Date().toLocaleDateString('en-IN')}`, marginLeft, pageHeight - 6);
  doc.text('Page 1 of 1', pageWidth - marginRight, pageHeight - 6, { align: 'right' });

  const fileSlug = (config.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');
  const classSlug = classLabel ? `_${classLabel.replace(/[^a-z0-9-_]+/gi, '_')}` : '';
  doc.save(`${fileSlug}${classSlug}_Blank_Marks_Sheet.pdf`);
}

const escHtml = (val?: string | number | null): string =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Isolated A4 Landscape/Portrait direct printer that prints clean grouped or sorted registers
 * without main layout overflow glitches (never produces blank pages).
 */
export function printStructuredRegisterA4(options: {
  registrations: TalentTestRegistrationData[];
  config: TalentTestConfigData;
  school: SchoolBrandingInfo;
  passLabel: string;
  groupBy: RegistrationGroupMode;
  filterSummary?: string;
  headingOverride?: string;
}): void {
  const { registrations, config, school, passLabel, groupBy, filterSummary, headingOverride } = options;
  if (!registrations.length) return;

  const oldIframe = document.getElementById('er-direct-print-iframe');
  if (oldIframe) oldIframe.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'er-direct-print-iframe';
  iframe.style.cssText =
    'position:fixed;top:0;left:0;width:210mm;height:100vh;border:0;opacity:0;pointer-events:none;z-index:-9999;';
  document.body.appendChild(iframe);

  const printDoc = iframe.contentDocument;
  const printWin = iframe.contentWindow;
  if (!printDoc || !printWin) {
    iframe.remove();
    return;
  }

  const buckets = groupRegistrationsByMode(
    registrations,
    groupBy,
    Number(config.registrationFee || 0)
  );
  const verifiedTotal = registrations.filter((r) => r.paymentStatus === 'VERIFIED').length;
  const pendingTotal = registrations.filter((r) => r.paymentStatus === 'PENDING_VERIFICATION').length;
  const feeTotal = registrations
    .filter((r) => r.paymentStatus === 'VERIFIED')
    .reduce((acc, r) => acc + Number(r.feeAmount ?? config.registrationFee ?? 0), 0);

  let sno = 1;
  const rowsHtml = buckets
    .map((bucket) => {
      const groupPrefix =
        groupBy === 'VILLAGE'
          ? 'Village / Town'
          : groupBy === 'REFERENCE_TEACHER'
            ? 'Reference Teacher'
            : 'Class';
      const groupBanner =
        groupBy !== 'NONE'
          ? `<tr class="group-row"><td colspan="11">${escHtml(groupPrefix)}: <strong>${escHtml(
              bucket.groupLabel
            )}</strong> &nbsp;&bull;&nbsp; Candidates: <strong>${
              bucket.items.length
            }</strong> &nbsp;|&nbsp; Verified: ${bucket.verifiedCount} &nbsp;|&nbsp; Pending: ${
              bucket.pendingCount
            }</td></tr>`
          : '';

      const itemRows = bucket.items
        .map(
          (r) => `
          <tr>
            <td style="text-align:center;color:#475569;font-weight:700;">${sno++}</td>
            <td style="font-family:monospace;font-weight:800;color:#1e1b4b;">${escHtml(r.hallTicketNo)}</td>
            <td style="font-weight:800;color:#0f172a;">${escHtml(r.studentName)}</td>
            <td>${escHtml(r.fatherName)}</td>
            <td>${escHtml(r.phone)}</td>
            <td style="font-weight:700;">${escHtml(r.classStudying)}</td>
            <td>${escHtml(r.schoolName)}</td>
            <td style="font-weight:700;color:#be123c;">${escHtml(r.village || '-')}</td>
            <td style="font-weight:700;color:#4338ca;">${escHtml(r.referenceTeacher || '-')}</td>
            <td>${
              Number(r.feeAmount ?? 0) <= 0 ? 'FREE' : `&#8377;${escHtml(r.feeAmount)}`
            } (${r.paymentStatus === 'VERIFIED' ? 'Verified' : r.paymentStatus === 'REJECTED' ? 'Rejected' : 'Pending'})</td>
            <td></td>
          </tr>`
        )
        .join('');

      return groupBanner + itemRows;
    })
    .join('');

  printDoc.open();
  printDoc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(headingOverride || config.title || 'Candidate Register')}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 2px solid #4338ca;
      padding-bottom: 8px;
      margin-bottom: 10px;
    }
    .school-title {
      font-size: 16px;
      font-weight: 900;
      color: #1e1b4b;
      text-transform: uppercase;
      margin: 0;
    }
    .school-sub {
      font-size: 10.5px;
      color: #475569;
      margin: 2px 0 0;
    }
    .badge {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 999px;
      background: #eef2ff;
      border: 1px solid #c7d2fe;
      color: #3730a3;
      font-size: 9.5px;
      font-weight: 800;
      text-transform: uppercase;
    }
    .meta-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 6px 10px;
      margin-bottom: 10px;
      font-size: 10.5px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
    }
    thead { display: table-header-group; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    th {
      background: #4338ca;
      color: #ffffff;
      font-weight: 800;
      text-transform: uppercase;
      font-size: 9px;
      padding: 6px 6px;
      border: 1px solid #3730a3;
      text-align: left;
    }
    td {
      padding: 5px 6px;
      border: 1px solid #cbd5e1;
      vertical-align: middle;
    }
    tbody tr:nth-child(even) { background: #f8fafc; }
    tr.group-row td {
      background: #eef2ff !important;
      color: #1e3a8a;
      font-size: 10.5px;
      padding: 6px 8px;
      border: 1px solid #a5b4fc;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 class="school-title">${escHtml(school.schoolName || SCHOOL_NAME)}</h1>
      <p class="school-sub">${escHtml(
        school.schoolAddress || (school as any).address || ''
      )}</p>
    </div>
    <div style="text-align:right;">
      <span class="badge">${escHtml(headingOverride || 'Candidate Register')}</span>
      <div style="font-size:12px;font-weight:800;color:#1e293b;margin-top:3px;">${escHtml(
        config.title || ''
      )}</div>
      <div style="font-size:10px;color:#64748b;">${escHtml(config.examDate || '')} ${
        config.examTime ? `&bull; ${escHtml(config.examTime)}` : ''
      }</div>
    </div>
  </div>
  <div class="meta-bar">
    <div><strong>Scope / Filters:</strong> ${escHtml(filterSummary || 'All Candidates')}</div>
    <div>
      <strong>Total:</strong> ${registrations.length} &nbsp;|&nbsp;
      <strong style="color:#047857;">Verified:</strong> ${verifiedTotal} &nbsp;|&nbsp;
      <strong style="color:#b45309;">Pending:</strong> ${pendingTotal} &nbsp;|&nbsp;
      <strong>Fees Verified:</strong> &#8377;${feeTotal.toLocaleString('en-IN')}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:28px;text-align:center;">S.No</th>
        <th style="width:76px;">${escHtml(passLabel)} No</th>
        <th>Candidate Name</th>
        <th>Father Name</th>
        <th style="width:76px;">Mobile</th>
        <th style="width:52px;">Class</th>
        <th>School Name</th>
        <th>Village / Town</th>
        <th>Ref Teacher</th>
        <th style="width:88px;">Fee &amp; Status</th>
        <th style="width:74px;">Signature</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body>
</html>`);
  printDoc.close();

  const cleanup = () => {
    setTimeout(() => iframe.remove(), 350);
  };
  printWin.addEventListener('afterprint', cleanup, { once: true });
  setTimeout(cleanup, 60000);
  printWin.focus();
  printWin.print();
}
