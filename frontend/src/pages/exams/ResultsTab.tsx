import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../api/axios';
import { formatExamOptionLabel } from '../../utils/formatters';
import { sortClasses } from '../../utils/sortClasses';
import { Award, Medal, Printer, Download, Star, TrendingUp, Trophy } from 'lucide-react';
import toast from 'react-hot-toast';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { SCHOOL_SHORT_NAME } from '../../config/branding';

export const getCanonicalSubjectName = (subjectName: string): string => {
  if (!subjectName) return '';
  const trimmed = subjectName.trim().toUpperCase();
  const s = trimmed.replace(/[^A-Z0-9]/g, '');
  
  // 1. TELUGU (tel, telugu, TEL, TELUGU, etc.)
  if (s.includes('TELUGU') || s === 'TEL' || s.includes('FIRSTLANG')) return 'TELUGU';
  
  // 2. HINDI (hin, hindi, HIN, HINDI, etc.)
  if (s.includes('HINDI') || s === 'HIN' || s.includes('SECONDLANG')) return 'HINDI';
  
  // 3. ENGLISH (eng, english, ENG, ENGLISH, etc.)
  if (s.includes('ENGLISH') || s === 'ENG' || s.includes('THIRDLANG')) return 'ENGLISH';
  
  // 4. MATHEMATICS (mat, maths, math, mathematics, MATHEMATICSi, etc.)
  if (s.includes('MATHEMATIC') || s === 'MATH' || s === 'MATHS' || s === 'MAT') return 'MATHEMATICS';
  
  // 5. EVS (evs, environmental science, etc.)
  if (s === 'EVS' || s.includes('ENVIRONMENT')) return 'EVS';
  
  // 6. SCIENCES (Check specific compound state board high school subjects FIRST)
  // 6a. Physical Science (PS)
  if (s === 'PS' || s.includes('PHYSICALSCIENCE') || s.includes('PHYSCI') || s.includes('PHYSICALSCI')) return 'PHYSICAL SCIENCE';
  
  // 6b. Biological Science / Natural Science (BS / NS)
  if (s === 'BS' || s === 'NS' || s.includes('BIOLOGICALSCIENCE') || s.includes('BIOSCIENCE') || s.includes('NATURALSCIENCE') || s.includes('BIOSCI') || s.includes('BIOLOGICALSCI') || s.includes('NATURALSCI')) return 'BIOLOGICAL SCIENCE';
  
  // 6c. General Science
  if (s.includes('GENERALSCIENCE') || s.includes('GENSCIENCE') || s === 'GS') return 'GENERAL SCIENCE';

  // 6d. Specific single sciences
  if (s === 'PHY' || s === 'PHYSICS' || s.startsWith('PHYSIC')) return 'PHYSICS';
  if (s === 'CHE' || s === 'CHEM' || s === 'CHEMISTRY' || s.startsWith('CHEMIS')) return 'CHEMISTRY';
  if (s === 'BIO' || s === 'BIOLOGY' || s.startsWith('BIOLOG')) return 'BIOLOGY';
  if (s === 'SCI' || s === 'SCIENCE') return 'SCIENCE';
  
  // 7. SOCIAL (soc, social, social studies, etc.)
  if (s === 'SOC' || s.includes('SOCIAL') || s.includes('SOCIALSTUDIES')) return 'SOCIAL';
  
  // 8. COMPUTER / IT
  if (s.includes('COMP') || s === 'IT' || s.includes('INFORMATIONTECH')) return 'COMPUTER';
  
  // 9. GENERAL KNOWLEDGE
  if (s === 'GK' || s.includes('GENERALKNOW') || s.includes('AWARENESS')) return 'GENERAL KNOWLEDGE';
  
  // 10. ART & CRAFT
  if (s.includes('DRAW') || s.includes('ART') || s.includes('CRAFT')) return 'ART & CRAFT';
  
  return trimmed;
};

export const getSubjectSortWeight = (subjectName: string): number => {
  if (!subjectName) return 999;
  const s = subjectName.toUpperCase().trim().replace(/[^A-Z0-9]/g, '');
  
  // 1. TELUGU / First Language
  if (s.includes('TELUGU') || s === 'TEL' || s.includes('FIRSTLANG')) return 10;
  
  // 2. HINDI / Second Language
  if (s.includes('HINDI') || s === 'HIN' || s.includes('SECONDLANG')) return 20;
  
  // 3. ENGLISH / Third Language
  if (s.includes('ENGLISH') || s === 'ENG' || s.includes('THIRDLANG')) return 30;
  
  // 4. MATHEMATICS / MATHS
  if (s.includes('MATHEMATIC') || s === 'MATH' || s === 'MATHS' || s === 'MAT') return 40;
  
  // 5. SCIENCES
  if (s === 'EVS' || s.includes('ENVIRONMENT')) return 50;
  if (s === 'SCIENCE' || s === 'SCI' || s.includes('GENERALSCIENCE') || s === 'GS') return 50;
  if (s === 'PS' || s.includes('PHYSICALSCIENCE') || s.includes('PHYSCI') || s.includes('PHYSICALSCI')) return 51;
  if (s === 'BS' || s === 'NS' || s.includes('BIOLOGICALSCIENCE') || s.includes('NATURALSCIENCE') || s.includes('BIOSCI')) return 52;
  if (s === 'PHY' || s === 'PHYSICS' || s.startsWith('PHYSIC')) return 53;
  if (s === 'CHE' || s === 'CHEM' || s === 'CHEMISTRY' || s.startsWith('CHEMIS')) return 54;
  if (s === 'BIO' || s === 'BIOLOGY' || s.startsWith('BIOLOG')) return 55;
  
  // 6. SOCIAL / SOCIAL STUDIES
  if (s === 'SOC' || s.includes('SOCIAL') || s.includes('SOCIALSTUDIES')) return 60;
  
  // 7. COMPUTER / IT / GK / DRAWING
  if (s.includes('COMP') || s === 'IT' || s.includes('INFORMATIONTECH')) return 70;
  if (s === 'GK' || s.includes('GENERALKNOW') || s.includes('AWARENESS')) return 80;
  if (s.includes('DRAW') || s.includes('ART') || s.includes('CRAFT')) return 90;
  
  return 100;
};

export const formatSubjectShortCode = (subjectName: string): string => {
  if (!subjectName) return '';
  const s = subjectName.toUpperCase().trim().replace(/[^A-Z0-9]/g, '');
  
  if (s.includes('TELUGU') || s.startsWith('TEL')) return 'TEL';
  if (s.includes('HINDI') || s.startsWith('HIN')) return 'HIN';
  if (s.includes('ENGLISH') || s.startsWith('ENG')) return 'ENG';
  if (s.includes('MATHEMATIC') || s.startsWith('MAT')) return 'MAT';
  if (s === 'EVS' || s.includes('ENVIRONMENT')) return 'EVS';
  if (s === 'PS' || s.includes('PHYSICALSCIENCE') || s.includes('PHYSCI') || s.includes('PHYSICALSCI')) return 'PS';
  if (s === 'BS' || s === 'NS' || s.includes('BIOLOGICALSCIENCE') || s.includes('NATURALSCIENCE') || s.includes('BIOSCI')) return 'BS';
  if (s === 'PHY' || s === 'PHYSICS' || s.startsWith('PHYSIC')) return 'PHY';
  if (s === 'CHE' || s === 'CHEM' || s === 'CHEMISTRY' || s.startsWith('CHEMIS')) return 'CHE';
  if (s === 'BIO' || s === 'BIOLOGY' || s.startsWith('BIOLOG')) return 'BIO';
  if (s === 'SCI' || s === 'SCIENCE' || s.includes('GENERALSCIENCE')) return 'SCI';
  if (s === 'SOC' || s.includes('SOCIAL')) return 'SOC';
  if (s.includes('COMP') || s === 'IT') return 'COMP';
  if (s === 'GK' || s.includes('GENERALKNOW')) return 'GK';
  
  return subjectName.length > 4 ? subjectName.substring(0, 4).toUpperCase() : subjectName.toUpperCase();
};

const escapeHtml = (v: string): string =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const ResultsTab: React.FC<{ exams: any[] }> = ({ exams }) => {
  const { user } = useAuth();
  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';
  const [searchParams] = useSearchParams();
  const [selectedExamId, setSelectedExamId] = useState(searchParams.get('examId') || '');
  const [selectedClassId, setSelectedClassId] = useState(searchParams.get('classId') || '');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportSettings, setExportSettings] = useState({
    title: 'EXAMINATION RESULTS SUMMARY',
    examName: '',
    subtitle: '',
    date: new Date().toLocaleDateString('en-GB')
  });

  useEffect(() => {
    if (searchParams.get('examId')) {
      setSelectedExamId(searchParams.get('examId')!);
    }
  }, [searchParams]);

  const toggleRow = (id: string) => setExpandedRow(prev => prev === id ? null : id);

  const selectedExam = exams.find(e => e.id === selectedExamId);

  useEffect(() => {
    if (isStudent && !selectedExamId && exams.length > 0) {
      setSelectedExamId(exams[0].id);
    }
  }, [isStudent, selectedExamId, exams]);

  useEffect(() => {
    if (selectedExam && selectedExam.classes?.length > 0) {
      const hasValidClass = selectedExam.classes.some((c: any) => c.id === selectedClassId);
      if (!selectedClassId || (isStudent && !hasValidClass)) {
        const sorted = sortClasses(selectedExam.classes);
        setSelectedClassId(sorted[0].id);
      }
    }
  }, [selectedExamId, selectedExam, isStudent, selectedClassId]);

  useEffect(() => {
    if (!selectedExamId) return;
    // Guard against stale responses. When the exam changes we briefly fetch with classId=''
    // (all classes) and then immediately re-fetch with the auto-selected class. Without this
    // guard the slower "all classes" response lands LAST and overwrites the single-class
    // result — which is why every class's results were getting merged together.
    let cancelled = false;
    const fetchResults = async () => {
      setLoading(true);
      try {
        const url = selectedClassId 
          ? `/api/exams/${selectedExamId}/results?classId=${selectedClassId}`
          : `/api/exams/${selectedExamId}/results`;
        const res: any = await api.get(url);
        if (cancelled) return;
        const rawData = res.data?.data || res.data || [];
        const data = selectedClassId
          ? rawData.filter((r: any) => !r.classId || r.classId === selectedClassId)
          : rawData;
        setResults(data);
      } catch (err: any) {
        if (!cancelled) toast.error('Failed to fetch results');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchResults();
    return () => { cancelled = true; };
  }, [selectedExamId, selectedClassId]);

  // Collect all unique CANONICAL subjects so MAT, MATHS, MATHEMATICS collapse into ONE column "MATHEMATICS"!
  const canonicalMap = new Map<string, string>();
  results.forEach(student => {
    student.marks?.forEach((m: any) => {
      if (m.subject?.trim()) {
        const canon = getCanonicalSubjectName(m.subject);
        if (!canonicalMap.has(canon)) {
          canonicalMap.set(canon, canon);
        }
      }
    });
  });

  const masterSubjects = Array.from(canonicalMap.values())
    .sort((a, b) => getSubjectSortWeight(a) - getSubjectSortWeight(b))
    .map(subject => ({ subject, obtained: 0 }));

  const handlePrint = () => {
    if (!results.length) return;

    // Always scope the printed sheet to ONE class — never merge classes together.
    const scopeClassId = selectedClassId || sortClasses(selectedExam?.classes || [])[0]?.id || '';
    const printRows = scopeClassId
      ? results.filter((r: any) => !r.classId || r.classId === scopeClassId)
      : results;

    const scopeClass = selectedExam?.classes?.find((c: any) => c.id === scopeClassId);
    const classNameLabel = scopeClass
      ? `${scopeClass.name}${scopeClass.section ? '-' + scopeClass.section : ''}`
      : (printRows[0]?.className || '');

    // Subjects for THIS class only (derived from the scoped rows) so the sheet
    // never shows columns belonging to other classes.
    const printSubjectSet = new Set<string>();
    printRows.forEach((st: any) => {
      st.marks?.forEach((m: any) => {
        if (m.subject?.trim()) printSubjectSet.add(getCanonicalSubjectName(m.subject));
      });
    });
    const printSubjects = Array.from(printSubjectSet).sort(
      (a, b) => getSubjectSortWeight(a) - getSubjectSortWeight(b)
    );

    const headers = [
      'Rank',
      'Student Name',
      'Roll No',
      ...printSubjects.map((m: string) => formatSubjectShortCode(m)),
      'Total',
      '%',
    ];

    const headHtml = headers
      .map((h, i) => `<th class="${i === 1 ? 'name' : ''}">${escapeHtml(h)}</th>`)
      .join('');

    const rowsHtml = printRows
      .map((s: any) => {
        const cells: string[] = [
          String(s.rank ?? ''),
          s.name || '',
          s.rollNo || '-',
          ...printSubjects.map((ms: string) => {
            const found = s.marks?.find((m: any) => getCanonicalSubjectName(m.subject) === ms);
            return found ? String(found.obtained) : '-';
          }),
          String(s.total ?? ''),
          `${s.percentage}%`,
        ];
        return `<tr>${cells
          .map((c, i) => `<td class="${i === 0 ? 'rank' : i === 1 ? 'name' : ''}">${escapeHtml(c)}</td>`)
          .join('')}</tr>`;
      })
      .join('');

    // FIXED, SELF-CONTAINED A4 SHEET — must NOT rely on app stylesheets so that
    // unrelated code/CSS changes can never alter this print preview.
    // All sizes are in `em` so the whole sheet can be scaled down to fit ANY
    // number of students on a single A4 page (see the fit loop below).
    const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Results - ${escapeHtml(selectedExam?.name || '')}</title>
    <style>
      @page { size: A4 portrait; margin: 10mm; }
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; background: #ffffff; color: #0f172a; font-family: Arial, Helvetica, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      #sheet { width: 190mm; margin: 0 auto; font-size: 11px; }
      .head { border: 1px solid #cbd5e1; border-radius: 0.55em; padding: 0.9em 1.3em; margin: 0 0 0.9em 0; }
      .school { font-size: 1.6em; font-weight: 800; letter-spacing: .5px; }
      .meta { font-size: 0.95em; color: #334155; margin-top: 0.25em; }
      .meta b { color: #0f172a; }
      table { width: 100%; border-collapse: collapse; table-layout: auto; }
      th, td { border: 1px solid #cbd5e1; padding: 0.36em 0.55em; font-size: 1em; text-align: center; white-space: nowrap; }
      th { background: #eef2ff; font-weight: 800; }
      th.name, td.name { text-align: left; }
      td.rank { font-weight: 700; }
      tr { page-break-inside: avoid; }
      .foot { display: flex; justify-content: space-between; margin-top: 0.7em; font-size: 0.8em; color: #94a3b8; }
    </style>
  </head>
  <body>
    <div id="sheet">
      <div class="head">
        <div class="school">${SCHOOL_SHORT_NAME}</div>
        <div class="meta"><b>${escapeHtml(selectedExam?.name || '')}</b>${classNameLabel ? ' &nbsp;|&nbsp; Class: ' + escapeHtml(classNameLabel) : ''} &nbsp;|&nbsp; Students: ${printRows.length} &nbsp;|&nbsp; Date: ${new Date().toLocaleDateString('en-GB')}</div>
      </div>
      <table>
        <thead><tr>${headHtml}</tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="foot">
        <span>${SCHOOL_SHORT_NAME} Management System • Exam Results Report</span>
        <span>Generated ${new Date().toLocaleString('en-GB')}</span>
      </div>
    </div>
  </body>
</html>`;

    const iframe = document.createElement('iframe');
    // Rendered at true A4 width (hidden) so we can measure the real layout
    // height before printing — a 0-sized iframe would report wrong dimensions.
    iframe.style.position = 'fixed';
    iframe.style.top = '0';
    iframe.style.left = '0';
    iframe.style.width = '210mm';
    iframe.style.height = '297mm';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    iframe.style.zIndex = '-9999';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
      const win = iframe.contentWindow;
      const sheet = iframe.contentDocument?.getElementById('sheet');
      if (sheet) {
        // Printable height = A4 height (297mm) − top+bottom @page margins.
        const pxPerMm = 96 / 25.4;
        const targetHeight = (297 - 20) * pxPerMm;
        let base = 11;
        sheet.style.fontSize = `${base}px`;
        // Shrink the whole sheet (real layout, not a CSS transform, so page
        // pagination stays correct) until it fits on ONE page regardless of
        // how many students the class has.
        for (let i = 0; i < 6; i++) {
          const h = sheet.scrollHeight;
          if (h <= targetHeight || base <= 4) break;
          base = Math.max(4, base * (targetHeight / h) * 0.985);
          sheet.style.fontSize = `${base}px`;
        }
      }
      win?.focus();
      win?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 1500);
    }, 450);
  };

  const handleDownloadPDF = async () => {
    setIsDownloading(true);
    const toastId = toast.loading('Generating Professional PDF...');
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: autoTable } = await import('jspdf-autotable');

      const doc = new jsPDF('p', 'mm', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
      const pageHeight = doc.internal.pageSize.getHeight(); // 297mm

      // Header Card / School Name Banner (Super Compact)
      doc.setFillColor(248, 250, 252); // #F8FAFC
      doc.setDrawColor(203, 213, 225); // #CBD5E1
      doc.setLineWidth(0.5);
      doc.roundedRect(12, 12, pageWidth - 24, 14, 2, 2, 'FD'); // Reduced height from 18 to 14

      // Title & Subtitle
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(15, 23, 42); // #0F172A - Very Dark Slate
      doc.text(SCHOOL_SHORT_NAME, 16, 18);

      doc.setFontSize(10);
      doc.setTextColor(67, 56, 202); // #4338CA - Dark Indigo
      doc.text(exportSettings.title || 'EXAMINATION RESULTS SUMMARY', 16, 24);

      // Scope the exported PDF to exactly ONE class — never merge classes into one sheet.
      const scopeClass = selectedExam?.classes?.find((c: any) => c.id === selectedClassId);
      const scopeLabel = scopeClass
        ? `${scopeClass.name}${scopeClass.section ? '-' + scopeClass.section : ''}`
        : '';
      const pdfRows = selectedClassId
        ? results.filter((r: any) => !r.classId || r.classId === selectedClassId)
        : results;

      // Metadata info on top right of banner
      const examNameStr = exportSettings.examName || selectedExam?.name || 'Examination';
      const classNameStr = exportSettings.subtitle || scopeLabel || pdfRows[0]?.className || 'Class';
      const dateStr = exportSettings.date;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42); 
      doc.text(`Exam: ${examNameStr}`, pageWidth - 16, 18, { align: 'right' });
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85); 
      doc.text(`Class: ${classNameStr}   |   Date: ${dateStr}   |   Total: ${pdfRows.length} Students`, pageWidth - 16, 24, { align: 'right' });

      // Subjects for THIS class only — derived from the scoped rows.
      const pdfSubjectSet = new Map<string, string>();
      pdfRows.forEach((st: any) => {
        st.marks?.forEach((m: any) => {
          if (m.subject?.trim()) {
            const canon = getCanonicalSubjectName(m.subject);
            if (!pdfSubjectSet.has(canon)) pdfSubjectSet.set(canon, canon);
          }
        });
      });
      const subjectsList = Array.from(pdfSubjectSet.values())
        .sort((a, b) => getSubjectSortWeight(a) - getSubjectSortWeight(b))
        .map((subject) => ({ subject }));
      const head = [[
        'Rank',
        'Student Name',
        'Roll No',
        ...subjectsList.map((m: any) => formatSubjectShortCode(m.subject)),
        'Total',
        '%'
      ]];

      const body = pdfRows.map((student) => {
        return [
          student.rank,
          student.name,
          student.rollNo || '-',
          ...subjectsList.map((ms: any) => {
            const found = student.marks?.find((m: any) => getCanonicalSubjectName(m.subject) === ms.subject);
            return found ? found.obtained : '-';
          }),
          student.total,
          `${student.percentage}%`
        ];
      });

      // Fit this ONE class cleanly from top to bottom on a single A4 page.
      const totalRows = pdfRows.length || 1;
      const estimatedExtraLines = pdfRows.reduce(
        (acc, s) => acc + (String(s?.name || '').trim().length > 26 ? 1 : 0),
        0
      );
      const effectiveRows = totalRows + estimatedExtraLines * 0.45;
      // Page height 297mm: startY 29mm + table head ~8.5mm + bottom footer reserve 14mm => ~241mm usable.
      const dynamicRowHeight = Math.min(26, Math.max(3.4, Math.floor((241 / effectiveRows) * 10) / 10));

      let dynamicFontSize = 9.5;
      let dynamicPadding: { top: number; bottom: number; left: number; right: number } = { top: 1.2, bottom: 1.2, left: 2.5, right: 2.5 };
      if (totalRows >= 45) {
        dynamicFontSize = 6.5;
        dynamicPadding = { top: 0.5, bottom: 0.5, left: 1.4, right: 1.4 };
      } else if (totalRows >= 35) {
        dynamicFontSize = 7.2;
        dynamicPadding = { top: 0.7, bottom: 0.7, left: 1.6, right: 1.6 };
      } else if (totalRows >= 25) {
        dynamicFontSize = 8.0;
        dynamicPadding = { top: 0.9, bottom: 0.9, left: 1.9, right: 1.9 };
      } else if (totalRows >= 19) {
        dynamicFontSize = 8.8;
        dynamicPadding = { top: 1.1, bottom: 1.1, left: 2.2, right: 2.2 };
      } else {
        dynamicFontSize = 10.0;
        dynamicPadding = { top: 1.2, bottom: 1.2, left: 2.5, right: 2.5 };
      }

      autoTable(doc, {
        startY: 29,
        head: head,
        body: body,
        theme: 'grid',
        headStyles: {
          fillColor: [79, 70, 229], // Indigo #4F46E5
          textColor: 255,
          fontStyle: 'bold',
          halign: 'center',
          valign: 'middle',
          minCellHeight: 8.5,
          cellPadding: { top: 1.5, bottom: 1.5, left: 1.5, right: 1.5 },
          fontSize: 8.8
        },
        bodyStyles: {
          halign: 'center',
          valign: 'middle',
          textColor: 30,
          fontSize: dynamicFontSize,
          cellPadding: dynamicPadding,
          minCellHeight: dynamicRowHeight
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252] // Zebra striping
        },
        columnStyles: {
          0: { cellWidth: 14, halign: 'center', fontStyle: 'bold' }, // Rank
          1: { halign: 'left', fontStyle: 'bold', cellWidth: 54 }, // Student Name
          2: { cellWidth: 22, halign: 'center' }, // Roll No
        },
        didParseCell: (data) => {
          // Shrink font slightly for extra-long names so row stays 1 line tall and keeps top-to-bottom alignment exact
          if (data.section === 'body' && data.column.index === 1 && String(data.cell.raw || '').length > 24) {
            data.cell.styles.fontSize = Math.max(6.2, dynamicFontSize - 1.1);
          }
          // Highlight Total & Percentage
          if (data.section === 'body' && data.column.index === head[0].length - 2) {
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.textColor = [67, 56, 202]; // Indigo-700
          }
          if (data.section === 'body' && data.column.index === head[0].length - 1) {
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.textColor = [22, 101, 52]; // Green-800
          }
        },
        margin: { left: 12, right: 12, top: 29, bottom: 14 },
        didDrawPage: (data) => {
          const totalPages = (doc as any).internal.getNumberOfPages();
          const currentPage = data.pageNumber;
          
          doc.setDrawColor(226, 232, 240);
          doc.line(12, pageHeight - 12, pageWidth - 12, pageHeight - 12);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          doc.setTextColor(148, 163, 184); // #94A3B8
          doc.text(`${SCHOOL_SHORT_NAME} Management System • Exam Results Report`, 12, pageHeight - 7);
          doc.text(`Page ${currentPage} of ${totalPages}`, pageWidth - 12, pageHeight - 7, { align: 'right' });
        }
      });

      const selectedClass = selectedExam?.classes?.find((c: any) => c.id === selectedClassId);
      const classNameClean = selectedClass ? `${selectedClass.name}${selectedClass.section || ''}` : `Class`;
      const fileName = `${classNameClean}_Results_${(selectedExam?.name || 'Exam').replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;

      doc.save(fileName);
      toast.success('PDF downloaded successfully!', { id: toastId });
    } catch (e: any) {
      console.error(e);
      toast.error(`Failed to generate PDF: ${e.message || 'Unknown error'}`, { id: toastId });
    } finally {
      setIsDownloading(false);
    }
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) return <div className="bg-yellow-400 text-yellow-900 rounded-full w-8 h-8 flex items-center justify-center shadow-lg border-2 border-white rank-badge"><span className="no-print"><Trophy className="w-4 h-4"/></span><span className="hidden rank-num" style={{ display: 'none' }}>{rank}</span></div>;
    if (rank === 2) return <div className="bg-gray-300 text-gray-700 rounded-full w-8 h-8 flex items-center justify-center shadow-md border-2 border-white rank-badge"><span className="no-print"><Medal className="w-4 h-4"/></span><span className="hidden rank-num" style={{ display: 'none' }}>{rank}</span></div>;
    if (rank === 3) return <div className="bg-amber-600 text-amber-100 rounded-full w-8 h-8 flex items-center justify-center shadow-md border-2 border-white rank-badge"><span className="no-print"><Medal className="w-4 h-4"/></span><span className="hidden rank-num" style={{ display: 'none' }}>{rank}</span></div>;
    return <div className="bg-indigo-100 text-indigo-700 rounded-full w-8 h-8 flex items-center justify-center font-bold text-sm border-2 border-white rank-badge">{rank}</div>;
  };

  return (
    <div className="space-y-6">
      {/* We use window.open for printing, so no global @media print needed here anymore */}

      {/* Header Selection */}
      {!isTeacher && (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-6 rounded-3xl border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] print:hidden gap-4 no-print animate-fade-in-up">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full sm:w-auto">
            <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-3.5 rounded-2xl shadow-lg shadow-indigo-500/30 text-white shrink-0 hidden sm:block">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                  {isStudent ? 'My Examination Result' : 'Examination Result'}
                </h2>
                {isStudent && (
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-black uppercase tracking-wider">
                    Personal Scorecard
                  </span>
                )}
              </div>
              {selectedExam && (
                <p className="text-xs font-bold text-indigo-600 mt-0.5">
                  {selectedExam.name} {selectedClassId ? `· Class ${selectedExam.classes?.find((c: any) => c.id === selectedClassId)?.name || ''}-${selectedExam.classes?.find((c: any) => c.id === selectedClassId)?.section || ''}` : ''}
                </p>
              )}
            </div>
            <div className="flex flex-col sm:flex-row w-full sm:w-auto gap-3 mt-2 sm:mt-0">
              <select 
                value={selectedExamId} 
                onChange={e => { setSelectedExamId(e.target.value); setSelectedClassId(''); }} 
                className="appearance-none bg-white border-2 border-indigo-100 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-400 transition-all shadow-sm cursor-pointer w-full sm:min-w-[180px] truncate"
              >
                <option value="" className="text-xs font-medium">-- Choose Exam --</option>
                {exams.map(e => <option key={e.id} value={e.id} className="text-xs font-medium">{formatExamOptionLabel(e.name)}</option>)}
              </select>
              
              {selectedExam && (
                isStudent && (selectedExam.classes?.length || 0) <= 1 ? (
                  <div className="bg-indigo-50 border-2 border-indigo-100 rounded-xl px-4 py-2.5 text-xs font-extrabold text-indigo-800 flex items-center whitespace-nowrap">
                    Class: {selectedExam.classes?.[0] ? `${selectedExam.classes[0].name}-${selectedExam.classes[0].section}` : 'My Class'}
                  </div>
                ) : (
                  <select 
                    value={selectedClassId} 
                    onChange={e => setSelectedClassId(e.target.value)} 
                    className="appearance-none bg-white border-2 border-indigo-100 rounded-xl px-4 py-2.5 text-xs font-extrabold text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-400 transition-all shadow-sm cursor-pointer w-full sm:min-w-[160px]"
                  >
                    <option value="">-- Choose Class --</option>
                    {sortClasses(selectedExam.classes || []).map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name}-{c.section}</option>
                    ))}
                  </select>
                )
              )}
            </div>
          </div>

          {/* Desktop Only Print & Export PDF buttons (Single Instance) */}
          {results.length > 0 && (
            <div className="hidden md:flex items-center gap-3 shrink-0 no-print">
              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl border border-indigo-200 dark:border-indigo-800 transition-all shadow-sm active:scale-95 text-xs cursor-pointer"
              >
                <Printer className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const cls = selectedExam?.classes?.find((x: any) => x.id === selectedClassId);
                  setExportSettings(prev => ({
                    ...prev,
                    examName: selectedExam?.name || '',
                    subtitle: cls
                      ? `${cls.name}${cls.section ? '-' + cls.section : ''}`
                      : (results[0]?.className || 'Class')
                  }));
                  setShowExportModal(true);
                }}
                disabled={isDownloading}
                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold rounded-xl transition-all shadow-md active:scale-95 text-xs cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{isDownloading ? 'Exporting...' : 'Export PDF'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {loading && <div className="p-12 flex justify-center"><LoadingSpinner size="lg" /></div>}

      {!loading && selectedExamId && selectedClassId && results.length === 0 && (
        <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
          No results found. Please ensure marks are entered and frozen.
        </div>
      )}

      {!loading && results.length > 0 && (
        <div id="results-print-area" className="bg-white rounded-3xl shadow-sm overflow-hidden border border-slate-200">
          {/* Print-only Header (Hidden on screen to avoid duplicate heading with top filter card) */}
          <div className="hidden print:block bg-gradient-to-r from-violet-600 via-fuchsia-600 to-orange-500 p-8 text-white relative overflow-hidden print-header-box">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 no-print" />
            <div className="absolute bottom-0 left-0 w-40 h-40 bg-black/20 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2 no-print" />
            
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight mb-2 flex items-center gap-2 sm:gap-3 print-title whitespace-nowrap">
                  <Award className="w-7 h-7 sm:w-8 sm:h-8 text-yellow-300 no-print shrink-0" />
                  Examination Results
                </h2>
                <div className="flex gap-2 sm:gap-4 text-white/90 font-medium print-subtitle text-xs sm:text-base">
                  <span className="bg-white/20 px-2 sm:px-3 py-1 rounded-lg backdrop-blur-sm border border-white/10 whitespace-nowrap">{selectedExam?.name}</span>
                  <span className="bg-white/20 px-2 sm:px-3 py-1 rounded-lg backdrop-blur-sm border border-white/10 whitespace-nowrap">{results[0]?.className}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-indigo-50/50">
                    <th className="p-4 font-black text-indigo-900 text-xs uppercase tracking-wider rounded-tl-xl w-16 text-center">Rank</th>
                    <th className="p-4 font-black text-indigo-900 text-xs uppercase tracking-wider whitespace-nowrap">Student Name</th>
                    <th className="hidden md:table-cell p-4 font-black text-indigo-900 text-xs uppercase tracking-wider w-28">Roll No</th>
                    {masterSubjects.map((ms: any, i: number) => (
                      <th key={i} className="hidden md:table-cell p-4 font-black text-indigo-900 text-xs uppercase tracking-wider text-center">{ms.subject}</th>
                    ))}
                    <th className="p-4 font-black text-indigo-900 text-xs uppercase tracking-wider text-center w-20">Total</th>
                    <th className="hidden md:table-cell p-4 font-black text-indigo-900 text-xs uppercase tracking-wider text-center w-24">Percentage</th>
                    <th className="hidden md:table-cell p-4 font-black text-indigo-900 text-xs uppercase tracking-wider text-center rounded-tr-xl w-20 hide-in-print">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {results.map((student, idx) => (
                    <React.Fragment key={student.studentId || idx}>
                      <tr 
                        onClick={() => toggleRow(student.studentId || String(idx))}
                        className="hover:bg-indigo-50/50 transition-colors group cursor-pointer bg-white"
                      >
                        <td className="p-4">
                          <div className="flex justify-center">
                            {getRankBadge(student.rank)}
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="font-bold text-indigo-900 whitespace-nowrap overflow-hidden text-ellipsis max-w-[150px] md:max-w-[200px]">
                            <span className="hidden md:inline">{student.name}</span>
                            <span className="md:hidden">
                              {(() => {
                                if (!student.name) return '';
                                const parts = student.name.trim().split(' ');
                                if (parts.length > 1) {
                                  return `${parts[0][0]}. ${parts.slice(1).join(' ')}`;
                                }
                                return student.name;
                              })()}
                            </span>
                          </p>
                        </td>
                        <td className="hidden md:table-cell p-4">
                          <p className="text-xs text-gray-500 font-semibold print-roll-no">{student.rollNo || '-'}</p>
                        </td>
                        {masterSubjects.map((ms: any, i: number) => {
                          const found = student.marks?.find((m: any) => getCanonicalSubjectName(m.subject) === ms.subject);
                          return (
                            <td key={i} className="hidden md:table-cell p-4 text-center">
                              <span className="font-bold text-gray-700">{found ? found.obtained : '-'}</span>
                            </td>
                          );
                        })}
                        <td className="p-4 text-center font-black text-indigo-600">
                          {student.total}
                        </td>
                        <td className="hidden md:table-cell p-4 text-center">
                          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-green-50 text-green-700 font-bold border border-green-100">
                            {student.percentage}%
                          </div>
                        </td>
                        <td className="hidden md:table-cell p-4 text-center hide-in-print">
                          <span className="inline-block px-3 py-1 rounded-full font-black text-sm text-fuchsia-700 bg-fuchsia-50 border border-fuchsia-200">
                            {student.grade || '-'}
                          </span>
                        </td>
                      </tr>

                      {/* Expanded Mobile Details */}
                      {expandedRow === (student.studentId || String(idx)) && (
                        <tr className="md:hidden bg-gradient-to-r from-indigo-50/50 to-fuchsia-50/50 border-b border-gray-100">
                          <td colSpan={3} className="p-4">
                            <div className="space-y-4">
                              <div className="flex justify-between items-center text-sm">
                                <span className="font-semibold text-gray-500">Roll No:</span>
                                <span className="font-bold text-gray-900">{student.rollNo || '-'}</span>
                              </div>
                              <div className="flex justify-between items-center text-sm">
                                <span className="font-semibold text-gray-500">Percentage:</span>
                                <span className="font-bold text-green-600">{student.percentage}%</span>
                              </div>
                              <div className="flex justify-between items-center text-sm">
                                <span className="font-semibold text-gray-500">Grade:</span>
                                <span className="font-bold text-fuchsia-600">{student.grade || '-'}</span>
                              </div>
                              
                              <div className="pt-2 border-t border-gray-200/60">
                                <p className="text-xs font-bold text-indigo-500 uppercase mb-2">Subject Marks</p>
                                <div className="grid grid-cols-2 gap-2">
                                  {masterSubjects.map((ms: any, i: number) => {
                                    const found = student.marks?.find((m: any) => getCanonicalSubjectName(m.subject) === ms.subject);
                                    return (
                                      <div key={i} className="flex justify-between items-center bg-white/80 backdrop-blur-sm p-2 rounded-lg border border-white shadow-sm">
                                        <span className="text-xs font-semibold text-gray-500 truncate mr-2">{ms.subject}</span>
                                        <span className="text-sm font-bold text-indigo-700">{found ? found.obtained : '-'}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Export Settings Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in no-print">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-slide-up">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-gradient-to-r from-indigo-50/50 to-white dark:from-slate-800/50 dark:to-slate-900">
              <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
                <Printer className="w-5 h-5 text-indigo-600" />
                PDF Export Settings
              </h3>
              <button onClick={() => setShowExportModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Report Title</label>
                <input 
                  type="text" 
                  value={exportSettings.title} 
                  onChange={e => setExportSettings({...exportSettings, title: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  placeholder="EXAMINATION RESULTS SUMMARY"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Exam Full Name</label>
                <input 
                  type="text" 
                  value={exportSettings.examName} 
                  onChange={e => setExportSettings({...exportSettings, examName: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  placeholder="e.g. FORMATIVE ASSESSMENT - I"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Class / Subtitle</label>
                  <input 
                    type="text" 
                    value={exportSettings.subtitle} 
                    onChange={e => setExportSettings({...exportSettings, subtitle: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Date</label>
                  <input 
                    type="text" 
                    value={exportSettings.date} 
                    onChange={e => setExportSettings({...exportSettings, date: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>
            </div>
            
            <div className="p-6 bg-slate-50 dark:bg-slate-800/30 flex gap-3 rounded-b-3xl">
              <button 
                onClick={() => setShowExportModal(false)}
                className="flex-1 px-4 py-3 rounded-xl font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  setShowExportModal(false);
                  handleDownloadPDF();
                }}
                className="flex-1 px-4 py-3 rounded-xl font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-md transition-all flex justify-center items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Generate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
