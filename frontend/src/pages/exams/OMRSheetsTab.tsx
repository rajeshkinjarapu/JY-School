import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Download,
  FileText,
  Printer,
  Settings2,
  UserCheck,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { jsPDF } from 'jspdf';
import { toJpeg } from 'html-to-image';
import api from '../../api/axios';
import { sortClasses } from '../../utils/sortClasses';
import { formatExamOptionLabel } from '../../utils/formatters';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { OMRSheetTemplate, type OMRSectionConfig } from '../../components/Exams/OMRSheetTemplate';

interface OMRSheetsTabProps {
  exams: any[];
  streamCategory?: string;
}

const buildDefaultSections = (exam: any, stream?: string): OMRSectionConfig[] => {
  const cat = String(stream || exam?.category || '').toUpperCase();
  if (cat === 'NAVODAYA') {
    return [
      { subject: 'Mental Ability', count: 40 },
      { subject: 'Arithmetic', count: 20 },
      { subject: 'Language', count: 20 },
    ];
  }

  let parsedSubs: string[] = [];
  try {
    const raw = typeof exam?.subjects === 'string' ? JSON.parse(exam.subjects) : exam?.subjects;
    const list = Array.isArray(raw)
      ? raw
      : raw?.classConfigs?.[0]?.subjects || raw?.globalSubjects || [];
    if (Array.isArray(list)) {
      parsedSubs = list.map((s: any) => String(s.name || s.subject || '').trim()).filter(Boolean);
    }
  } catch {}

  if (parsedSubs.length > 0) {
    const defaultPerSub = cat === 'JEE' ? 25 : cat === 'FA' ? 10 : 15;
    return parsedSubs.slice(0, 6).map((name) => ({
      subject: name,
      count: defaultPerSub,
    }));
  }

  if (cat === 'JEE') {
    return [
      { subject: 'Mathematics', count: 25 },
      { subject: 'Physics', count: 25 },
      { subject: 'Chemistry', count: 25 },
    ];
  }

  return [
    { subject: 'Telugu', count: 15 },
    { subject: 'Hindi', count: 15 },
    { subject: 'English', count: 15 },
    { subject: 'Mathematics', count: 15 },
    { subject: 'Science', count: 15 },
    { subject: 'Social Studies', count: 15 },
  ];
};

export const OMRSheetsTab: React.FC<OMRSheetsTabProps> = ({ exams, streamCategory }) => {
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [omrMode, setOmrMode] = useState<'BLANK' | 'PERSONALIZED'>('BLANK');
  const [markingScheme, setMarkingScheme] = useState(
    streamCategory === 'JEE' ? '+4 / -1' : '+1 / 0'
  );
  const [sections, setSections] = useState<OMRSectionConfig[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [schoolSettings, setSchoolSettings] = useState<any>({});

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId),
    [exams, selectedExamId]
  );

  useEffect(() => {
    api.get('/api/settings').then((res: any) => {
      setSchoolSettings(res.data?.data || res.data || {});
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedExam) {
      setSections(buildDefaultSections(selectedExam, streamCategory));
      setSelectedClassId('');
      setStudents([]);
    } else {
      setSections([]);
    }
  }, [selectedExamId, streamCategory]);

  useEffect(() => {
    const fetchClassStudents = async () => {
      if (!selectedClassId || omrMode !== 'PERSONALIZED') {
        setStudents([]);
        return;
      }
      setLoadingStudents(true);
      try {
        const res: any = await api.get(`/api/students?classId=${selectedClassId}&limit=300`);
        const rawList = res.data?.data || res.data?.students || res.data || [];
        const sorted = [...(Array.isArray(rawList) ? rawList : [])].sort((a, b) =>
          String(a.rollNo || '').localeCompare(String(b.rollNo || ''), undefined, { numeric: true })
        );
        setStudents(sorted);
      } catch {
        toast.error('Failed to load students for OMR sheets');
      } finally {
        setLoadingStudents(false);
      }
    };
    fetchClassStudents();
  }, [selectedClassId, omrMode]);

  const totalBits = sections.reduce((sum, s) => sum + (Number(s.count) || 0), 0);
  const selectedClassObj = selectedExam?.classes?.find((c: any) => c.id === selectedClassId);

  const handleUpdateSectionCount = (idx: number, count: number) => {
    setSections((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, count: Math.max(1, Math.min(60, count || 1)) } : s))
    );
  };

  const handlePrintOMR = () => {
    const container = document.getElementById('omr-print-area');
    if (!container) return;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((el) => el.outerHTML)
      .join('\n');

    doc.open();
    doc.write(`
      <!doctype html>
      <html>
        <head>
          <title>OMR Sheet - ${selectedExam?.name || 'Exam'}</title>
          ${styles}
          <style>
            @page { size: A4 portrait; margin: 0; }
            html, body { margin: 0; padding: 0; background: #ffffff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            .omr-page-break { page-break-after: always; break-after: page; }
            .omr-page-break:last-child { page-break-after: auto; break-after: auto; }
          </style>
        </head>
        <body>${container.innerHTML}</body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => document.body.removeChild(iframe), 1000);
    }, 350);
  };

  const handleDownloadBulkPDF = async () => {
    const pages = Array.from(document.querySelectorAll('#omr-print-area .omr-sheet-page')) as HTMLElement[];
    if (pages.length === 0) return;

    setIsDownloadingPdf(true);
    const toastId = toast.loading(`Generating ${pages.length} A4 OMR PDF page(s)...`);
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      for (let i = 0; i < pages.length; i++) {
        const el = pages[i];
        const imgData = await toJpeg(el, {
          pixelRatio: 2,
          quality: 0.95,
          backgroundColor: '#ffffff',
          width: el.offsetWidth || 794,
          height: el.offsetHeight || 1123,
        });
        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      }
      const safeName = (selectedExam?.name || 'Exam').replace(/[^a-zA-Z0-9_-]/g, '_');
      pdf.save(`${safeName}_OMR_Sheets.pdf`);
      toast.dismiss(toastId);
      toast.success('OMR Sheets PDF downloaded!');
    } catch {
      toast.dismiss(toastId);
      toast.error('Failed to generate OMR PDF');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top Controls */}
      <div className="bg-white rounded-[22px] border border-[#DDD7F3] shadow-[0_6px_22px_-8px_rgba(79,70,229,0.1)] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          <div className="md:col-span-5">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1.5">
              Select Examination
            </label>
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="w-full bg-[#F8FAFF] border border-indigo-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
            >
              <option value="">-- Choose Exam --</option>
              {exams.map((e) => (
                <option key={e.id} value={e.id}>
                  {formatExamOptionLabel(e.name)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1.5">
              OMR Sheet Type
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F8FAFF] border border-indigo-100 rounded-xl">
              <button
                type="button"
                onClick={() => setOmrMode('BLANK')}
                className={`py-2 px-2.5 rounded-lg text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  omrMode === 'BLANK'
                    ? 'bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#5B21B6]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" /> Blank Master
              </button>
              <button
                type="button"
                onClick={() => setOmrMode('PERSONALIZED')}
                className={`py-2 px-2.5 rounded-lg text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  omrMode === 'PERSONALIZED'
                    ? 'bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#5B21B6]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" /> Student QR Bulk
              </button>
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1.5">
              Marking Scheme
            </label>
            <select
              value={markingScheme}
              onChange={(e) => setMarkingScheme(e.target.value)}
              className="w-full bg-[#F8FAFF] border border-indigo-100 rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
            >
              <option value="+1 / 0">+1 / 0 (No Negative)</option>
              <option value="+4 / -1">+4 / -1 (JEE Pattern)</option>
              <option value="+1.25 / 0">+1.25 / 0 (Navodaya 80Q)</option>
            </select>
          </div>
        </div>

        {/* Personalized Mode: Class Picker */}
        {selectedExam && omrMode === 'PERSONALIZED' && (
          <div className="pt-3 border-t border-indigo-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <Users className="w-4 h-4 text-[#5B21B6] shrink-0" />
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="sm:w-64 bg-[#F8FAFF] border border-indigo-100 rounded-xl px-3.5 py-2 text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
              >
                <option value="">-- Select Class for Bulk OMR --</option>
                {sortClasses(selectedExam.classes || []).map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name} - {c.section}
                  </option>
                ))}
              </select>
              {students.length > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-black">
                  {students.length} Student OMR Sheets Ready
                </span>
              )}
            </div>
          </div>
        )}

        {/* Bits Per Subject Configurator */}
        {selectedExam && sections.length > 0 && (
          <div className="pt-3 border-t border-indigo-50 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#5B21B6] flex items-center gap-1.5">
                <Settings2 className="w-3.5 h-3.5" /> Bits / Questions Per Subject (Total: {totalBits} Bits)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintOMR}
                  disabled={omrMode === 'PERSONALIZED' && students.length === 0}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] hover:opacity-95 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {omrMode === 'PERSONALIZED' ? `Print All (${students.length})` : 'Print Blank OMR'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBulkPDF}
                  disabled={isDownloadingPdf || (omrMode === 'PERSONALIZED' && students.length === 0)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {isDownloadingPdf ? 'Generating...' : 'Download PDF'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {sections.map((sec, idx) => (
                <div key={idx} className="bg-[#F8FAFF] border border-indigo-100 rounded-xl p-2.5">
                  <span className="text-[10px] font-black text-slate-600 uppercase block truncate" title={sec.subject}>
                    {sec.subject}
                  </span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={sec.count}
                      onChange={(e) => handleUpdateSectionCount(idx, Number(e.target.value))}
                      className="w-full px-2 py-1 bg-white border border-indigo-100 rounded-lg text-xs font-black text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                    />
                    <span className="text-[10px] font-bold text-slate-400 shrink-0">Bits</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Live Preview / Printable Container */}
      {loadingStudents && <LoadingSpinner size="lg" className="h-[30vh]" />}

      {selectedExam && !loadingStudents && (
        <div className="bg-white rounded-[22px] border border-[#DDD7F3] shadow-sm p-4 sm:p-6 overflow-x-auto">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-indigo-50">
            <span className="text-xs font-black text-[#5B21B6] uppercase tracking-wider flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4" />
              {omrMode === 'BLANK'
                ? 'Master Blank A4 OMR Preview (With 4 Corner Fiducial Marks)'
                : `Student Pre-Filled A4 OMR Preview (${students.length} Sheet${students.length === 1 ? '' : 's'})`}
            </span>
          </div>

          {omrMode === 'PERSONALIZED' && !selectedClassId ? (
            <div className="py-12 text-center text-xs font-bold text-slate-400">
              Please select a class above to generate pre-filled Student OMR Sheets with Photos &amp; QR Codes.
            </div>
          ) : (
            <div className="bg-slate-100 p-4 rounded-2xl flex flex-col items-center overflow-x-auto">
              <div
                id="omr-print-area"
                className="flex flex-col items-center gap-6 origin-top"
                style={{ zoom: 0.78 }}
              >
              {omrMode === 'BLANK' ? (
                <div className="omr-page-break shadow-lg">
                  <OMRSheetTemplate
                    mode="BLANK"
                    exam={selectedExam}
                    streamCategory={streamCategory}
                    sections={sections}
                    markingScheme={markingScheme}
                    schoolSettings={schoolSettings}
                  />
                </div>
              ) : (
                students.map((stu) => (
                  <div key={stu.id} className="omr-page-break shadow-lg">
                    <OMRSheetTemplate
                      mode="PERSONALIZED"
                      exam={selectedExam}
                      streamCategory={streamCategory}
                      sections={sections}
                      markingScheme={markingScheme}
                      schoolSettings={schoolSettings}
                      student={{
                        id: stu.id,
                        name: stu.user?.name || stu.name || 'Student',
                        rollNo: stu.rollNo || '',
                        className: selectedClassObj?.name || stu.class?.name || '',
                        section: selectedClassObj?.section || stu.class?.section || '',
                        photo: stu.user?.photoUrl || stu.photoUrl || stu.photo || '',
                      }}
                    />
                  </div>
                ))
              )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
