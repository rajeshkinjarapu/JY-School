import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { formatExamOptionLabel } from "../../utils/formatters";
import { sortClasses } from "../../utils/sortClasses";
import {
  Printer,
  User,
  Calendar,
  MapPin,
  Phone,
  Mail,
  Globe,
  Settings,
  Upload,
  CheckCircle,
  Save,
  ExternalLink,
  Download,
  FileText,
  Clock,
  Sparkles,
} from "lucide-react";
import { jsPDF } from "jspdf";
import { toJpeg } from "html-to-image";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { triggerDownloadNotification } from "../../utils/downloadNotification";
import toast from "react-hot-toast";
import { useAuth } from "../../hooks/useAuth";
import { getSchoolBranding, getEffectiveSchoolAddress } from "../../config/branding";
import { AdmitCardTemplate, AdmitCardSheetPair, getAutoExamSchedule } from "../../components/Exams/AdmitCardTemplate";

export const AdmitCardTab: React.FC<{ exams: any[] }> = ({ exams }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";
  const isTeacher = user?.role === "TEACHER";
  const isStudent = user?.role === "STUDENT";
  const [selectedExamId, setSelectedExamId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [students, setStudents] = useState<any[]>([]);
  const [examPlans, setExamPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDoubleSided, setIsDoubleSided] = useState(false);

  const selectedExam = exams.find((e) => e.id === selectedExamId);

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
  const selectedClass = selectedExam?.classes?.find(
    (c: any) => c.id === selectedClassId,
  );

  const [published, setPublished] = useState(false);
  const [instructions, setInstructions] = useState(
    "Candidate must carry this Admit Card to the examination hall.\nElectronic devices including calculators and mobile phones are strictly prohibited.\nCandidate should report to the examination center 30 minutes before commencement.",
  );
  const [signatureUrl, setSignatureUrl] = useState("");
  const [teacherSignatureUrl, setTeacherSignatureUrl] = useState("");
  const defaultBranding = getSchoolBranding();
  const [logoUrl, setLogoUrl] = useState(defaultBranding.logoUrl || "/logo.png");
  const [examTitleOverride, setExamTitleOverride] = useState("");
  const [headerAddress, setHeaderAddress] = useState(defaultBranding.address);
  const [examCenterOverride, setExamCenterOverride] = useState(defaultBranding.examCenter);
  const [defaultTiming, setDefaultTiming] = useState("02:00 PM - 05:00 PM");
  const [schedule, setSchedule] = useState<any[]>([]);

  const currentExamWithSettings = useMemo(() => {
    if (!selectedExam) return null;
    return {
      ...selectedExam,
      admitCardPublished: published,
      admitCardSettings: {
        ...(selectedExam.admitCardSettings || {}),
        instructions,
        signatureUrl,
        teacherSignatureUrl,
        logoUrl,
        headerAddress,
        examTitleOverride,
        examCenterOverride: examCenterOverride || defaultBranding.examCenter,
        defaultTiming: defaultTiming || '02:00 PM - 05:00 PM',
        schedule,
      },
    };
  }, [
    selectedExam,
    published,
    instructions,
    signatureUrl,
    teacherSignatureUrl,
    logoUrl,
    headerAddress,
    examTitleOverride,
    examCenterOverride,
    defaultTiming,
    schedule,
  ]);

  useEffect(() => {
    if (!selectedExamId) {
      setSelectedClassId('');
      setStudents([]);
      setExamPlans([]);
      setExamTitleOverride('');
      setSchedule([]);
      return;
    }
    Promise.all([
      api.get(`/api/exams/${selectedExamId}`),
      api.get('/api/settings').catch(() => ({ data: {} }))
    ]).then(([examRes, settingsRes]: any) => {
      const examObj = examRes.data;
      const globalSettings = settingsRes.data?.data || settingsRes.data || {};
      
      const settings = examObj.admitCardSettings || {};
      if (selectedExam) {
        selectedExam.admitCardSettings = settings;
      }
      setPublished(examObj.admitCardPublished || false);
      setLogoUrl(settings.logoUrl || globalSettings.logoUrl || "/logo.png");
      setSignatureUrl(settings.signatureUrl || globalSettings.signatureUrl || globalSettings.principalSignatureUrl || "");
      setTeacherSignatureUrl(settings.teacherSignatureUrl || globalSettings.teacherSignatureUrl || "");
      setInstructions(
        settings.instructions ||
          "Candidate must carry this Admit Card to the examination hall.\nElectronic devices including calculators and mobile phones are strictly prohibited.\nCandidate should report to the examination center 30 minutes before commencement.",
      );

      // Auto-sanitize polluted override: If exam is SA-1 / Summative and override contains JEE, discard it!
      const examNameUpper = (examObj.name || '').toUpperCase();
      let rawOverride = settings.examTitleOverride || "";
      if ((examNameUpper.includes('SUMMATIVE') || examNameUpper.includes('SA-') || examNameUpper.includes('SA 1') || examNameUpper.includes('SA1')) && rawOverride.toUpperCase().includes('JEE')) {
        rawOverride = "";
      }
      setExamTitleOverride(rawOverride);

      const loadedAddr = settings.headerAddress || settings.campusAddress;
      setHeaderAddress(getEffectiveSchoolAddress(loadedAddr || globalSettings.address));
      const loadedCenter = settings.examCenterOverride;
      const sanitizedCenter =
        loadedCenter && !(!defaultBranding.isPrimary && /JY School SVL Paradise/i.test(loadedCenter))
          ? loadedCenter
          : defaultBranding.examCenter;
      setExamCenterOverride(sanitizedCenter);
      setDefaultTiming(settings.defaultTiming || "02:00 PM - 05:00 PM");
      setSchedule(settings.schedule || []);
    }).catch(() => {});
  }, [selectedExamId]);


  useEffect(() => {
    const fetchExamData = async () => {
      if (!selectedExamId || !selectedClassId) {
        setStudents([]);
        setExamPlans([]);
        return;
      }
      setLoading(true);
      try {
        const [studentsRes, plansRes, seatsRes]: any = await Promise.all([
          api.get(`/api/classes/${selectedClassId}/students?includePhoto=true`),
          api.get(`/api/exams-extended/plans?examId=${selectedExamId}`),
          api.get(`/api/exam-halls/exam/${selectedExamId}/seats-map`).catch(() => ({ data: { data: {} } })),
        ]);
        const rawList = Array.isArray(studentsRes?.data)
          ? studentsRes.data
          : (Array.isArray(studentsRes?.data?.data) ? studentsRes.data.data : []);
        const rawSeats = seatsRes?.data;
        const seatsMap: Record<string, any> =
          rawSeats && typeof rawSeats === 'object' && !Array.isArray(rawSeats)
            ? (rawSeats.success !== undefined && rawSeats.data && typeof rawSeats.data === 'object' && !Array.isArray(rawSeats.data)
              ? rawSeats.data
              : rawSeats)
            : {};
        const enrichedList = rawList.map((s: any) => {
          const seat = seatsMap[s.id];
          if (!seat) return s;
          return {
            ...s,
            hallName: seat.hallName,
            hallCode: seat.hallCode,
            hallFloor: seat.floor,
            hallBuilding: seat.building,
            benchNumber: seat.benchNumber,
            seatLabel: seat.seatLabel,
          };
        });
        const scopedStudents = isStudent
          ? enrichedList.filter((s: any) => s.userId === user?.id || s.user?.id === user?.id)
          : enrichedList;
        setStudents(scopedStudents);
        const fetchedPlans = plansRes.data?.data || plansRes.data || [];
        
        // Sort examPlans by exam's subjects order
        const subjectOrderMap = new Map();
        (selectedExam?.subjects || []).forEach((sub: any, idx: number) => {
          if (sub && sub.name) {
            subjectOrderMap.set(sub.name.toUpperCase().trim(), idx);
          }
        });
        
        fetchedPlans.sort((a: any, b: any) => {
          const nameA = (a.subject?.name || a.subject || '').toUpperCase().trim();
          const nameB = (b.subject?.name || b.subject || '').toUpperCase().trim();
          const weightA = subjectOrderMap.has(nameA) ? subjectOrderMap.get(nameA) : 999;
          const weightB = subjectOrderMap.has(nameB) ? subjectOrderMap.get(nameB) : 999;
          if (weightA !== weightB) return weightA - weightB;
          return nameA.localeCompare(nameB);
        });

        setExamPlans(fetchedPlans);
      } catch (e) {
        console.error("Error fetching admit card data", e);
      } finally {
        setLoading(false);
      }
    };
    fetchExamData();
  }, [selectedExamId, selectedClassId]);

  const handlePrint = () => {
    window.print();
  };

  const generatePDFForElement = async (el: HTMLElement, _fileName: string) => {
    const dlContainer = document.getElementById("admit-cards-download-container");

    // Save container original styles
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
      dlContainer.style.position = "fixed";
      dlContainer.style.left = "0";
      dlContainer.style.top = "0";
      dlContainer.style.width = "210mm";
      dlContainer.style.zIndex = "999999";
      dlContainer.style.opacity = "1";
      dlContainer.style.visibility = "visible";
      dlContainer.style.display = "block";
    }

    el.style.position = "fixed";
    el.style.left = "0";
    el.style.top = "0";
    el.style.width = "210mm";
    el.style.zIndex = "999999";
    el.style.opacity = "1";
    el.style.visibility = "visible";
    el.style.display = "block";

    // Wait for DOM layout & images to fully load
    await new Promise((resolve) => setTimeout(resolve, 600));

    let pdf: any;
    try {
      pdf = new jsPDF("p", "mm", "a4");
      const pdfPageWidth = 210;
      const pdfPageHeight = 297;

      const pages = el.querySelectorAll('.admit-card-page');

      if (pages && pages.length > 0) {
        for (let i = 0; i < pages.length; i++) {
          const pageEl = pages[i] as HTMLElement;

          const w = Math.max(pageEl.offsetWidth, 794);
          const h = Math.max(pageEl.offsetHeight, 1123);

          const imgData = await toJpeg(pageEl, {
            cacheBust: true,
            pixelRatio: 2,
            quality: 0.95,
            backgroundColor: "#ffffff",
            width: w,
            height: h,
            onImageErrorHandler: () => null,
          } as any);

          const imgRatio = (w > 0 && h > 0) ? h / w : 1.414;
          const calculatedH = pdfPageWidth * imgRatio;
          const imgH = (!isNaN(calculatedH) && calculatedH > 0) ? Math.min(calculatedH, pdfPageHeight) : pdfPageHeight;

          if (i > 0) pdf.addPage();
          if (imgData && imgData.length > 50) {
            pdf.addImage(imgData, "JPEG", 0, 0, pdfPageWidth, imgH, undefined, "FAST");
          }
        }
      } else {
        const w = Math.max(el.offsetWidth, 794);
        const h = Math.max(el.offsetHeight, 1123);
        const imgData = await toJpeg(el, {
          cacheBust: true,
          pixelRatio: 2,
          quality: 0.95,
          backgroundColor: "#ffffff",
          width: w,
          height: h,
          onImageErrorHandler: () => null,
        } as any);

        const imgRatio = (w > 0 && h > 0) ? h / w : 1.414;
        const calculatedH = pdfPageWidth * imgRatio;
        const imgH = (!isNaN(calculatedH) && calculatedH > 0) ? Math.min(calculatedH, pdfPageHeight) : pdfPageHeight;

        if (imgData && imgData.length > 50) {
          pdf.addImage(imgData, "JPEG", 0, 0, pdfPageWidth, imgH, undefined, "FAST");
        }
      }
    } finally {
      el.style.position = originalPosition;
      el.style.left = originalLeft;
      el.style.top = originalTop;
      el.style.zIndex = originalZIndex;
      el.style.opacity = originalOpacity;
      el.style.visibility = originalVisibility;
      el.style.display = originalDisplay;

      if (dlContainer) {
        dlContainer.style.position = origDlPosition || "fixed";
        dlContainer.style.left = origDlLeft || "-9999px";
        dlContainer.style.top = origDlTop || "0";
        dlContainer.style.zIndex = origDlZIndex || "-9999";
        dlContainer.style.opacity = origDlOpacity || "0";
        dlContainer.style.visibility = origDlVisibility || "hidden";
        dlContainer.style.display = origDlDisplay || "block";
      }
    }
    return pdf;
  };

  const handleDownloadSingle = async (studentName: string, index: number) => {
    const el = document.getElementById(`admit-card-dl-${index}`);
    if (!el) return toast.error("Could not find card element");

    let fileName = `${studentName}_AdmitCard.pdf`;
    if (isDoubleSided) {
      const pairIdx = Math.floor(index / 2);
      const studentTop = students[pairIdx * 2];
      const studentBottom = students[pairIdx * 2 + 1];
      const name1 = studentTop?.user?.name || studentTop?.name || 'Student1';
      const name2 = studentBottom ? (studentBottom?.user?.name || studentBottom?.name) : '';
      fileName = name2 ? `${name1}_&_${name2}_2in1_AdmitCard.pdf` : `${name1}_2in1_AdmitCard.pdf`;
    }

    const toastId = toast.loading(`Generating PDF...`);
    try {
      const pdf = await generatePDFForElement(el, fileName);
      pdf.save(fileName);
      toast.success("Downloaded successfully!", { id: toastId });
      triggerDownloadNotification("⬇️ Download Complete", `Admit Card (${fileName}) has been saved.`);
    } catch (e: any) {
      console.error("PDF Generation Error:", e);
      const errorMsg = e.message || "Failed to generate PDF. Please try again.";
      toast.error(errorMsg, { id: toastId });
    }
  };

  const handleDownloadAll = async () => {
    if (students.length === 0) return;
    setIsDownloading(true);

    const loadingToastId = toast.loading(
      `Generating admit cards, please wait...`,
    );

    try {
      const zip = new JSZip();
      const dlContainer = document.getElementById("admit-cards-download-container");

      if (dlContainer) {
        dlContainer.style.left = "0";
        dlContainer.style.top = "0";
        dlContainer.style.zIndex = "999999";
        dlContainer.style.opacity = "1";
        dlContainer.style.visibility = "visible";
      }

      // Allow DOM to update and images to load
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const step = isDoubleSided ? 2 : 1;

      for (let i = 0; i < students.length; i += step) {
        const el = document.getElementById(`admit-card-dl-${i}`);
        const student = students[i];
        if (!el) continue;

        el.style.display = "block";
        el.style.visibility = "visible";
        await new Promise((resolve) => setTimeout(resolve, 200));

        try {
          const pdf = new jsPDF("p", "mm", "a4");
          const pdfPageWidth = 210;
          const pdfPageHeight = 297;
          const pages = el.querySelectorAll('.admit-card-page');

          if (pages && pages.length > 0) {
            for (let p = 0; p < pages.length; p++) {
              const pageEl = pages[p] as HTMLElement;
              const w = Math.max(pageEl.offsetWidth, 794);
              const h = Math.max(pageEl.offsetHeight, 1123);
              const imgData = await toJpeg(pageEl, {
                cacheBust: true,
                pixelRatio: 2,
                quality: 0.95,
                backgroundColor: "#ffffff",
                width: w,
                height: h,
                onImageErrorHandler: () => null,
              } as any);
              const imgRatio = (w > 0 && h > 0) ? h / w : 1.414;
              const calculatedH = pdfPageWidth * imgRatio;
              const imgH = (!isNaN(calculatedH) && calculatedH > 0) ? Math.min(calculatedH, pdfPageHeight) : pdfPageHeight;
              if (p > 0) pdf.addPage();
              if (imgData && imgData.length > 50) {
                pdf.addImage(imgData, "JPEG", 0, 0, pdfPageWidth, imgH, undefined, "FAST");
              }
            }
          } else {
            const w = Math.max(el.offsetWidth, 794);
            const h = Math.max(el.offsetHeight, 1123);
            const imgData = await toJpeg(el, {
              cacheBust: true,
              pixelRatio: 2,
              quality: 0.95,
              backgroundColor: "#ffffff",
              width: w,
              height: h,
              onImageErrorHandler: () => null,
            } as any);
            const imgRatio = (w > 0 && h > 0) ? h / w : 1.414;
            const calculatedH = pdfPageWidth * imgRatio;
            const imgH = (!isNaN(calculatedH) && calculatedH > 0) ? Math.min(calculatedH, pdfPageHeight) : pdfPageHeight;
            if (imgData && imgData.length > 50) {
              pdf.addImage(imgData, "JPEG", 0, 0, pdfPageWidth, imgH, undefined, "FAST");
            }
          }

          el.style.display = "none";
          el.style.visibility = "hidden";

          let fileName = `${student.user?.name || student.name || `Student_${i + 1}`}.pdf`;
          if (isDoubleSided) {
            const studentBottom = students[i + 1];
            const name1 = student.user?.name || student.name || `Student_${i + 1}`;
            const name2 = studentBottom ? (studentBottom.user?.name || studentBottom.name || `Student_${i + 2}`) : '';
            fileName = name2 ? `Sheet_${Math.floor(i / 2) + 1}_${name1}_&_${name2}.pdf` : `Sheet_${Math.floor(i / 2) + 1}_${name1}.pdf`;
          }
          zip.file(fileName, pdf.output("blob"));
        } catch (err) {
          el.style.display = "none";
          el.style.visibility = "hidden";
          console.error(`Failed to generate PDF for student ${i}:`, err);
          throw new Error(
            `Failed to generate PDF for ${student.user?.name || student.name}: ${err instanceof Error ? err.message : "Unknown error"}`,
          );
        }
      }

      if (dlContainer) {
        dlContainer.style.left = "-9999px";
        dlContainer.style.top = "0";
        dlContainer.style.zIndex = "-9999";
        dlContainer.style.opacity = "0";
        dlContainer.style.visibility = "hidden";
      }

      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `AdmitCards_${students.length}.zip`);
      toast.success("Downloaded all admit cards successfully!", {
        id: loadingToastId,
      });
      triggerDownloadNotification("⬇️ Download Complete", `All admit cards have been downloaded.`);
    } catch (e: any) {
      const dlContainer = document.getElementById("admit-cards-download-container");
      if (dlContainer) {
        dlContainer.style.left = "-9999px";
        dlContainer.style.top = "0";
        dlContainer.style.zIndex = "-9999";
        dlContainer.style.opacity = "0";
        dlContainer.style.visibility = "hidden";
      }
      console.error("Zip/PDF generation error:", e);
      const errorMsg =
        e.message ||
        "Failed to generate PDFs. Please ensure all images are properly loaded.";
      toast.error(errorMsg, { id: loadingToastId });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!selectedExamId) return;
    try {
      await api.post(`/api/exams/${selectedExamId}/admit-card-settings`, {
        admitCardPublished: published,
        admitCardSettings: {
          instructions,
          signatureUrl,
          teacherSignatureUrl,
          logoUrl,
          headerAddress,
          examTitleOverride,
          examCenterOverride,
          defaultTiming,
          schedule,
        },
      });
      toast.success("Admit Card settings saved successfully!");
      // Update local object to avoid fetching again
      if (selectedExam) {
        selectedExam.admitCardPublished = published;
        selectedExam.admitCardSettings = {
          instructions,
          signatureUrl,
          teacherSignatureUrl,
          logoUrl,
          headerAddress,
          examTitleOverride,
          examCenterOverride,
          defaultTiming,
          schedule,
        };
      }
    } catch (e: any) {
      toast.error("Failed to save settings: " + e.message);
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "signature" | "teacherSignature" | "logo",
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await api.post("/api/uploads/image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (type === "signature") setSignatureUrl(res.data.url);
      if (type === "teacherSignature") setTeacherSignatureUrl(res.data.url);
      if (type === "logo") setLogoUrl(res.data.url);
      toast.success(
        `${type === "logo" ? "Logo" : type === "signature" ? "Principal Signature" : "Teacher Signature"} uploaded!`,
      );
    } catch (err) {
      toast.error("Failed to upload image");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-white/70 dark:bg-slate-900/60 backdrop-blur-md p-3.5 sm:p-4 rounded-2xl border border-white/20 shadow-sm print:hidden gap-3 animate-fade-in-up">
        <div className="flex items-center gap-3 w-full lg:w-auto">
          <div className="bg-gradient-to-br from-amber-500 to-orange-600 p-2.5 rounded-xl shadow-md shadow-orange-500/20 text-white shrink-0 hidden sm:block">
            <FileText className="w-5 h-5" />
          </div>
          <div className="flex items-center flex-wrap sm:flex-nowrap w-full gap-2">
            <select
              value={selectedExamId}
              onChange={(e) => {
                const newId = e.target.value;
                setSelectedExamId(newId);
                setSelectedClassId("");
                setStudents([]);
                setExamPlans([]);
                setExamTitleOverride("");
                setSchedule([]);
              }}
              className="appearance-none bg-white dark:bg-slate-800 border border-orange-200 dark:border-orange-900/40 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 transition-all shadow-xs cursor-pointer w-full sm:w-auto sm:min-w-[190px]"
            >
              <option value="" className="text-xs font-medium">-- Select Exam --</option>
              {exams.map((e) => (
                <option key={e.id} value={e.id} className="text-xs font-medium">
                  {formatExamOptionLabel(e.name)}{e.term?.trim() ? ` (${e.term.trim()})` : ''}
                </option>
              ))}
            </select>

            {selectedExam && (
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="appearance-none bg-white dark:bg-slate-800 border border-orange-200 dark:border-orange-900/40 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 transition-all shadow-xs cursor-pointer w-full sm:w-auto sm:min-w-[120px]"
              >
                <option value="">-- Select Class --</option>
                {sortClasses(selectedExam.classes || []).map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}-{c.section}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
        <div className="flex items-center flex-wrap sm:flex-nowrap gap-1.5 shrink-0 overflow-x-auto w-full lg:w-auto justify-start lg:justify-end">
          {isSuperAdmin && selectedExam && (
            <>
              {!published ? (
                <button
                  onClick={async () => {
                    setPublished(true);
                    try {
                      await api.post(
                        `/api/exams/${selectedExamId}/admit-card-settings`,
                        {
                          admitCardPublished: true,
                          admitCardSettings:
                            selectedExam.admitCardSettings || {},
                        },
                      );
                      toast.success(
                        "Admit Cards sent to Teachers, Students & Admins successfully!",
                      );
                      if (selectedExam) selectedExam.admitCardPublished = true;
                    } catch (e: any) {
                      toast.error("Failed to send admit cards");
                      setPublished(false);
                    }
                  }}
                  className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-xs px-2.5 py-1.5 rounded-lg text-[11px] font-bold tracking-wide transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CheckCircle className="w-3.5 h-3.5" /> Publish
                </button>
              ) : (
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 px-2.5 py-1.5 rounded-lg text-[11px] font-bold tracking-wide flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0">
                    <CheckCircle className="w-3.5 h-3.5" /> Published
                  </span>
                  <button
                    onClick={async () => {
                      setPublished(false);
                      try {
                        await api.post(
                          `/api/exams/${selectedExamId}/admit-card-settings`,
                          {
                            admitCardPublished: false,
                            admitCardSettings:
                              selectedExam.admitCardSettings || {},
                          },
                        );
                        toast.success("Admit Cards unpublished!");
                        if (selectedExam)
                          selectedExam.admitCardPublished = false;
                      } catch (e: any) {
                        toast.error("Failed to unpublish");
                        setPublished(true);
                      }
                    }}
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-rose-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 shadow-xs px-2.5 py-1.5 rounded-lg text-[11px] font-bold tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Unpublish
                  </button>
                </div>
              )}
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-500 hover:bg-indigo-50 shadow-xs px-2.5 py-1.5 rounded-lg text-[11px] font-bold tracking-wide transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" /> Settings
              </button>
            </>
          )}
          {students.length > 0 && (
            <div className="flex items-center gap-1.5 shrink-0">
              <label className="flex items-center gap-1.5 cursor-pointer bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-900/50 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 transition-colors whitespace-nowrap shrink-0">
                <input
                  type="checkbox"
                  checked={isDoubleSided}
                  onChange={(e) => setIsDoubleSided(e.target.checked)}
                  className="w-3.5 h-3.5 text-indigo-600 rounded focus:ring-indigo-500"
                />
                Double Side (2-in-1 A4)
              </label>
              <button
                onClick={handleDownloadAll}
                disabled={isDownloading}
                className="bg-white dark:bg-slate-800 border border-orange-200 dark:border-orange-900/50 text-orange-600 dark:text-orange-400 hover:border-orange-400 hover:bg-orange-50 shadow-xs px-2.5 py-1.5 rounded-lg text-[11px] font-bold tracking-wide transition-all flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isDownloading ? (
                  <span className="animate-pulse">Processing...</span>
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                {!isDownloading && "Download All"}
              </button>
              <button
                onClick={handlePrint}
                className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-xs px-3 py-1.5 rounded-lg text-[11px] font-bold tracking-wide transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print All
              </button>
            </div>
          )}
        </div>
      </div>

      {showSettings && selectedExamId && isSuperAdmin && (
        <div className="bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm mb-6 print:hidden flex flex-col gap-6 animate-fade-in-up">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-4">
            <h3 className="font-black text-lg text-slate-800 dark:text-slate-200 flex items-center gap-2">
               <Settings className="w-5 h-5 text-indigo-500" /> Admit Card Configuration
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Important Instructions (One per line)
              </label>
              <textarea
                className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none h-32 resize-none"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
              />

              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mt-4">
                Exam Title Override
              </label>
              <input
                type="text"
                className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                placeholder={selectedExam?.name ? `Leave blank to use "${selectedExam.name}"` : "Leave blank to use Exam Name"}
                value={examTitleOverride}
                onChange={(e) => setExamTitleOverride(e.target.value)}
              />

              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mt-4">
                Header Campus Address
              </label>
              <input
                type="text"
                className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                placeholder="Enter header campus address"
                value={headerAddress}
                onChange={(e) => setHeaderAddress(e.target.value)}
              />

              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mt-4">
                Examination Center
              </label>
              <input
                type="text"
                className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                placeholder="Enter examination center name"
                value={examCenterOverride}
                onChange={(e) => setExamCenterOverride(e.target.value)}
              />

              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mt-4">
                Default Exam Timing
              </label>
              <input
                type="text"
                className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                placeholder="e.g. 02:00 PM - 05:00 PM"
                value={defaultTiming}
                onChange={(e) => setDefaultTiming(e.target.value)}
              />
            </div>

            <div className="space-y-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Principal Signature Image
              </label>
              <div className="flex items-center gap-4">
                {signatureUrl ? (
                  <img
                    src={signatureUrl}
                    alt="Signature"
                    className="h-16 object-contain border border-slate-200 dark:border-slate-700 rounded-lg p-1 bg-white"
                  />
                ) : (
                  <div className="h-16 w-32 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg flex items-center justify-center text-xs font-bold text-slate-400">
                    No Image
                  </div>
                )}
                <label className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest cursor-pointer transition-colors flex items-center gap-2">
                  <Upload className="w-4 h-4" /> Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, "signature")}
                  />
                </label>
              </div>

              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mt-4">
                Teacher Signature Image
              </label>
              <div className="flex items-center gap-4">
                {teacherSignatureUrl ? (
                  <img
                    src={teacherSignatureUrl}
                    alt="Teacher Signature"
                    className="h-16 object-contain border border-slate-200 dark:border-slate-700 rounded-lg p-1 bg-white"
                  />
                ) : (
                  <div className="h-16 w-32 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg flex items-center justify-center text-xs font-bold text-slate-400">
                    No Image
                  </div>
                )}
                <label className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest cursor-pointer transition-colors flex items-center gap-2">
                  <Upload className="w-4 h-4" /> Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, "teacherSignature")}
                  />
                </label>
              </div>

              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mt-4">
                School Logo Image
              </label>
              <div className="flex items-center gap-4">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Logo"
                    className="h-16 object-contain border border-slate-200 dark:border-slate-700 rounded-lg p-1 bg-white"
                  />
                ) : (
                  <div className="h-16 w-16 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg flex items-center justify-center text-xs font-bold text-slate-400">
                    No Logo
                  </div>
                )}
                <label className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest cursor-pointer transition-colors flex items-center gap-2">
                  <Upload className="w-4 h-4" /> Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, "logo")}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Schedule Editor */}
          <div className="mt-4 border-t border-slate-100 dark:border-slate-800 pt-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4">
              <div>
                <h4 className="font-black text-slate-700 dark:text-slate-300 text-sm uppercase tracking-wider">
                  Examination Schedule
                </h4>
                <p className="text-xs text-slate-400 font-semibold mt-0.5">
                  Subjects & exam dates auto-sync directly from Exam Configuration.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const auto = getAutoExamSchedule(selectedExam, selectedClassId, selectedClass?.name, selectedClass?.section, defaultTiming);
                    if (auto.length > 0) {
                      setSchedule(auto.map(a => ({ date: a.date, timing: a.timing, subject: a.subject, room: a.room || '' })));
                      toast.success(`Loaded ${auto.length} subjects from Exam Configuration!`);
                    } else {
                      toast.error('No subjects found in exam configuration for this class.');
                    }
                  }}
                  className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors"
                  title="Auto-fill schedule from the subjects and exam dates configured for this class"
                >
                  ⚡ Sync from Exam
                </button>
                <button
                  onClick={() =>
                    setSchedule([
                      ...schedule,
                      { date: "", timing: defaultTiming || "02:00 PM - 05:00 PM", subject: "", room: "" },
                    ])
                  }
                  className="bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
                >
                  + Add Row
                </button>
              </div>
            </div>

            {schedule.length > 0 && (
              <div className="grid grid-cols-5 gap-2 mb-2 font-black text-xs text-slate-400 uppercase tracking-wider px-2">
                <div>Date</div>
                <div>Timing</div>
                <div>Subject</div>
                <div>Room</div>
                <div>Action</div>
              </div>
            )}

            <div className="space-y-2">
              {schedule.map((row, idx) => (
                <div key={idx} className="grid grid-cols-5 gap-2 items-center">
                  <input
                    type="date"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                    value={row.date}
                    onChange={(e) => {
                      const newSch = [...schedule];
                      newSch[idx].date = e.target.value;
                      setSchedule(newSch);
                    }}
                  />
                  <input
                    type="text"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                    placeholder="09:30 AM - 12:30 PM"
                    value={row.timing}
                    onChange={(e) => {
                      const newSch = [...schedule];
                      newSch[idx].timing = e.target.value;
                      setSchedule(newSch);
                    }}
                  />
                  <input
                    type="text"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                    placeholder="Subject"
                    value={row.subject}
                    onChange={(e) => {
                      const newSch = [...schedule];
                      newSch[idx].subject = e.target.value;
                      setSchedule(newSch);
                    }}
                  />
                  <input
                    type="text"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                    placeholder="Room"
                    value={row.room}
                    onChange={(e) => {
                      const newSch = [...schedule];
                      newSch[idx].room = e.target.value;
                      setSchedule(newSch);
                    }}
                  />
                  <button
                    onClick={() => {
                      setSchedule(schedule.filter((_, i) => i !== idx));
                    }}
                    className="bg-rose-50 text-rose-500 px-3 py-2 rounded-lg text-xs font-bold hover:bg-rose-100 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ))}
              {schedule.length === 0 && (
                <div className="flex items-center gap-3 p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 rounded-xl">
                  <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                      Auto-Synced from Exam Configuration!
                    </p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                      All subjects & exam dates configured during exam creation automatically appear on the admit cards. You don't need to add anything here manually.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-6 border-t border-slate-100 dark:border-slate-800 mt-4">
            <button
              onClick={handleSaveSettings}
              className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/20 px-6 py-2.5 rounded-xl text-sm font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Save Configuration
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="p-12 text-center text-slate-400 font-bold animate-pulse">
          Loading Data...
        </div>
      )}

      {!loading &&
        students.length > 0 &&
        (!isSuperAdmin && !published ? (
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl p-16 flex flex-col items-center justify-center text-center shadow-sm border border-slate-200/60">
            <CheckCircle className="w-16 h-16 text-slate-300 mb-4" />
            <h3 className="text-xl font-black text-slate-700 dark:text-slate-200">
              Not Published Yet
            </h3>
            <p className="text-sm font-semibold text-slate-500 mt-2 max-w-md">
              The admit cards for this exam have not been published by the
              administration. Please check back later.
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-200/60 dark:border-slate-800 overflow-hidden print:hidden animate-fade-in-up">
              <div className="overflow-x-auto w-full">
                <table className="w-full text-sm text-left whitespace-nowrap">
                  <thead className="bg-slate-100 dark:bg-slate-800/80 text-xs uppercase tracking-widest" style={{ color: '#475569' }}>
                    <tr>
                      <th className="px-6 py-4 font-black border-b border-slate-200 dark:border-slate-700/50 w-20" style={{ color: '#475569' }}>S.No</th>
                      <th className="px-6 py-4 font-black border-b border-slate-200 dark:border-slate-700/50" style={{ color: '#475569' }}>Student Name</th>
                      {!isTeacher && <th className="px-6 py-4 font-black border-b border-slate-200 dark:border-slate-700/50" style={{ color: '#475569' }}>Roll Number</th>}
                      <th className="px-6 py-4 font-black border-b border-slate-200 dark:border-slate-700/50 text-right" style={{ color: '#475569' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                    {students.map((student, idx) => (
                      <tr
                        key={student.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group"
                      >
                        <td className="px-6 py-4 font-bold text-slate-400">
                          {(idx + 1).toString().padStart(2, '0')}
                        </td>
                        <td className="px-6 py-4 font-bold text-slate-800 dark:text-slate-200">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-100 to-amber-50 dark:from-orange-900/30 dark:to-amber-900/30 flex items-center justify-center text-orange-600 dark:text-orange-400 font-black shrink-0 border border-orange-200/50 dark:border-orange-700/30">
                              {student.user?.name?.[0] || "S"}
                            </div>
                            <span className="whitespace-normal break-words leading-snug">
                              {student.user?.name || student.name}
                            </span>
                          </div>
                        </td>
                        {!isTeacher && (
                          <td className="px-6 py-4 text-slate-500 font-semibold">
                            {student.rollNo || "-"}
                          </td>
                        )}
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() =>
                              handleDownloadSingle(
                                student.user?.name || student.name,
                                idx,
                              )
                            }
                            className="bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-orange-400 hover:text-orange-500 hover:bg-orange-50 shadow-sm px-4 py-2 rounded-xl text-[11px] uppercase tracking-widest font-black transition-all duration-300 flex items-center gap-2 ml-auto"
                          >
                            <Download className="w-3.5 h-3.5" />{" "}
                            <span className="hidden sm:inline">Download PDF</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div
              id="admit-cards-print-container"
              className="hidden print:block print-area"
            >
              <style
                dangerouslySetInnerHTML={{
                  __html: `
            @media print {
              @page { size: A4 portrait; margin: 3mm; }
              body * { visibility: hidden; }
              .print-area, .print-area * { visibility: visible; }
              .print-area {
                position: absolute; left: 0; top: 0;
                width: 100%; background: white !important;
                display: block !important; padding: 0 !important; margin: 0 !important;
              }
              .a4-print-sheet {
                width: 204mm;
                height: 297mm;
                page-break-after: always;
                break-after: page;
                page-break-inside: avoid;
                break-inside: avoid;
                margin: 0 auto;
                padding: 0;
                box-sizing: border-box;
                background: white !important;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
              }
              .a4-print-sheet:last-child {
                page-break-after: auto;
                break-after: auto;
              }
              .admit-card-wrapper {
                width: 204mm;
                min-height: 297mm;
                margin: 0;
                padding: 0;
                box-sizing: border-box;
                background: white !important;
              }
            }
          `,
                }}
              />

              {isDoubleSided ? (
                // 2-IN-1 DUPLEX A4 PRINTING (Page 1: 2 Front Cards, Page 2: 2 Exam Schedules)
                Array.from({ length: Math.ceil(students.length / 2) }).map((_, pairIdx) => {
                  const studentTop = students[pairIdx * 2];
                  const studentBottom = students[pairIdx * 2 + 1];
                  return (
                    <React.Fragment key={pairIdx}>
                      {/* Front Sheet: Top Student 1 Front + Bottom Student 2 Front */}
                      <div className="a4-print-sheet">
                        <AdmitCardSheetPair
                          side="front"
                          studentTop={studentTop}
                          studentBottom={studentBottom}
                          exam={currentExamWithSettings || selectedExam}
                          className={selectedClass?.name}
                          section={selectedClass?.section}
                          logoUrl={logoUrl || '/logo.png'}
                          signatureUrl={signatureUrl}
                        />
                      </div>
                      {/* Back Sheet: Top Student 1 Schedule + Bottom Student 2 Schedule */}
                      <div className="a4-print-sheet">
                        <AdmitCardSheetPair
                          side="back"
                          studentTop={studentTop}
                          studentBottom={studentBottom}
                          exam={currentExamWithSettings || selectedExam}
                          className={selectedClass?.name}
                          section={selectedClass?.section}
                          logoUrl={logoUrl || '/logo.png'}
                          signatureUrl={signatureUrl}
                          teacherSignatureUrl={teacherSignatureUrl}
                          examPlans={examPlans}
                        />
                      </div>
                    </React.Fragment>
                  );
                })
              ) : (
                // STANDARD: 1 student per full A4 page
                students.map((student, idx) => (
                  <div
                    key={student.id}
                    id={`admit-card-${idx}`}
                    className="a4-print-sheet"
                  >
                    <AdmitCardTemplate
                      student={student}
                      exam={currentExamWithSettings || selectedExam}
                      examPlans={examPlans}
                      className={selectedClass?.name}
                      section={selectedClass?.section}
                      doubleSided={false}
                      logoUrl={logoUrl || '/logo.png'}
                      signatureUrl={signatureUrl}
                      teacherSignatureUrl={teacherSignatureUrl}
                    />
                  </div>
                ))
              )}
            </div>

            {/* ─── Dedicated Off-Screen Containers for Download PDF (Never display: none) ─── */}
            <div
              id="admit-cards-download-container"
              className="print:hidden pointer-events-none"
              style={{
                position: "fixed",
                left: "-9999px",
                top: "0",
                width: "210mm",
                zIndex: -9999,
                opacity: 0,
                visibility: "hidden",
              }}
            >
              {students.map((student, idx) => {
                if (isDoubleSided) {
                  const pairIdx = Math.floor(idx / 2);
                  const studentTop = students[pairIdx * 2];
                  const studentBottom = students[pairIdx * 2 + 1];
                  return (
                    <div
                      key={`dl-${student.id}`}
                      id={`admit-card-dl-${idx}`}
                      className="admit-card-dl-container bg-white"
                      style={{ width: "210mm" }}
                    >
                      <div className="flex flex-col gap-6 mx-auto admit-card-container">
                        {/* Page 1: Front Sheet with BOTH students */}
                        <div className="admit-card-wrapper admit-card-page bg-white p-0 w-[204mm] flex justify-center">
                          <AdmitCardSheetPair
                            side="front"
                            studentTop={studentTop}
                            studentBottom={studentBottom}
                            exam={currentExamWithSettings || selectedExam}
                            className={selectedClass?.name}
                            section={selectedClass?.section}
                            logoUrl={logoUrl || '/logo.png'}
                            signatureUrl={signatureUrl}
                          />
                        </div>

                        {/* Page 2: Back Sheet with BOTH students' schedules */}
                        <div className="admit-card-wrapper admit-card-page bg-white p-0 w-[204mm] flex justify-center">
                          <AdmitCardSheetPair
                            side="back"
                            studentTop={studentTop}
                            studentBottom={studentBottom}
                            exam={currentExamWithSettings || selectedExam}
                            className={selectedClass?.name}
                            section={selectedClass?.section}
                            logoUrl={logoUrl || '/logo.png'}
                            signatureUrl={signatureUrl}
                            teacherSignatureUrl={teacherSignatureUrl}
                            examPlans={examPlans}
                          />
                        </div>
                      </div>
                    </div>
                  );
                }

                // Standard Single Page (1 student per full A4)
                return (
                  <div
                    key={`dl-${student.id}`}
                    id={`admit-card-dl-${idx}`}
                    className="admit-card-dl-container bg-white"
                    style={{ width: "210mm" }}
                  >
                    <AdmitCardTemplate
                      student={student}
                      exam={currentExamWithSettings || selectedExam}
                      examPlans={examPlans}
                      className={selectedClass?.name}
                      section={selectedClass?.section}
                      doubleSided={false}
                      logoUrl={logoUrl || '/logo.png'}
                      signatureUrl={signatureUrl}
                      teacherSignatureUrl={teacherSignatureUrl}
                    />
                  </div>
                );
              })}
            </div>
          </>
        ))}

      {!loading &&
        selectedExamId &&
        selectedClassId &&
        students.length === 0 && (
          <div className="p-12 text-center text-gray-400 font-medium">
            No students found for this class.
          </div>
        )}
    </div>
  );
};
