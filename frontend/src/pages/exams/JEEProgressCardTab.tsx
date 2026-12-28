import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getApiUrl } from '../../api/axios';
import { formatExamOptionLabel } from '../../utils/formatters';
import { sortClasses } from '../../utils/sortClasses';
import { Printer, Download, FileText, CheckCircle, Settings, Upload, Save, FileSpreadsheet } from 'lucide-react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { toJpeg } from 'html-to-image';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { triggerDownloadNotification } from "../../utils/downloadNotification";
import { shareFileNatively } from '../../utils/nativeShare';
import toast from 'react-hot-toast';
import { ProgressCardTemplate } from '../../components/Exams/ProgressCardTemplate';
import { generateJeeResultCardPdf, renderJeeResultCardCanvas } from '../../components/Exams/jeeProgressCardCanvas';
import { generatePreFinalResultCardPdf, renderPreFinalResultCardCanvas } from '../../components/Exams/preFinalProgressCardCanvas';
import { generateBoardObjectiveResultCardPdf, renderBoardObjectiveResultCardCanvas } from '../../components/Exams/boardObjectiveProgressCardCanvas';
import { ProgressCardSettingsModal } from '../../components/Exams/ProgressCardSettingsModal';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { SCHOOL_NAME, getSchoolBranding } from '../../config/branding';

export const JEEProgressCardTab: React.FC<{ exams: any[]; streamCategory?: 'JEE' | 'BOARD_OBJECTIVE' | 'NAVODAYA' | 'FA' | 'SA' }> = ({ exams, streamCategory }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const isTeacher = user?.role === 'TEACHER' || user?.role === 'ADMIN'; // Treated the same for this view per instructions
  const isStudent = user?.role === 'STUDENT';
  
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [studentsData, setStudentsData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  
  const [showSettings, setShowSettings] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const [signatureUrl, setSignatureUrl] = useState('');
  const [teacherSignatureUrl, setTeacherSignatureUrl] = useState('');
  const [examNameOverride, setExamNameOverride] = useState('');
  const [published, setPublished] = useState(false);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  // Lazy-mounted print queue: empty on page load so ZERO hidden 300 DPI canvases freeze the browser!
  const [printTargets, setPrintTargets] = useState<Array<{ data: any; idx: number }>>([]);
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);



  const API_BASE = getApiUrl();
  const resolveUrl = (url: string) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
    return `${API_BASE}${url}`;
  };

  const selectedExam = exams.find(e => e.id === selectedExamId);

  useEffect(() => {
    if (isStudent && !selectedExamId && exams.length > 0) {
      setSelectedExamId(exams[0].id);
    }
  }, [isStudent, selectedExamId, exams]);

  useEffect(() => {
    if (isStudent && selectedExam?.classes?.length > 0) {
      const hasValid = selectedExam.classes.some((c: any) => c.id === selectedClassId);
      if (!selectedClassId || !hasValid) {
        const sorted = sortClasses(selectedExam.classes);
        setSelectedClassId(sorted[0].id);
      }
    }
  }, [isStudent, selectedExam, selectedClassId]);

  useEffect(() => {
    if (!selectedExamId) return;
    Promise.all([
      api.get(`/api/exams/${selectedExamId}`),
      api.get('/api/settings').catch(() => ({ data: {} })) // fallback global settings
    ]).then(([examRes, settingsRes]: any) => {
      const examObj = examRes.data;
      const globalSettings = settingsRes.data?.data || settingsRes.data || {};
      setLogoUrl(examObj.admitCardSettings?.logoUrl || globalSettings.logoUrl || '');
      setSignatureUrl(examObj.admitCardSettings?.signatureUrl || examObj.admitCardSettings?.principalSignatureUrl || globalSettings.principalSignatureUrl || globalSettings.signatureUrl || '');
      setTeacherSignatureUrl(examObj.admitCardSettings?.teacherSignatureUrl || globalSettings.teacherSignatureUrl || '');
      setExamNameOverride(examObj.admitCardSettings?.examTitleOverride || examObj.name);
      setPublished(examObj.admitCardSettings?.progressCardPublished || false);
    }).catch(() => {});
  }, [selectedExamId]);


  useEffect(() => {
    const fetchExamData = async () => {
      if (!selectedExamId || !selectedClassId) {
        setStudentsData([]);
        return;
      }
      setLoading(true);
      try {
        // includePhoto=true: Progress cards need student photos
        const res: any = await api.get(`/api/exams/${selectedExamId}/results?classId=${selectedClassId}&includePhoto=true&t=${new Date().getTime()}`);

        const formattedData = (res.data?.data || res.data || []).map((s: any) => {
           let cName = s.className || '';
           let sec = '';
           if (cName && cName.includes(' - ')) {
              [cName, sec] = cName.split(' - ');
           }
           return {
              studentId: s.studentId,
              studentName: s.name,
              rollNo: s.rollNo,
              className: cName,
              section: sec,
              academicYear: s.academicYear || '',
              mobile: s.mobile || '-',
              rank: s.rank,
              total: s.total,
              marks: s.marks,
              photo: s.photo || ''
           };
        });
        setStudentsData(formattedData);
      } catch (e) {
        console.error('Error fetching progress card data', e);
        toast.error('Failed to load student data');
      } finally {
        setLoading(false);
      }
    };
    fetchExamData();
  }, [selectedExamId, selectedClassId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'signature' | 'teacherSignature' | 'logo') => {
    // Moved to Exam Creation
  };

  const handleSaveSettings = async () => {
    if (!selectedExamId) return;
    try {
      const currentRes: any = await api.get(`/api/exams/${selectedExamId}`);
      const currentSettings = currentRes.data?.admitCardSettings || {};
      const newSettings = { ...currentSettings, logoUrl, signatureUrl, teacherSignatureUrl, examNameOverride, progressCardPublished: published };
      
      // Save for current exam
      await api.post(`/api/exams/${selectedExamId}/admit-card-settings`, {
        admitCardPublished: selectedExam?.admitCardPublished || false,
        admitCardSettings: newSettings,
      });

      // Save globally for future exams
      await api.post('/api/settings', {
        logoUrl,
        principalSignatureUrl: signatureUrl,
        teacherSignatureUrl
      }).catch(err => console.warn('Could not save globally', err));
      
      toast.success('Settings saved successfully!');
      if (selectedExam) {
        selectedExam.admitCardSettings = newSettings;
      }
      setShowSettings(false);
    } catch (e: any) {
      toast.error('Failed to save settings: ' + e.message);
    }
  };

  const generatePDFForElement = async (el: HTMLElement, fileName: string) => {
    const dlContainer = document.getElementById('progress-cards-print-container');
    const origDlPosition = dlContainer?.style.position;
    const origDlLeft = dlContainer?.style.left;
    const origDlTop = dlContainer?.style.top;
    const origDlZIndex = dlContainer?.style.zIndex;
    const origDlOpacity = dlContainer?.style.opacity;
    const origDlVisibility = dlContainer?.style.visibility;
    const origDlDisplay = dlContainer?.style.display;
    
    // Save element original styles
    const originalPosition = el.style.position;
    const originalLeft = el.style.left;
    const originalTop = el.style.top;
    const originalZIndex = el.style.zIndex;
    const originalOpacity = el.style.opacity;
    const originalVisibility = el.style.visibility;
    const originalDisplay = el.style.display;

    // Bring container and element into active rendering layer so browser computes layout & renders images
    if (dlContainer) {
      dlContainer.style.position = 'fixed';
      dlContainer.style.left = '0';
      dlContainer.style.top = '0';
      dlContainer.style.width = '210mm';
      dlContainer.style.zIndex = '999999';
      dlContainer.style.opacity = '1';
      dlContainer.style.visibility = 'visible';
      dlContainer.style.display = 'block';
    }

    el.style.position = 'fixed';
    el.style.left = '0';
    el.style.top = '0';
    el.style.width = '210mm';
    el.style.minHeight = '297mm';
    el.style.height = '297mm';
    el.style.zIndex = '999999';
    el.style.opacity = '1';
    el.style.visibility = 'visible';
    el.style.display = 'block';

    // Wait for DOM layout & all <img> elements inside el to finish loading
    await new Promise(resolve => setTimeout(resolve, 250));
    const imgs = Array.from(el.querySelectorAll('img'));
    await Promise.all(
      imgs.map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise<void>(res => {
          const timer = setTimeout(res, 2000);
          img.addEventListener('load', () => { clearTimeout(timer); res(); }, { once: true });
          img.addEventListener('error', () => { clearTimeout(timer); res(); }, { once: true });
        });
      })
    );
    
    let pdf: any;
    try {
      pdf = new jsPDF('p', 'mm', 'a4');
      const pdfPageWidth = 210;
      const pdfPageHeight = 297;

      const w = Math.max(el.offsetWidth, 794);
      const h = Math.max(el.offsetHeight, 1123);
      const imgData = await toJpeg(el, { 
        cacheBust: false,
        pixelRatio: 2,
        quality: 0.95,
        backgroundColor: '#ffffff',
        width: w,
        height: h,
        onImageErrorHandler: () => null,
      } as any);
      
      const imgRatio = (w > 0 && h > 0) ? h / w : 1.414;
      const calculatedH = pdfPageWidth * imgRatio;
      const imgH = (!isNaN(calculatedH) && calculatedH > 0) ? Math.min(calculatedH, pdfPageHeight) : pdfPageHeight;
      
      if (imgData && imgData.length > 50) {
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfPageWidth, imgH, undefined, 'FAST');
      }
      
      return pdf;
    } finally {
      el.style.position = originalPosition;
      el.style.left = originalLeft;
      el.style.top = originalTop;
      el.style.zIndex = originalZIndex;
      el.style.opacity = originalOpacity;
      el.style.visibility = originalVisibility;
      el.style.display = originalDisplay;
      
      if (dlContainer) {
        dlContainer.style.position = origDlPosition || 'fixed';
        dlContainer.style.left = origDlLeft || '-9999px';
        dlContainer.style.top = origDlTop || '0';
        dlContainer.style.zIndex = origDlZIndex || '-9999';
        dlContainer.style.opacity = origDlOpacity || '0';
        dlContainer.style.visibility = origDlVisibility || 'hidden';
        dlContainer.style.display = origDlDisplay || 'none';
      }
    }
  };

  const isJeeTemplateActive = () => {
    const settingsObj = selectedExam?.admitCardSettings || {};
    const overrideTheme = settingsObj?.progressCardConfig?.themeOverride;
    if (overrideTheme) return overrideTheme === 'JEE';
    if (streamCategory === 'JEE') return true;
    const cat = String(selectedExam?.category || '').toUpperCase();
    if (cat === 'JEE') return true;
    const upper = String(examNameOverride || selectedExam?.name || '').toUpperCase();
    return upper.includes('JEE');
  };

  const isPreFinalTemplateActive = () => {
    const settingsObj = selectedExam?.admitCardSettings || {};
    const overrideTheme = settingsObj?.progressCardConfig?.themeOverride;
    if (overrideTheme) return overrideTheme === 'PRE_FINAL';
    const cat = String(selectedExam?.category || '').toUpperCase();
    if (cat === 'PRE_FINAL') return true;
    const upper = String(examNameOverride || selectedExam?.name || '').toUpperCase();
    return /PRE[\s\-_]*FINAL/.test(upper);
  };

  const isBoardObjectiveTemplateActive = () => {
    const settingsObj = selectedExam?.admitCardSettings || {};
    const overrideTheme = settingsObj?.progressCardConfig?.themeOverride;
    if (overrideTheme) return overrideTheme === 'BOARD_OBJECTIVE';
    if (isPreFinalTemplateActive() || isJeeTemplateActive()) return false;
    if (streamCategory === 'BOARD_OBJECTIVE') return true;
    const cat = String(selectedExam?.category || '').toUpperCase();
    if (cat === 'BOARD_OBJECTIVE') return true;
    const upper = String(examNameOverride || selectedExam?.name || '').toUpperCase();
    return upper.includes('BOARD') || upper.includes('OBJECTIVE');
  };

  const getCurrentCardSettings = () => ({
    ...(selectedExam?.admitCardSettings || {}),
    logoUrl,
    signatureUrl,
    teacherSignatureUrl,
    examNameOverride,
  });

  // Helper: wait for lazy-mounted HTML card(s) to render only when needed
  const mountHtmlPrintTargets = async (targets: Array<{ data: any; idx: number }>, waitMs = 300) => {
    setPrintTargets(targets);
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  };

  // Helper: print one or more 300 DPI canvas pages inside an isolated A4 iframe (low peak RAM!)
  const printCanvasPagesInIframe = async (indices: number[]) => {
    const isPreFinal = isPreFinalTemplateActive();
    const isJee = isJeeTemplateActive();
    const isBoardObjective = isBoardObjectiveTemplateActive();
    if (!isPreFinal && !isJee && !isBoardObjective) return false;

    const cardSettings = getCurrentCardSettings();
    const label = isPreFinal ? 'Pre Final' : isBoardObjective ? 'Board Objective' : 'JEE';
    const toastId = toast.loading(
      indices.length === 1
        ? `Preparing ${label} card for print...`
        : `Preparing ${indices.length} ${label} cards for print...`
    );
    setIsPreparingPrint(true);

    const blobUrls: string[] = [];
    try {
      for (let i = 0; i < indices.length; i++) {
        const idx = indices[i];
        const student = studentsData[idx];
        if (!student) continue;
        if (indices.length > 1 && i % 2 === 0) {
          toast.loading(`Rendering card ${i + 1} of ${indices.length}...`, { id: toastId });
        }
        const canvas = isPreFinal
          ? await renderPreFinalResultCardCanvas({ data: student, exam: selectedExam, settings: cardSettings })
          : isBoardObjective
            ? await renderBoardObjectiveResultCardCanvas({ data: student, exam: selectedExam, settings: cardSettings })
            : await renderJeeResultCardCanvas({ data: student, exam: selectedExam, settings: cardSettings });

        if (!canvas) continue;
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.96)
        );
        // Free raw 35MB RGBA canvas memory immediately before rendering the next student!
        canvas.width = 0;
        canvas.height = 0;
        if (blob) {
          blobUrls.push(URL.createObjectURL(blob));
        }
      }

      if (blobUrls.length === 0) {
        toast.dismiss(toastId);
        return false;
      }

      const oldIframe = document.getElementById('jy-progress-print-iframe');
      if (oldIframe) oldIframe.remove();

      const iframe = document.createElement('iframe');
      iframe.id = 'jy-progress-print-iframe';
      iframe.style.cssText =
        'position:fixed;top:0;left:0;width:210mm;height:297mm;border:0;opacity:0;pointer-events:none;z-index:-9999;';
      document.body.appendChild(iframe);

      const printDoc = iframe.contentDocument;
      const printWin = iframe.contentWindow;
      if (!printDoc || !printWin) {
        iframe.remove();
        toast.dismiss(toastId);
        return false;
      }

      const pagesHtml = blobUrls
        .map((url) => `<div class="page"><img src="${url}" alt="Result Card" /></div>`)
        .join('\n');

      printDoc.open();
      printDoc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Progress Cards</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    html, body { margin: 0; padding: 0; background: #fff; }
    .page { width: 210mm; height: 297mm; page-break-after: always; break-after: page; overflow: hidden; }
    .page:last-child { page-break-after: auto; break-after: auto; }
    img { width: 210mm; height: 297mm; display: block; object-fit: fill; }
  </style>
</head>
<body>${pagesHtml}</body>
</html>`);
      printDoc.close();

      const imgs = Array.from(printDoc.querySelectorAll('img'));
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((res) => {
                const timer = setTimeout(res, 4000);
                img.addEventListener('load', () => { clearTimeout(timer); res(); }, { once: true });
                img.addEventListener('error', () => { clearTimeout(timer); res(); }, { once: true });
              })
        )
      );

      toast.dismiss(toastId);

      const cleanup = () => {
        setTimeout(() => {
          if (iframe.parentNode) iframe.remove();
          blobUrls.forEach((u) => { try { URL.revokeObjectURL(u); } catch {} });
        }, 500);
      };
      printWin.addEventListener('afterprint', cleanup, { once: true });
      setTimeout(cleanup, 60000);

      printWin.focus();
      printWin.print();
      return true;
    } catch (e: any) {
      toast.error(`Failed to prepare print: ${e?.message || 'Unknown error'}`, { id: toastId });
      blobUrls.forEach((u) => { try { URL.revokeObjectURL(u); } catch {} });
      return false;
    } finally {
      setIsPreparingPrint(false);
    }
  };

  const handleDownloadSingle = async (studentId: string, studentName: string, index: number) => {
    const toastId = toast.loading(`Generating PDF for ${studentName}...`);
    try {
      let pdf: any = null;
      const isPreFinal = isPreFinalTemplateActive();
      const isBoardObjective = isBoardObjectiveTemplateActive();
      if (isPreFinal && studentsData[index]) {
        pdf = await generatePreFinalResultCardPdf({
          data: studentsData[index],
          exam: selectedExam,
          settings: getCurrentCardSettings(),
        });
      } else if (isBoardObjective && studentsData[index]) {
        pdf = await generateBoardObjectiveResultCardPdf({
          data: studentsData[index],
          exam: selectedExam,
          settings: getCurrentCardSettings(),
        });
      } else if (isJeeTemplateActive() && studentsData[index]) {
        pdf = await generateJeeResultCardPdf({
          data: studentsData[index],
          exam: selectedExam,
          settings: getCurrentCardSettings(),
        });
      }
      if (!pdf) {
        await mountHtmlPrintTargets([{ data: studentsData[index], idx: index }], 350);
        const el = document.getElementById(`progress-card-${index}`);
        if (!el) return toast.error('Could not find card element', { id: toastId });
        pdf = await generatePDFForElement(el, studentName);
        setPrintTargets([]);
      }
      const suffix = isPreFinal ? 'PreFinal' : isBoardObjective ? 'BoardObjective' : 'JEE';
      pdf.save(`${studentName}_${suffix}_ProgressCard.pdf`);
      toast.success("Downloaded successfully!", { id: toastId });
      triggerDownloadNotification("⬇️ Download Complete", `Progress Card for ${studentName} has been saved.`);
    } catch (e: any) {
      setPrintTargets([]);
      console.error(e);
      toast.error('Failed to generate PDF.', { id: toastId });
    }
  };

  const getWaUrl = (mobile: string, name?: string) => {
    let clean = (mobile || '').replace(/\D/g, '');
    if (clean.length === 10) clean = '91' + clean;
    const text = encodeURIComponent(`Hi! Please find attached the progress card for ${name || 'your child'}.`);
    return clean ? `https://wa.me/${clean}?text=${text}` : `https://wa.me/?text=${text}`;
  };

  const handleWhatsAppShare = async (studentId: string, studentName: string, index: number, mobile: string) => {
    const toastId = toast.loading(`Preparing card for ${studentName}...`);

    let blob: Blob | null = null;
    const isPreFinal = isPreFinalTemplateActive();
    const isBoardObjective = isBoardObjectiveTemplateActive();
    try {
      let pdf: any = null;
      if (isPreFinal && studentsData[index]) {
        pdf = await generatePreFinalResultCardPdf({
          data: studentsData[index],
          exam: selectedExam,
          settings: getCurrentCardSettings(),
        });
      } else if (isBoardObjective && studentsData[index]) {
        pdf = await generateBoardObjectiveResultCardPdf({
          data: studentsData[index],
          exam: selectedExam,
          settings: getCurrentCardSettings(),
        });
      } else if (isJeeTemplateActive() && studentsData[index]) {
        pdf = await generateJeeResultCardPdf({
          data: studentsData[index],
          exam: selectedExam,
          settings: getCurrentCardSettings(),
        });
      }
      if (!pdf) {
        await mountHtmlPrintTargets([{ data: studentsData[index], idx: index }], 350);
        const el = document.getElementById(`progress-card-${index}`);
        if (!el) {
          setPrintTargets([]);
          toast.error('Could not find card element', { id: toastId });
          return;
        }
        pdf = await generatePDFForElement(el, studentName);
        setPrintTargets([]);
      }
      blob = pdf.output('blob');
    } catch (e) {
      console.error('PDF generation failed:', e);
    }

    if (!blob) {
      toast.error('Failed to generate card PDF.', { id: toastId });
      return;
    }

    const cleanName = (studentName || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_');
    const suffix = isPreFinal ? 'PreFinal' : isBoardObjective ? 'BoardObjective' : 'JEE';
    const fileName = `${cleanName}_${suffix}_ProgressCard.pdf`;
    
    toast.dismiss(toastId);
    
    // 1. Try fully native sharing (Image file attached directly!)
    const shareText = `Progress Card for *${studentName}*`;
    const didShareNatively = await shareFileNatively(blob, fileName, shareText);
    
    if (didShareNatively) {
      return; // Success!
    }

    // 2. Fallback: No link sharing! We download the image and open WhatsApp.
    toast.loading(`Preparing card for ${studentName}...`, { id: toastId });
    
    // Attempt to copy image to clipboard (works on some devices)
    try {
      const clipboardItem = new ClipboardItem({ [blob.type]: blob });
      await navigator.clipboard.write([clipboardItem]);
      toast.success('Image copied! Just PASTE it in WhatsApp.', { id: toastId });
    } catch (err) {
      // If clipboard fails, just download the image
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName;
      a.click();
      toast.success('Image downloaded! Attach it in WhatsApp.', { id: toastId });
    }

    // Open WhatsApp
    const msg = `${shareText}`;
    setTimeout(() => {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_system');
    }, 1000);
  };

  const handleDownloadAllZip = async () => {
    if (studentsData.length === 0) return;
    setIsDownloading(true);
    const loadingToastId = toast.loading(`Generating ${studentsData.length} progress cards...`);
    try {
      const zip = new JSZip();

      // Fast TRUE 300 DPI canvas path for Pre Final, Board Objective & JEE Result Card templates
      if (isPreFinalTemplateActive()) {
        const cardSettings = getCurrentCardSettings();
        let builtCount = 0;
        for (let i = 0; i < studentsData.length; i++) {
          const data = studentsData[i];
          if (i % 3 === 0) {
            toast.loading(`Generated ${i} of ${studentsData.length}...`, { id: loadingToastId });
          }
          const pdf = await generatePreFinalResultCardPdf({
            data,
            exam: selectedExam,
            settings: cardSettings,
          });
          if (pdf) {
            const safeName = String(data.studentName || `Student_${i + 1}`)
              .replace(/[^a-zA-Z0-9_-]+/g, '_');
            zip.file(`${safeName}_PreFinal_ResultCard.pdf`, pdf.output('blob'));
            builtCount += 1;
          }
        }
        if (builtCount > 0) {
          toast.loading('Zipping files...', { id: loadingToastId });
          const content = await zip.generateAsync({ type: 'blob' });
          saveAs(content, `PreFinal_ResultCards_${builtCount}.zip`);
          toast.success('Downloaded all Pre Final progress cards successfully!', { id: loadingToastId });
          triggerDownloadNotification('Download Complete', `All ${builtCount} Pre Final progress cards have been downloaded.`);
          return;
        }
      }

      if (isBoardObjectiveTemplateActive()) {
        const cardSettings = getCurrentCardSettings();
        let builtCount = 0;
        for (let i = 0; i < studentsData.length; i++) {
          const data = studentsData[i];
          if (i % 3 === 0) {
            toast.loading(`Generated ${i} of ${studentsData.length}...`, { id: loadingToastId });
          }
          const pdf = await generateBoardObjectiveResultCardPdf({
            data,
            exam: selectedExam,
            settings: cardSettings,
          });
          if (pdf) {
            const safeName = String(data.studentName || `Student_${i + 1}`)
              .replace(/[^a-zA-Z0-9_-]+/g, '_');
            zip.file(`${safeName}_BoardObjective_ResultCard.pdf`, pdf.output('blob'));
            builtCount += 1;
          }
        }
        if (builtCount > 0) {
          toast.loading('Zipping files...', { id: loadingToastId });
          const content = await zip.generateAsync({ type: 'blob' });
          saveAs(content, `BoardObjective_ResultCards_${builtCount}.zip`);
          toast.success('Downloaded all Board Objective progress cards successfully!', { id: loadingToastId });
          triggerDownloadNotification('Download Complete', `All ${builtCount} Board Objective progress cards have been downloaded.`);
          return;
        }
      }

      if (isJeeTemplateActive()) {
        const cardSettings = getCurrentCardSettings();
        let builtCount = 0;
        for (let i = 0; i < studentsData.length; i++) {
          const data = studentsData[i];
          if (i % 3 === 0) {
            toast.loading(`Generated ${i} of ${studentsData.length}...`, { id: loadingToastId });
          }
          const pdf = await generateJeeResultCardPdf({
            data,
            exam: selectedExam,
            settings: cardSettings,
          });
          if (pdf) {
            const safeName = String(data.studentName || `Student_${i + 1}`)
              .replace(/[^a-zA-Z0-9_-]+/g, '_');
            zip.file(`${safeName}_JEE_ResultCard.pdf`, pdf.output('blob'));
            builtCount += 1;
          }
        }
        if (builtCount > 0) {
          toast.loading('Zipping files...', { id: loadingToastId });
          const content = await zip.generateAsync({ type: 'blob' });
          saveAs(content, `JEE_ResultCards_${builtCount}.zip`);
          toast.success('Downloaded all progress cards successfully!', { id: loadingToastId });
          triggerDownloadNotification('Download Complete', `All ${builtCount} progress cards have been downloaded.`);
          return;
        }
      }
      
      // HTML fallback path: mount cards lazily only while building the ZIP
      await mountHtmlPrintTargets(
        studentsData.map((data, idx) => ({ data, idx })),
        500
      );

      const dlContainer = document.getElementById('progress-cards-print-container');
      const origDlPosition = dlContainer?.style.position;
      const origDlLeft = dlContainer?.style.left;
      const origDlTop = dlContainer?.style.top;
      const origDlZIndex = dlContainer?.style.zIndex;
      const origDlOpacity = dlContainer?.style.opacity;
      const origDlVisibility = dlContainer?.style.visibility;
      const origDlDisplay = dlContainer?.style.display;

      if (dlContainer) {
        dlContainer.style.position = 'fixed';
        dlContainer.style.left = '0';
        dlContainer.style.top = '0';
        dlContainer.style.width = '210mm';
        dlContainer.style.zIndex = '999999';
        dlContainer.style.opacity = '1';
        dlContainer.style.visibility = 'visible';
        dlContainer.style.display = 'block';
      }

      await new Promise(resolve => setTimeout(resolve, 600));

      for (let i = 0; i < studentsData.length; i++) {
        const el = document.getElementById(`progress-card-${i}`);
        const data = studentsData[i];
        if (!el) continue;
        
        if (i % 5 === 0) toast.loading(`Generated ${i} of ${studentsData.length}...`, { id: loadingToastId });

        el.style.position = 'fixed';
        el.style.left = '0';
        el.style.top = '0';
        el.style.width = '210mm';
        el.style.minHeight = '297mm';
        el.style.height = '297mm';
        el.style.zIndex = '999999';
        el.style.opacity = '1';
        el.style.visibility = 'visible';
        el.style.display = 'block';

        await new Promise(resolve => setTimeout(resolve, 150));

        const w = Math.max(el.offsetWidth, 794);
        const h = Math.max(el.offsetHeight, 1123);
        const imgData = await toJpeg(el, { 
          cacheBust: true,
          pixelRatio: 2,
          quality: 0.95,
          backgroundColor: '#ffffff',
          width: w,
          height: h,
          onImageErrorHandler: () => null,
        } as any);
        
        const imgRatio = (w > 0 && h > 0) ? h / w : 1.414;
        const calculatedH = 210 * imgRatio;
        const imgH = (!isNaN(calculatedH) && calculatedH > 0) ? Math.min(calculatedH, 297) : 297;
        
        const pdf = new jsPDF('p', 'mm', 'a4');
        if (imgData && imgData.length > 50) {
          pdf.addImage(imgData, 'JPEG', 0, 0, 210, imgH, undefined, 'FAST');
        }
        const fileName = `${data.studentName || `Student_${i+1}`}_ProgressCard.pdf`;
        zip.file(fileName, pdf.output('blob'));
        
        el.style.display = 'none';
        el.style.visibility = 'hidden';
      }
      
      if (dlContainer) {
        dlContainer.style.position = origDlPosition || 'fixed';
        dlContainer.style.left = origDlLeft || '-9999px';
        dlContainer.style.top = origDlTop || '0';
        dlContainer.style.zIndex = origDlZIndex || '-9999';
        dlContainer.style.opacity = origDlOpacity || '0';
        dlContainer.style.visibility = origDlVisibility || 'hidden';
        dlContainer.style.display = origDlDisplay || 'none';
      }

      toast.loading('Zipping files...', { id: loadingToastId });
      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `JEE_ProgressCards_${studentsData.length}.zip`);
      toast.success("Downloaded all progress cards successfully!", { id: loadingToastId });
      triggerDownloadNotification("⬇️ Download Complete", `All ${studentsData.length} progress cards have been downloaded.`);
    } catch (e: any) {
      console.error('Zip generation error:', e);
      toast.error(`Failed to generate zip: ${e.message}`, { id: loadingToastId });
    } finally {
      setPrintTargets([]);
      setIsDownloading(false);
    }
  };

  const handlePrintAll = async () => {
    if (studentsData.length === 0 || isPreparingPrint) return;
    // Fast low-RAM 300 DPI iframe print path for Pre Final, Board Objective & JEE
    const printedViaCanvas = await printCanvasPagesInIframe(studentsData.map((_, i) => i));
    if (printedViaCanvas) return;

    // Lazy HTML print fallback for FA / SA / NAVODAYA
    await mountHtmlPrintTargets(
      studentsData.map((data, idx) => ({ data, idx })),
      600
    );
    const parentContainer = document.getElementById('progress-cards-print-container');
    if (parentContainer) {
      parentContainer.classList.remove('hidden');
      parentContainer.style.display = 'block';
    }

    const cards = document.querySelectorAll('.progress-card-wrapper');
    cards.forEach((el) => {
      (el as HTMLElement).style.display = 'flex';
    });

    window.print();

    cards.forEach((el) => {
      (el as HTMLElement).style.display = '';
    });

    if (parentContainer) {
      parentContainer.classList.add('hidden');
      parentContainer.style.display = '';
    }
    setPrintTargets([]);
  };

  const handlePrintSingle = async (idx: number) => {
    if (!studentsData[idx] || isPreparingPrint) return;
    // Fast single-card 300 DPI iframe print path for Pre Final, Board Objective & JEE
    const printedViaCanvas = await printCanvasPagesInIframe([idx]);
    if (printedViaCanvas) return;

    // Lazy HTML print fallback for FA / SA / NAVODAYA
    await mountHtmlPrintTargets([{ data: studentsData[idx], idx }], 400);
    const parentContainer = document.getElementById('progress-cards-print-container');
    if (parentContainer) {
      parentContainer.classList.remove('hidden');
      parentContainer.style.display = 'block';
    }

    const cards = document.querySelectorAll('.progress-card-wrapper');
    cards.forEach((el) => {
      (el as HTMLElement).style.display = 'flex';
    });

    window.print();

    cards.forEach((el) => {
      (el as HTMLElement).style.display = '';
    });

    if (parentContainer) {
      parentContainer.classList.add('hidden');
      parentContainer.style.display = '';
    }
    setPrintTargets([]);
  };

  // ----- REPORTS GENERATION LOGIC -----
  
  const generateTabularPDF = (data: any[], title: string, subTitle: string, filename: string) => {
    try {
      const doc = new jsPDF('l', 'mm', 'a4');
      const pageWidth = 297;
      const pageHeight = 210;
      const margin = 14;
      const usableWidth = pageWidth - 2 * margin;

      const schoolName = getSchoolBranding().schoolName || SCHOOL_NAME;
      const headers = ['S.No / Rank', 'Student ID', 'Student Name', 'Class', 'Section', 'Mobile', 'Mat', 'Phy', 'Che', 'Total'];

      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text(schoolName, pageWidth / 2, 16, { align: 'center' });

      doc.setFontSize(14);
      doc.setFont('helvetica', 'normal');
      doc.text(title, pageWidth / 2, 24, { align: 'center' });

      doc.setFontSize(11);
      doc.text(subTitle, pageWidth / 2, 30, { align: 'center' });

      const dateStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      doc.setFontSize(9);
      doc.text(`Generated: ${dateStr}`, pageWidth - margin, 36, { align: 'right' });

      const colWidths = [20, 30, 50, 20, 20, 30, 16, 16, 16, 20];
      const totalColWidth = colWidths.reduce((a, b) => a + b, 0);
      const scale = usableWidth / totalColWidth;
      const scaledWidths = colWidths.map(w => w * scale);

      let y = 42;
      const rowHeight = 7;
      const headerHeight = 9;

      // Draw Headers
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      let x = margin;
      headers.forEach((h, i) => {
          doc.rect(x, y, scaledWidths[i], headerHeight, 'S');
          doc.text(h, x + scaledWidths[i] / 2, y + headerHeight / 2 + 1.5, { align: 'center' });
          x += scaledWidths[i];
      });
      y += headerHeight;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);

      data.forEach((row, idx) => {
          if (y + rowHeight > pageHeight - margin) {
              doc.addPage();
              y = margin + 4;
              doc.setFontSize(9);
              doc.setFont('helvetica', 'bold');
              x = margin;
              headers.forEach((h, i) => {
                  doc.rect(x, y, scaledWidths[i], headerHeight, 'S');
                  doc.text(h, x + scaledWidths[i] / 2, y + headerHeight / 2 + 1.5, { align: 'center' });
                  x += scaledWidths[i];
              });
              y += headerHeight;
              doc.setFont('helvetica', 'normal');
              doc.setFontSize(8);
          }

          x = margin;
          const rowData = [
            `#${row.rank}`, 
            row.rollNo || row.studentId, 
            row.studentName, 
            row.className, 
            row.section, 
            row.mobile,
            row.marks?.find((m:any) => m.subject?.toLowerCase().startsWith('mat'))?.obtained || '-',
            row.marks?.find((m:any) => m.subject?.toLowerCase().startsWith('phy'))?.obtained || '-',
            row.marks?.find((m:any) => m.subject?.toLowerCase().startsWith('che'))?.obtained || '-',
            String(row.total)
          ];

          rowData.forEach((cell, i) => {
              doc.rect(x, y, scaledWidths[i], rowHeight, 'S');
              const align = (i === 0 || i === 1 || i === 5 || i > 5) ? 'center' : 'left';
              const pad = align === 'center' ? scaledWidths[i] / 2 : 2;
              doc.text(String(cell), x + pad, y + rowHeight / 2 + 1.5, { align: align as 'center'|'left' });
              x += scaledWidths[i];
          });
          y += rowHeight;
      });

      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.text('★ This is a system-generated report ★', pageWidth / 2, pageHeight - 6, { align: 'center' });

      doc.save(filename);
      toast.success('Report Downloaded Successfully!');
    } catch (e: any) {
      console.error(e);
      toast.error('Failed to generate report: ' + e.message);
    }
  };

  const handleClassWiseReport = () => {
    if (studentsData.length === 0) return toast.error('No student data found');
    const cName = selectedExam?.classes?.find((c:any) => c.id === selectedClassId);
    generateTabularPDF(
      studentsData, 
      `CLASS WISE REPORT (${cName ? cName.name + '-' + cName.section : 'Class'})`,
      `${selectedExam?.name || 'Examination'} · Result Summary`,
      `ClassWiseReport_${selectedClassId}.pdf`
    );
  };

  const uniqueSubjects = Array.from(
    new Set(
      studentsData.flatMap((s) => s.marks?.map((m: any) => m.subject?.trim().toUpperCase() || '') || []).filter(Boolean)
    )
  );

  const handleOverallRankList = async (format: 'pdf' | 'excel') => {
    setIsGeneratingReport(true);
    const toastId = toast.loading('Fetching all results and generating report...');
    try {
      // Fetch all results without class filter
      const res: any = await api.get(`/api/exams/${selectedExamId}/results`);
      const allData = (res.data?.data || res.data || []).map((s: any) => {
        let cName = s.className;
        let sec = '';
        if (cName.includes(' - ')) {
           [cName, sec] = cName.split(' - ');
        }
        return {
           studentId: s.studentId,
           studentName: s.name,
           rollNo: s.rollNo,
           className: cName,
           section: sec,
           mobile: s.mobile || '-',
           rank: s.rank, // Backend natively calculates this when no class is provided
           total: s.total,
           marks: s.marks
        };
      });

      if (allData.length === 0) {
        toast.error('No students found for this exam', { id: toastId });
        return;
      }

      toast.success('Data fetched. Preparing file...', { id: toastId });

      if (format === 'pdf') {
        generateTabularPDF(
          allData, 
          'OVERALL RANK LIST (All Students)',
          `${selectedExam?.name || 'Examination'} · Rank Wise Summary (Total: ${allData.length})`,
          `Overall_RankList_${selectedExamId}.pdf`
        );
      } else {
        // Excel Export
        const excelData = [['Rank', 'Student Name', 'Class', 'Section', 'Student ID', 'Mobile', 'Mat', 'Phy', 'Che', 'Total']];
        allData.forEach((row: any) => {
          excelData.push([
            row.rank,
            row.studentName,
            row.className,
            row.section,
            row.rollNo || row.studentId,
            row.mobile,
            row.marks?.find((m:any) => m.subject?.toLowerCase().startsWith('mat'))?.obtained || '-',
            row.marks?.find((m:any) => m.subject?.toLowerCase().startsWith('phy'))?.obtained || '-',
            row.marks?.find((m:any) => m.subject?.toLowerCase().startsWith('che'))?.obtained || '-',
            row.total
          ]);
        });
        const XLSX = await import('xlsx');
        const ws = XLSX.utils.aoa_to_sheet(excelData);
        ws['!cols'] = [{wch: 8}, {wch: 30}, {wch: 15}, {wch: 15}, {wch: 20}, {wch: 15}, {wch: 10}, {wch: 10}, {wch: 10}, {wch: 12}];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Overall Rank List');
        XLSX.writeFile(wb, `Overall_RankList_${selectedExamId}.xlsx`);
      }
    } catch (e: any) {
      console.error(e);
      toast.error('Failed to generate overall report', { id: toastId });
    } finally {
      setIsGeneratingReport(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white/60 dark:bg-slate-900/50 backdrop-blur-md p-6 rounded-3xl border border-white/20 shadow-[0_8px_30px_rgb(0,0,0,0.04)] print:hidden gap-4 animate-fade-in-up">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full sm:w-auto">
          <div className="bg-gradient-to-br from-violet-500 to-fuchsia-600 p-3.5 rounded-2xl shadow-lg shadow-fuchsia-500/30 text-white shrink-0 hidden sm:block">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div className="flex flex-col sm:flex-row w-full gap-3">
            <select 
              value={selectedExamId} 
              onChange={e => { setSelectedExamId(e.target.value); setSelectedClassId(''); }} 
              className="appearance-none bg-white dark:bg-slate-800 border-2 border-fuchsia-100 dark:border-fuchsia-900/30 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-fuchsia-500/20 focus:border-fuchsia-400 transition-all shadow-sm cursor-pointer w-full sm:min-w-[220px] truncate"
            >
              <option value="" className="text-xs font-medium">-- Choose Exam --</option>
              {exams.map(e => <option key={e.id} value={e.id} className="text-xs font-medium">{formatExamOptionLabel(e.name)}</option>)}
            </select>

            {selectedExam && (
              isStudent && (selectedExam.classes?.length || 0) <= 1 ? (
                <div className="bg-fuchsia-50 border-2 border-fuchsia-100 rounded-xl px-4 py-3 text-sm font-extrabold text-fuchsia-800 flex items-center whitespace-nowrap">
                  Class: {selectedExam.classes?.[0] ? `${selectedExam.classes[0].name}-${selectedExam.classes[0].section}` : 'My Class'}
                </div>
              ) : (
                <select 
                  value={selectedClassId} 
                  onChange={e => setSelectedClassId(e.target.value)} 
                  className="appearance-none bg-white border-2 border-fuchsia-100 rounded-xl px-4 py-3 text-sm font-extrabold text-slate-700 focus:outline-none focus:ring-4 focus:ring-fuchsia-500/20 focus:border-fuchsia-400 transition-all shadow-sm cursor-pointer w-full sm:min-w-[180px]"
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
        
        {/* Settings Button for Super Admin */}
        {isSuperAdmin && selectedExam && (
          <div className="flex flex-wrap sm:flex-nowrap gap-2 w-full sm:w-auto mt-2 sm:mt-0 justify-end">
             <button 
               onClick={() => navigate('/exams/progress-card-settings', {
                 state: {
                   exam: selectedExam,
                   streamCategory,
                   sampleStudent: studentsData[0],
                   initialSettings: { ...(selectedExam?.admitCardSettings || {}), logoUrl, signatureUrl, teacherSignatureUrl, examNameOverride },
                   returnTab: 'jee-progress-card',
                 },
               })} 
               className="bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-fuchsia-400 hover:text-fuchsia-500 hover:bg-fuchsia-50 shadow-sm px-4 py-2 rounded-xl text-xs uppercase tracking-widest font-black transition-all duration-300 flex items-center gap-2 cursor-pointer"
             >
               <Settings className="w-4 h-4" /> Settings
             </button>
             {!published ? (
               <button 
                 onClick={async () => {
                   const confirmPublish = window.confirm('Are you sure you want to publish these results?');
                   if (confirmPublish) {
                     setPublished(true);
                     try {
                       const currentRes: any = await api.get(`/api/exams/${selectedExamId}`);
                       const currentSettings = currentRes.data?.admitCardSettings || {};
                       const newSettings = { ...currentSettings, progressCardPublished: true };
                       await api.post(`/api/exams/${selectedExamId}/admit-card-settings`, {
                         admitCardPublished: selectedExam?.admitCardPublished || false,
                         admitCardSettings: newSettings
                       });
                       toast.success('Results published successfully!');
                     } catch (e: any) {
                       toast.error('Failed to publish');
                       setPublished(false);
                     }
                   }
                 }} 
                 className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-md shadow-emerald-500/20 hover:-translate-y-0.5 px-4 py-2 rounded-xl text-xs uppercase tracking-widest font-black transition-all duration-300 flex items-center gap-2"
               >
                 <CheckCircle className="w-4 h-4" /> Publish Cards
               </button>
             ) : (
               <div className="flex items-center gap-2 flex-1 md:flex-none">
                 <span className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 shadow-sm">
                   <CheckCircle className="w-4 h-4" /> Published
                 </span>
               </div>
             )}
          </div>
        )}
      </div>

      {/* Super Admin Settings Studio Modal */}
      {showSettings && selectedExamId && isSuperAdmin && (
        <ProgressCardSettingsModal
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          exam={selectedExam}
          streamCategory={streamCategory}
          sampleStudent={studentsData[0]}
          initialSettings={{ ...(selectedExam?.admitCardSettings || {}), logoUrl, signatureUrl, teacherSignatureUrl, examNameOverride }}
          onSaved={(newSettings, nextExamOverride) => {
            if (selectedExam) selectedExam.admitCardSettings = newSettings;
            setExamNameOverride(nextExamOverride);
          }}
        />
      )}

      {/* Global Actions - Visible ONLY to Super Admin */}
      {isSuperAdmin && studentsData.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print:hidden animate-fade-in-up">
            <button 
              onClick={handleDownloadAllZip} 
              disabled={isDownloading} 
              className="flex items-center justify-center gap-2 p-3.5 bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 text-white rounded-xl shadow-md shadow-pink-500/20 font-bold text-xs sm:text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50"
            >
               {isDownloading ? <LoadingSpinner size="sm" /> : <Download className="w-4 h-4 shrink-0" />}
               <span>Download ZIP</span>
            </button>

            <button 
              onClick={handlePrintAll} 
              className="flex items-center justify-center gap-2 p-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl shadow-md shadow-indigo-500/20 font-bold text-xs sm:text-sm transition-all hover:-translate-y-0.5 active:scale-95"
            >
               <Printer className="w-4 h-4 shrink-0" />
               <span>Print All Cards</span>
            </button>

            <button 
              onClick={handleClassWiseReport} 
              className="flex items-center justify-center gap-2 p-3.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl shadow-md shadow-blue-500/20 font-bold text-xs sm:text-sm transition-all hover:-translate-y-0.5 active:scale-95"
            >
               <FileText className="w-4 h-4 shrink-0" />
               <span>Class Report</span>
            </button>

            <button 
              onClick={() => handleOverallRankList('excel')} 
              disabled={isGeneratingReport} 
              className="flex items-center justify-center gap-2 p-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl shadow-md shadow-emerald-500/20 font-bold text-xs sm:text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50"
            >
               <FileSpreadsheet className="w-4 h-4 shrink-0" />
               <span>Rank List (Excel)</span>
            </button>
        </div>
      )}

      {loading && <div className="p-12 text-center text-slate-400 font-bold animate-pulse"><LoadingSpinner size="lg" /></div>}

      {!loading && studentsData.length > 0 && (
        !isSuperAdmin && !published ? (
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl p-16 flex flex-col items-center justify-center text-center shadow-sm border border-slate-200/60">
            <CheckCircle className="w-16 h-16 text-slate-300 mb-4" />
            <h3 className="text-xl font-black text-slate-700 dark:text-slate-200">Not Published Yet</h3>
            <p className="text-sm font-semibold text-slate-500 mt-2 max-w-md">The progress cards for this exam have not been published by the administration. Please check back later.</p>
          </div>
        ) : (
        <>
          {/* Mobile-friendly Rank List for Teachers & Super Admins */}
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-200/60 dark:border-slate-800 overflow-hidden print:hidden animate-fade-in-up delay-150 w-full">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex justify-between items-center">
              <div>
                <h3 className="font-black text-slate-800 dark:text-slate-200">Class Rank List</h3>
                <p className="text-xs font-semibold text-slate-500">Generated {studentsData.length} cards based on exam results.</p>
              </div>
              {isSuperAdmin && (
                 <button onClick={handlePrintAll} className="hidden md:flex whitespace-nowrap flex-shrink-0 bg-gradient-to-r from-fuchsia-500 to-rose-600 hover:from-fuchsia-600 hover:to-rose-700 text-white shadow-md shadow-fuchsia-500/20 hover:-translate-y-0.5 px-4 py-2.5 rounded-xl text-xs uppercase tracking-widest font-black transition-all duration-300 items-center gap-2">
                    <Printer className="w-4 h-4 shrink-0" /> Print All Cards
                 </button>
              )}
            </div>
            
            {/* Table layout */}
            <div className="w-full overflow-hidden overflow-x-auto">
              <table className="w-full text-sm text-left whitespace-nowrap">
                <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-widest border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-3 px-4 font-bold text-center">S.No</th>
                    <th className="py-3 px-4 font-bold">Student Name</th>
                    {!isTeacher && <th className="py-3 px-4 font-bold">Student ID</th>}
                    {uniqueSubjects.map((subject, i) => (
                      <th key={i} className="py-3 px-4 font-bold text-center" title={subject}>{subject.substring(0, 3)}</th>
                    ))}
                    <th className="py-3 px-4 font-bold text-center">Total</th>
                    <th className="py-3 px-4 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {studentsData.map((data, idx) => (
                    <React.Fragment key={data.studentId}>
                    <tr onClick={() => setExpandedRow(expandedRow === data.studentId ? null : data.studentId)} 
                      className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors bg-white dark:bg-slate-900 cursor-pointer md:cursor-auto"
                    >
                      <td className="py-3 px-4 text-center">
                        <span className="font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-1 rounded-md text-xs">#{data.rank}</span>
                      </td>
                      <td className="py-3 px-4 font-bold text-gray-900 dark:text-slate-200">
                        {data.studentName}
                      </td>
                      {!isTeacher && <td className="py-3 px-4 text-gray-600 dark:text-slate-400 font-medium">{data.rollNo || '-'}</td>}
                      
                      {uniqueSubjects.map((subject, i) => (
                         <td key={i} className="py-3 px-4 text-center font-medium text-gray-700 dark:text-slate-300">
                           {data.marks?.find((m: any) => (m.subject?.trim().toUpperCase() || '') === subject)?.obtained ?? '-'}
                         </td>
                      ))}

                      <td className="py-3 px-4 text-center">
                        <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">{data.total}</span>
                      </td>
                      
                      <td className="py-3 px-4 flex justify-end gap-1.5 items-center">
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleWhatsAppShare(data.studentId, data.studentName, idx, data.mobile); }} 
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow-md shadow-emerald-600/30 transition-all shrink-0 cursor-pointer active:scale-95" 
                          title="Share Progress Card on WhatsApp"
                        >
                            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
                            </svg>
                            <span className="uppercase tracking-wider">Share</span>
                        </button>
                        {isSuperAdmin && (
                          <button onClick={(e) => { e.stopPropagation(); handlePrintSingle(idx); }} className="bg-blue-50 hover:bg-blue-100 text-blue-600 p-1.5 rounded-lg text-xs font-semibold flex items-center justify-center transition-colors shrink-0" title="Print Card">
                              <Printer className="w-4 h-4" />
                          </button>
                        )}
                        {isSuperAdmin && (
                          <button onClick={(e) => { e.stopPropagation(); handleDownloadSingle(data.studentId, data.studentName, idx); }} className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 p-1.5 rounded-lg text-xs font-semibold flex items-center justify-center transition-colors shrink-0" title="Download PDF">
                              <Download className="w-4 h-4" /> 
                          </button>
                        )}
                      </td>
                    </tr>
                    {expandedRow === data.studentId && (
                    <tr className="md:hidden bg-indigo-50/20 dark:bg-indigo-900/10 border-b border-gray-100 dark:border-slate-800">
                       <td colSpan={10} className="px-4 py-3">
                          <div className="flex flex-col gap-3 w-full">
                            <div className="grid grid-cols-3 gap-2 w-full text-center">
                               {uniqueSubjects.map((subject, i) => (
                                 <div key={i} className="bg-white dark:bg-slate-800 border border-indigo-100 dark:border-indigo-900/30 rounded-lg p-2 shadow-sm">
                                    <div className="text-[10px] font-bold text-gray-500 uppercase">{subject.substring(0, 3)}</div>
                                    <div className="font-black text-indigo-700 dark:text-indigo-400">{data.marks?.find((m: any) => (m.subject?.trim().toUpperCase() || '') === subject)?.obtained ?? '-'}</div>
                                 </div>
                               ))}
                            </div>
                            
                            <button 
                              onClick={(e) => { e.stopPropagation(); handleWhatsAppShare(data.studentId, data.studentName, idx, data.mobile); }}
                              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-2.5 rounded-xl flex items-center justify-center gap-2 shadow-md shadow-emerald-600/30 transition-all cursor-pointer active:scale-95"
                            >
                              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
                              </svg>
                              SHARE PROGRESS CARD (PDF) ON WHATSAPP
                            </button>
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

          {/* Hidden Container for Printing & PDF Generation */}
          <div id="progress-cards-print-container" className="hidden print:block print-area bg-white p-0">
            <style dangerouslySetInnerHTML={{__html: `
            @media print {
              @page { size: A4 portrait; margin: 0; }
              body * { visibility: hidden; }
              .print-area, .print-area * { visibility: visible; }
              .print-area { position: absolute; left: 0; top: 0; width: 100%; background: white !important; display: block !important; padding: 0 !important; margin: 0 !important; }
              html, body { height: 100%; background: white !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
              .progress-card-wrapper { page-break-after: always; break-after: page; page-break-inside: avoid; display: block !important; width: 210mm !important; min-height: 297mm !important; height: 297mm !important; margin: 0 auto !important; }
              .progress-card-wrapper:last-child { page-break-after: auto; break-after: auto; }
            }
          `}} />
          
            {printTargets.map(({ data, idx }) => (
              <div key={data.studentId} id={`progress-card-${idx}`} className="progress-card-wrapper bg-white hidden" style={{ width: '210mm', minHeight: '297mm', height: '297mm', boxSizing: 'border-box' }}>
                <ProgressCardTemplate data={data} exam={selectedExam} settings={{ ...(selectedExam?.admitCardSettings || {}), logoUrl, signatureUrl, teacherSignatureUrl, examNameOverride }} streamCategory={streamCategory} />
              </div>
            ))}
          </div>
        </>
        )
      )}

      {!loading && selectedExamId && selectedClassId && studentsData.length === 0 && (
        <div className="p-12 text-center text-gray-400 font-medium bg-white rounded-xl border border-gray-100">
          No results found for this class. Make sure marks are entered and finalized.
        </div>
      )}
    </div>
  );
};


