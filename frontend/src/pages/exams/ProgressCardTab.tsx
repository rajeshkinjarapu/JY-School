import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { formatExamOptionLabel } from '../../utils/formatters';
import { sortClasses } from '../../utils/sortClasses';
import { Printer, Download, FileText, CheckCircle, Settings, Upload, Save, MessageCircle } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { toJpeg } from 'html-to-image';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { triggerDownloadNotification } from "../../utils/downloadNotification";
import { shareFileNatively } from '../../utils/nativeShare';
import toast from 'react-hot-toast';
import { ProgressCardTemplate } from '../../components/Exams/ProgressCardTemplate';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';

export const ProgressCardTab: React.FC<{ exams: any[]; streamCategory?: 'JEE' | 'BOARD_OBJECTIVE' | 'NAVODAYA' | 'FA' | 'SA' }> = ({ exams, streamCategory }) => {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';
  
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [studentsData, setStudentsData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  
  const [showSettings, setShowSettings] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const [signatureUrl, setSignatureUrl] = useState('');
  const [teacherSignatureUrl, setTeacherSignatureUrl] = useState('');
  const [examNameOverride, setExamNameOverride] = useState('');
  const [published, setPublished] = useState(false);
  const [mergedSettings, setMergedSettings] = useState<any>({});

  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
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
      
      setMergedSettings({
        ...globalSettings,
        ...(examObj.admitCardSettings || {})
      });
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
        // Map the results to the data format expected by ProgressCardTemplate
        // the API returns { studentId, name, rollNo, className, marks, total, percentage, grade, rank }
        // We map it to { studentName, rollNo, className, section, mobile, rank, marks, photo }
        const formattedData = (res.data?.data || res.data || []).map((s: any) => {
           // extract section if it's combined in className like "10th - A"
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
      // Fetch current settings first to merge
      const currentRes: any = await api.get(`/api/exams/${selectedExamId}`);
      const currentSettings = currentRes.data?.admitCardSettings || {};
      const newSettings = { ...currentSettings, logoUrl, signatureUrl, teacherSignatureUrl, examNameOverride, progressCardPublished: published };
      
      await api.post(`/api/exams/${selectedExamId}/admit-card-settings`, {
        admitCardPublished: selectedExam?.admitCardPublished || false,
        admitCardSettings: newSettings,
      });
      
      toast.success('Settings saved successfully!');
      if (selectedExam) {
        selectedExam.admitCardSettings = newSettings;
      }
      setMergedSettings(newSettings);
      setShowSettings(false);
    } catch (e: any) {
      toast.error('Failed to save settings: ' + e.message);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handlePrintSingle = (index: number) => {
    const parentContainer = document.getElementById('progress-cards-print-container');
    if (parentContainer) {
      parentContainer.classList.remove('hidden');
      parentContainer.style.display = 'block';
    }

    const cards = document.querySelectorAll('.progress-card-wrapper');
    cards.forEach((el, i) => {
      (el as HTMLElement).style.display = i === index ? 'flex' : 'none';
    });

    window.print();

    cards.forEach((el) => {
      (el as HTMLElement).style.display = '';
    });
    
    if (parentContainer) {
      parentContainer.classList.add('hidden');
      parentContainer.style.display = '';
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

  const handleDownloadSingle = async (studentId: string, studentName: string, index: number) => {
    const el = document.getElementById(`progress-card-${index}`);
    if (!el) return toast.error('Could not find card element');
    
    const toastId = toast.loading(`Generating PDF for ${studentName}...`);
    try {
      const pdf = await generatePDFForElement(el, studentName);
      pdf.save(`${studentName}_ProgressCard.pdf`);
      toast.success("Downloaded successfully!", { id: toastId });
      triggerDownloadNotification("⬇️ Download Complete", `Progress Card for ${studentName} has been saved.`);
    } catch (e: any) {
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
    const el = document.getElementById(`progress-card-${index}`);
    if (!el) return toast.error('Could not find card element');

    const toastId = toast.loading(`Preparing card for ${studentName}...`);

    let blob: Blob | null = null;
    try {
      const pdf = await generatePDFForElement(el, studentName);
      blob = pdf.output('blob');
    } catch (e) {
      console.error('PDF generation failed:', e);
    }

    if (!blob) {
      toast.error('Failed to generate card PDF.', { id: toastId });
      return;
    }

    const cleanName = (studentName || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${cleanName}_ProgressCard.pdf`;
    
    toast.dismiss(toastId);
    
    // 1. Try fully native sharing (Image file attached directly!)
    const shareText = `Progress Card for *${studentName}*`;
    const didShareNatively = await shareFileNatively(blob, fileName, shareText);
    
    if (didShareNatively) {
      return; // Success! They shared the actual image file natively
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

  const handleDownloadAll = async () => {
    if (studentsData.length === 0) return;
    setIsDownloading(true);
    const loadingToastId = toast.loading(`Generating ${studentsData.length} progress cards...`);
    try {
      const zip = new JSZip();
      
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
      saveAs(content, `ProgressCards_${studentsData.length}.zip`);
      toast.success("Downloaded all progress cards successfully!", { id: loadingToastId });
      triggerDownloadNotification("⬇️ Download Complete", `All ${studentsData.length} progress cards have been downloaded.`);
    } catch (e: any) {
      console.error('Zip generation error:', e);
      toast.error(`Failed to generate zip: ${e.message}`, { id: loadingToastId });
    } finally {
      setIsDownloading(false);
    }
  };


  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white/60 dark:bg-slate-900/50 backdrop-blur-md p-6 rounded-3xl border border-white/20 shadow-[0_8px_30px_rgb(0,0,0,0.04)] print:hidden gap-4 animate-fade-in-up">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full sm:w-auto">
          <div className="bg-gradient-to-br from-rose-500 to-pink-600 p-3.5 rounded-2xl shadow-lg shadow-pink-500/30 text-white shrink-0 hidden sm:block">
            <FileText className="w-6 h-6" />
          </div>
          <div className="flex flex-col sm:flex-row w-full gap-3">
            <select 
              value={selectedExamId} 
              onChange={e => { setSelectedExamId(e.target.value); setSelectedClassId(''); }} 
              className="appearance-none bg-white dark:bg-slate-800 border-2 border-pink-100 dark:border-pink-900/30 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-pink-500/20 focus:border-pink-400 transition-all shadow-sm cursor-pointer w-full sm:min-w-[220px] truncate"
            >
              <option value="" className="text-xs font-medium">-- Choose Exam --</option>
              {exams.map(e => <option key={e.id} value={e.id} className="text-xs font-medium">{formatExamOptionLabel(e.name)}</option>)}
            </select>

            {selectedExam && (
              isStudent && (selectedExam.classes?.length || 0) <= 1 ? (
                <div className="bg-pink-50 border-2 border-pink-100 rounded-xl px-4 py-3 text-sm font-extrabold text-pink-800 flex items-center whitespace-nowrap">
                  Class: {selectedExam.classes?.[0] ? `${selectedExam.classes[0].name}-${selectedExam.classes[0].section}` : 'My Class'}
                </div>
              ) : (
                <select 
                  value={selectedClassId} 
                  onChange={e => setSelectedClassId(e.target.value)} 
                  className="appearance-none bg-white border-2 border-pink-100 rounded-xl px-4 py-3 text-sm font-extrabold text-slate-700 focus:outline-none focus:ring-4 focus:ring-pink-500/20 focus:border-pink-400 transition-all shadow-sm cursor-pointer w-full sm:min-w-[180px]"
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
        
        <div className="flex flex-wrap sm:flex-nowrap gap-2 w-full sm:w-auto mt-2 sm:mt-0 justify-end">
          {isSuperAdmin && selectedExam && (
            <>
              {!published ? (
                <button
                  onClick={async () => {
                    const confirmPublish = window.confirm('Are you sure you want to publish these results? This will make them visible to students and parents.');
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
              <button 
                onClick={() => setShowSettings(!showSettings)} 
                className="bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-pink-400 hover:text-pink-500 hover:bg-pink-50 shadow-sm px-4 py-2 rounded-xl text-xs uppercase tracking-widest font-black transition-all duration-300 flex items-center gap-2"
              >
                <Settings className="w-4 h-4" /> Settings
              </button>
            </>
          )}
        </div>
      </div>

      {/* Global Actions */}
      {studentsData.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print:hidden animate-fade-in-up">
          <button 
            onClick={handleDownloadAll} 
            disabled={isDownloading} 
            className="flex items-center justify-center gap-2 p-3.5 bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 text-white rounded-xl shadow-md shadow-pink-500/20 font-bold text-xs sm:text-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50"
          >
            {isDownloading ? <LoadingSpinner size="sm" /> : <Download className="w-4 h-4 shrink-0" />} 
            <span>{isDownloading ? 'Generating...' : 'Download ZIP'}</span>
          </button>

          <button 
            onClick={handlePrint} 
            className="flex items-center justify-center gap-2 p-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl shadow-md shadow-indigo-500/20 font-bold text-xs sm:text-sm transition-all hover:-translate-y-0.5 active:scale-95"
          >
            <Printer className="w-4 h-4 shrink-0" /> 
            <span>Print All Cards</span>
          </button>
        </div>
      )}

      {showSettings && selectedExamId && isSuperAdmin && (
        <div className="bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm mb-6 print:hidden flex flex-col gap-6 animate-fade-in-up">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-4 mb-2">
            <h3 className="font-black text-lg text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Settings className="w-5 h-5 text-indigo-500" /> Progress Card Settings
            </h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4 md:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Custom Exam Name (Optional)</label>
              <input
                type="text"
                value={examNameOverride}
                onChange={(e) => setExamNameOverride(e.target.value)}
                placeholder={`Default: ${selectedExam?.name || 'EXAMINATION RESULT CARD'}`}
                className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
              />
            </div>
            
            {/* The Logo and Signatures are now uploaded during Exam Creation itself, so no need to show upload fields here. They will automatically load. */}
            
          </div>
          
          <div className="flex justify-end pt-6 mt-4 border-t border-slate-100 dark:border-slate-800">
            <button onClick={handleSaveSettings} className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/20 px-6 py-2.5 rounded-xl text-sm font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2">
              <Save className="w-4 h-4" /> Save Configuration
            </button>
          </div>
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
          {/* Table View of Students for Progress Cards */}
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-200/60 dark:border-slate-800 overflow-hidden print:hidden animate-fade-in-up w-full">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex justify-between items-center">
              <div>
                <h3 className="font-black text-slate-800 dark:text-slate-200">Class Progress Cards</h3>
                <p className="text-xs font-semibold text-slate-500">Generated {studentsData.length} cards based on exam results.</p>
              </div>
            </div>
            <div className="overflow-x-auto w-full pb-4">
              <table className="w-full text-sm text-left whitespace-nowrap">
                <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-widest border-b-2 border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="px-5 py-4 font-black hidden md:table-cell text-center w-20">Rank</th>
                    <th className="px-5 py-4 font-black w-auto">Student Name</th>
                    {!isTeacher && <th className="px-5 py-4 font-black hidden md:table-cell w-32">Roll No</th>}
                    <th className="px-5 py-4 font-black text-center w-24">Score</th>
                    <th className="px-5 py-4 font-black text-right min-w-[280px]">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                  {studentsData.map((data, idx) => (
                    <tr key={data.studentId} className="hover:bg-indigo-50/30 dark:hover:bg-slate-800/30 transition-colors bg-white dark:bg-slate-900 group">
                      <td className="py-3 px-5 hidden md:table-cell text-center">
                        <span className="font-extrabold text-indigo-700 dark:text-indigo-400 bg-indigo-100/50 dark:bg-indigo-900/30 px-3 py-1.5 rounded-xl shadow-sm border border-indigo-100 dark:border-indigo-800/50">
                          #{data.rank}
                        </span>
                      </td>
                      <td className="py-3 px-5 font-bold text-slate-900 dark:text-white truncate">
                        {data.studentName}
                      </td>
                      {!isTeacher && <td className="py-3 px-5 text-slate-500 dark:text-slate-400 font-bold hidden md:table-cell tracking-wide">{data.rollNo || '-'}</td>}
                      <td className="py-3 px-5 text-center">
                        <span className="font-black text-emerald-600 dark:text-emerald-400 text-base">{data.total}</span>
                      </td>
                      <td className="py-3 px-5 flex justify-end gap-2 items-center">
                        <button 
                          onClick={() => handleWhatsAppShare(data.studentId, data.studentName, idx, data.mobile)} 
                          className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-2 shadow-sm shadow-emerald-500/20 transition-all cursor-pointer active:scale-95 group-hover:-translate-y-0.5"
                          title="Share Progress Card on WhatsApp"
                        >
                          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
                          </svg> 
                          <span className="tracking-wide">WhatsApp</span>
                        </button>
                        {isSuperAdmin && (
                          <button 
                            onClick={() => handleDownloadSingle(data.studentId, data.studentName, idx)} 
                            className="bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-slate-700 hover:text-indigo-600 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-sm group-hover:-translate-y-0.5" 
                            title="Download PDF"
                          >
                            <Download className="w-4 h-4 text-indigo-500" /> <span className="hidden md:inline">Download</span>
                          </button>
                        )}
                        <button 
                          onClick={() => handlePrintSingle(idx)} 
                          className="bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-sm hidden md:flex group-hover:-translate-y-0.5"
                        >
                          <Printer className="w-4 h-4 text-slate-500" /> <span className="hidden md:inline">Print</span>
                        </button>
                      </td>
                    </tr>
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
          
            {studentsData.map((data, idx) => (
              <div key={data.studentId} id={`progress-card-${idx}`} className="progress-card-wrapper bg-white hidden" style={{ width: '210mm', minHeight: '297mm', height: '297mm', boxSizing: 'border-box' }}>
                <ProgressCardTemplate data={data} exam={selectedExam} settings={mergedSettings} streamCategory={streamCategory} />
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

