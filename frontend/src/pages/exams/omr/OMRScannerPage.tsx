import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Upload, Save, Scan, Loader, FileText, Maximize, Minimize, Key, Zap,
  BarChart3, ImagePlus, RefreshCw, FolderOpen, AlertTriangle, CheckCircle2,
  XCircle, Edit3, Trash2, ZoomIn, X
} from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import JSZip from "jszip";
import toast from "react-hot-toast";
import api from "../../../api/axios";
import { ManageAnswerKeyModal, type OMRTemplateType } from "./ManageAnswerKeyModal";

// Configure pdf.js worker cleanly for Vite 8 production & dev builds
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

interface TemplateSubjectMeta {
  key: "maths" | "physics" | "chemistry" | "telugu" | "hindi" | "english" | "biology" | "social";
  shortLabel: string;
  canonicalName: string;
  start: number;
  count: number;
  colorClass: string;
}

const TEMPLATE_CONFIG: Record<
  OMRTemplateType,
  {
    label: string;
    totalQuestions: number;
    defaultMarksPerQ: number;
    defaultNegPerQ: number;
    subjects: TemplateSubjectMeta[];
  }
> = {
  JEE_75: {
    label: "JEE Mains (75Q — Maths / Phy / Chem)",
    totalQuestions: 75,
    defaultMarksPerQ: 4,
    defaultNegPerQ: 0,
    subjects: [
      { key: "maths", shortLabel: "Maths", canonicalName: "MATHEMATICS", start: 1, count: 25, colorClass: "text-indigo-500" },
      { key: "physics", shortLabel: "Phy", canonicalName: "PHYSICS", start: 26, count: 25, colorClass: "text-teal-500" },
      { key: "chemistry", shortLabel: "Chem", canonicalName: "CHEMISTRY", start: 51, count: 25, colorClass: "text-amber-500" },
    ],
  },
  BOARD_OBJECTIVE_125: {
    label: "Board Objective (125Q — Tel / Hin / Eng / Bio / Soc)",
    totalQuestions: 125,
    defaultMarksPerQ: 2,
    defaultNegPerQ: 0,
    subjects: [
      { key: "telugu", shortLabel: "Tel", canonicalName: "TELUGU", start: 1, count: 25, colorClass: "text-blue-500" },
      { key: "hindi", shortLabel: "Hin", canonicalName: "HINDI", start: 26, count: 25, colorClass: "text-orange-500" },
      { key: "english", shortLabel: "Eng", canonicalName: "ENGLISH", start: 51, count: 25, colorClass: "text-purple-500" },
      { key: "biology", shortLabel: "Bio", canonicalName: "BIOLOGY", start: 76, count: 25, colorClass: "text-emerald-500" },
      { key: "social", shortLabel: "Soc", canonicalName: "SOCIAL", start: 101, count: 25, colorClass: "text-pink-500" },
    ],
  },
};

const roundClean = (n: number): number => Math.round(n * 100) / 100;

interface ScanResult {
  fileIndex: number;
  fileName: string;
  student_id: string;
  student_name: string;
  real_student_id?: string;
  maths: number;
  physics: number;
  chemistry: number;
  telugu: number;
  hindi: number;
  english: number;
  biology: number;
  social: number;
  total: number;
  correct: number;
  wrong: number;
  multiple?: number;
  ambiguous_count?: number;
  ambiguous_questions?: number[];
  answers?: Record<string, string>;
  previewUrl?: string;
  doubtful?: boolean;
  error?: string;
}

interface ClassStudent {
  id: string;
  rollNo: string;
  name: string;
}

const SCAN_CONCURRENCY = 3;
const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|bmp)$/i;

const naturalSortName = (a: string, b: string) =>
  a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

const getMimeFromName = (name: string): string => {
  const lower = name.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".bmp")) return "image/bmp";
  return "image/jpeg";
};

export const OMRScannerPage: React.FC = () => {
  const [exams, setExams] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [classStudents, setClassStudents] = useState<ClassStudent[]>([]);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [templateType, setTemplateType] = useState<OMRTemplateType>("JEE_75");
  const [marksPerQuestion, setMarksPerQuestion] = useState<number>(4);
  const [negativeMarks, setNegativeMarks] = useState<number>(0);
  const [answerKey, setAnswerKey] = useState<Record<number, string>>({});

  const activeTemplate = TEMPLATE_CONFIG[templateType];
  const maxTotalMarks = roundClean(activeTemplate.totalQuestions * marksPerQuestion);
  const subjectMaxMarks = roundClean(25 * marksPerQuestion);
  const isBoardTemplate = templateType === "BOARD_OBJECTIVE_125";

  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [currentPreview, setCurrentPreview] = useState<string | null>(null);
  const [currentFileName, setCurrentFileName] = useState<string | null>(null);
  const [selectedResultIdx, setSelectedResultIdx] = useState<number | null>(null);

  const [isExtracting, setIsExtracting] = useState(false);
  const [extractStatus, setExtractStatus] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [processedResults, setProcessedResults] = useState<ScanResult[]>([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [progress, setProgress] = useState(0);
  const [resultFilter, setResultFilter] = useState<"ALL" | "MATCHED" | "UNMATCHED">("ALL");
  const [editingRowIndex, setEditingRowIndex] = useState<number | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [zoomedPreview, setZoomedPreview] = useState<string | null>(null);
  const [inspectingResult, setInspectingResult] = useState<ScanResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const cancelScanRef = useRef(false);
  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    previewUrlsRef.current = previewUrls;
  }, [previewUrls]);

  // Revoke any blob URLs when unmounting
  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => {
        if (url && url.startsWith("blob:")) {
          try { URL.revokeObjectURL(url); } catch {}
        }
      });
    };
  }, []);

  useEffect(() => {
    api.get("/api/exams").then((res: any) => setExams(Array.isArray(res.data) ? res.data : [])).catch(() => {});
    api.get("/api/classes").then((res: any) => setClasses(Array.isArray(res.data) ? res.data : [])).catch(() => {});
  }, []);

  // Fetch answer key from DB when exam/class selected
  const fetchAnswerKey = async () => {
    if (!selectedExamId || !selectedClassId) { setAnswerKey({}); return; }
    try {
      const res = await api.get(`/api/exams/answer-key?examId=${selectedExamId}&classId=${selectedClassId}`);
      setAnswerKey(res.data || {});
    } catch { setAnswerKey({}); }
  };

  useEffect(() => { fetchAnswerKey(); }, [selectedExamId, selectedClassId, isModalOpen]);

  // Fetch real students of selected class for Unknown Student manual fix dropdown
  useEffect(() => {
    if (!selectedClassId) {
      setClassStudents([]);
      return;
    }
    api
      .get(`/api/students?classId=${selectedClassId}&limit=500`)
      .then((res: any) => {
        const list = Array.isArray(res.data) ? res.data : [];
        const mapped: ClassStudent[] = list
          .map((s: any) => ({
            id: String(s.id || ""),
            rollNo: String(s.rollNo || "").trim(),
            name: String(s.user?.name || s.name || "Student").trim(),
          }))
          .filter((s: ClassStudent) => Boolean(s.id))
          .sort((a: ClassStudent, b: ClassStudent) => a.name.localeCompare(b.name));
        setClassStudents(mapped);
      })
      .catch(() => setClassStudents([]));
  }, [selectedClassId]);

  const toggleFullScreen = () => {
    setIsFullScreen((prev) => {
      if (!prev) { document.body.classList.add("omr-fullscreen"); }
      else { document.body.classList.remove("omr-fullscreen"); }
      return !prev;
    });
  };

  // Convert every page of a multi-page PDF into crisp JPEG Files directly in browser
  const extractPdfPagesToFiles = async (pdfFile: File): Promise<File[]> => {
    const arrayBuffer = await pdfFile.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    const baseName = pdfFile.name.replace(/\.pdf$/i, "");
    const pageFiles: File[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      setExtractStatus(`Extracting PDF "${pdfFile.name}" — Page ${pageNum} / ${pdf.numPages}...`);
      const page = await pdf.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1.0 });
      // Target ~1400px width for sharp sub-pixel OpenCV circle detection while keeping uploads light
      const targetScale = Math.min(2.6, Math.max(1.4, 1400 / Math.max(1, baseViewport.width)));
      const viewport = page.getViewport({ scale: targetScale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.90)
      );
      canvas.width = 0;
      canvas.height = 0;
      if (blob) {
        const padded = String(pageNum).padStart(3, "0");
        pageFiles.push(new File([blob], `${baseName}_p${padded}.jpg`, { type: "image/jpeg" }));
      }
    }
    return pageFiles;
  };

  // Extract all images inside a .zip archive directly in browser
  const extractZipToImageFiles = async (zipFile: File): Promise<File[]> => {
    setExtractStatus(`Opening ZIP "${zipFile.name}"...`);
    const zip = await JSZip.loadAsync(zipFile);
    const entries = Object.values(zip.files)
      .filter((entry) => {
        if (entry.dir) return false;
        const clean = entry.name.replace(/\\/g, "/");
        if (clean.includes("__MACOSX/")) return false;
        const fileName = clean.split("/").pop() || "";
        if (fileName.startsWith(".")) return false;
        return IMAGE_EXT_REGEX.test(fileName);
      })
      .sort((a, b) => naturalSortName(a.name, b.name));

    const out: File[] = [];
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const cleanName = entry.name.replace(/\\/g, "/").split("/").pop() || `sheet_${i + 1}.jpg`;
      setExtractStatus(`Extracting ZIP "${zipFile.name}" — Image ${i + 1} / ${entries.length}...`);
      const blob = await entry.async("blob");
      const mime = getMimeFromName(cleanName);
      out.push(new File([blob], cleanName, { type: mime }));
    }
    return out;
  };

  // Unified loader supporting multiple images, whole folders, multi-page PDFs, and .zip archives
  const ingestSelectedFiles = async (fileList: FileList | File[] | null, append = false) => {
    if (!fileList || fileList.length === 0) return;
    const rawFiles = Array.from(fileList);

    setIsExtracting(true);
    setExtractStatus("Preparing sheets...");

    try {
      const collectedImages: File[] = [];
      let pdfCount = 0;
      let zipCount = 0;
      let skippedCount = 0;

      // Sort incoming files naturally so pages stay in clean sequence
      rawFiles.sort((a, b) => naturalSortName(a.name, b.name));

      for (const file of rawFiles) {
        const lower = file.name.toLowerCase();
        if (lower.endsWith(".pdf") || file.type === "application/pdf") {
          pdfCount++;
          const pages = await extractPdfPagesToFiles(file);
          collectedImages.push(...pages);
        } else if (lower.endsWith(".zip") || file.type === "application/zip" || file.type === "application/x-zip-compressed") {
          zipCount++;
          const imgs = await extractZipToImageFiles(file);
          collectedImages.push(...imgs);
        } else if (file.type.startsWith("image/") || IMAGE_EXT_REGEX.test(file.name)) {
          if (!file.name.startsWith(".")) {
            collectedImages.push(file);
          }
        } else {
          skippedCount++;
        }
      }

      if (collectedImages.length === 0) {
        toast.error("No valid OMR images, PDF pages, or ZIP images found.");
        return;
      }

      const newUrls = collectedImages.map((f) => URL.createObjectURL(f));

      if (append && uploadedFiles.length > 0) {
        setUploadedFiles((prev) => [...prev, ...collectedImages]);
        setPreviewUrls((prev) => [...prev, ...newUrls]);
        toast.success(`Added ${collectedImages.length} more sheets!`);
      } else {
        // Revoke old blob URLs cleanly
        previewUrls.forEach((url) => {
          if (url && url.startsWith("blob:")) {
            try { URL.revokeObjectURL(url); } catch {}
          }
        });
        setUploadedFiles(collectedImages);
        setPreviewUrls(newUrls);
        setProcessedResults([]);
        setCompletedCount(0);
        setFailedCount(0);
        setProgress(0);
        setSelectedResultIdx(null);
        setEditingRowIndex(null);
        setResultFilter("ALL");
        setCurrentPreview(newUrls[0]);

        const sources: string[] = [];
        if (pdfCount > 0) sources.push(`${pdfCount} PDF`);
        if (zipCount > 0) sources.push(`${zipCount} ZIP`);
        const suffix = sources.length > 0 ? ` (from ${sources.join(" + ")})` : "";
        toast.success(`${collectedImages.length} OMR sheets loaded${suffix}!`);
      }

      if (skippedCount > 0) {
        toast(`${skippedCount} unsupported file(s) skipped.`, { icon: "ℹ️" });
      }
    } catch (err: any) {
      toast.error(`Failed to read files: ${err?.message || "Unknown error"}`);
    } finally {
      setIsExtracting(false);
      setExtractStatus("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (folderInputRef.current) folderInputRef.current.value = "";
    }
  };

  const clearQueue = () => {
    cancelScanRef.current = true;
    previewUrls.forEach((url) => {
      if (url && url.startsWith("blob:")) {
        try { URL.revokeObjectURL(url); } catch {}
      }
    });
    setUploadedFiles([]);
    setPreviewUrls([]);
    setProcessedResults([]);
    setCurrentPreview(null);
    setCurrentFileName(null);
    setSelectedResultIdx(null);
    setEditingRowIndex(null);
    setCompletedCount(0);
    setFailedCount(0);
    setProgress(0);
    setResultFilter("ALL");
  };

  // Drag & Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isProcessing || isExtracting) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      ingestSelectedFiles(e.dataTransfer.files, uploadedFiles.length > 0);
    }
  };

  // Fast 3x Parallel Worker Pool Batch Scanner
  const processImages = async () => {
    if (!selectedExamId) return toast.error("Please select an exam");
    if (activeKeyCount === 0) return toast.error(`Master Answer Key missing for ${activeTemplate.label}! Please save it in Manage Key first.`);
    if (uploadedFiles.length === 0) return toast.error("Please upload OMR images, a PDF, or a ZIP archive");

    cancelScanRef.current = false;
    setIsProcessing(true);
    setProcessedResults([]);
    setCompletedCount(0);
    setFailedCount(0);
    setProgress(0);
    setEditingRowIndex(null);
    setResultFilter("ALL");

    const total = uploadedFiles.length;
    const resultsByIdx: (ScanResult | null)[] = new Array(total).fill(null);
    let nextIdx = 0;
    let doneCount = 0;
    let errCount = 0;

    const runWorker = async () => {
      while (!cancelScanRef.current) {
        const myIdx = nextIdx++;
        if (myIdx >= total) break;

        const file = uploadedFiles[myIdx];
        setCurrentFileName(file.name);

        try {
          const formData = new FormData();
          formData.append("image", file);
          formData.append("examId", selectedExamId);
          formData.append("answerKey", JSON.stringify(answerKey));
          formData.append("templateType", templateType);
          formData.append("marksPerQuestion", String(marksPerQuestion));
          formData.append("negativeMarks", String(negativeMarks));

          const res = await api.post("/api/exams/scan-omr", formData, {
            headers: { "Content-Type": "multipart/form-data" },
            timeout: 60000,
          });

          const data = res.data?.data || res.data;
          let annotatedUrl = previewUrls[myIdx];

          if (data.processed_image) {
            annotatedUrl = data.processed_image.startsWith("data:")
              ? data.processed_image
              : `data:image/jpeg;base64,${data.processed_image}`;
            setCurrentPreview(annotatedUrl);
            setSelectedResultIdx(myIdx);
            setPreviewUrls((prevUrls) => {
              const copy = [...prevUrls];
              copy[myIdx] = annotatedUrl;
              return copy;
            });
          }

          const mObj = data.marks || data.subject_marks || {};
          resultsByIdx[myIdx] = {
            fileIndex: myIdx,
            fileName: file.name,
            student_id: data.student_id || "UNKNOWN",
            student_name: data.student_name || "Unknown Student",
            real_student_id: data.real_student_id,
            maths: Number(mObj.maths || 0),
            physics: Number(mObj.physics || 0),
            chemistry: Number(mObj.chemistry || 0),
            telugu: Number(mObj.telugu || 0),
            hindi: Number(mObj.hindi || 0),
            english: Number(mObj.english || 0),
            biology: Number(mObj.biology || 0),
            social: Number(mObj.social || 0),
            total: Number(mObj.total || 0),
            correct: data.correct || 0,
            wrong: data.wrong || 0,
            multiple: data.multiple || 0,
            ambiguous_count: Array.isArray(data.ambiguous_questions) ? data.ambiguous_questions.length : 0,
            ambiguous_questions: Array.isArray(data.ambiguous_questions) ? data.ambiguous_questions : [],
            answers: data.answers && typeof data.answers === "object" ? data.answers : {},
            previewUrl: annotatedUrl,
            doubtful: (Array.isArray(data.ambiguous_questions) && data.ambiguous_questions.length > 0) || !data.real_student_id,
          };
        } catch (err: any) {
          errCount++;
          setFailedCount(errCount);
          resultsByIdx[myIdx] = {
            fileIndex: myIdx,
            fileName: file.name,
            student_id: "ERROR",
            student_name: "Scan Failed",
            maths: 0,
            physics: 0,
            chemistry: 0,
            telugu: 0,
            hindi: 0,
            english: 0,
            biology: 0,
            social: 0,
            total: 0,
            correct: 0,
            wrong: 0,
            previewUrl: previewUrls[myIdx],
            doubtful: true,
            error: err?.response?.data?.message || err.message || "Processing failed",
          };
        }

        doneCount++;
        setCompletedCount(doneCount);
        setProgress(Math.round((doneCount / total) * 100));
        // Update results progressively so teacher sees rows appearing live
        setProcessedResults(resultsByIdx.filter((r): r is ScanResult => r !== null));
      }
    };

    const workerCount = Math.min(SCAN_CONCURRENCY, total);
    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));

    const finalResults = resultsByIdx.filter((r): r is ScanResult => r !== null);
    setProcessedResults(finalResults);
    setCurrentFileName(null);
    setIsProcessing(false);

    if (cancelScanRef.current) {
      toast(`Scan stopped after ${doneCount} of ${total} sheets.`, { icon: "⏹️" });
    } else if (finalResults.length > 0) {
      const matched = finalResults.filter((r) => Boolean(r.real_student_id)).length;
      const unmatched = finalResults.length - matched;
      if (unmatched > 0) {
        toast.success(`Scanned ${finalResults.length} sheets! ${matched} matched, ${unmatched} need student selection.`);
      } else {
        toast.success(`All ${finalResults.length} sheets scanned & matched!`);
      }
    }
  };

  // Manual student match fix for any unmatched (or overridden) row
  const handleManualAssignStudent = (fileIndex: number, studentId: string) => {
    if (!studentId) {
      setProcessedResults((prev) =>
        prev.map((r) =>
          r.fileIndex === fileIndex
            ? { ...r, real_student_id: undefined, student_name: "Unknown Student", doubtful: true }
            : r
        )
      );
      return;
    }
    const student = classStudents.find((s) => s.id === studentId);
    if (!student) return;

    setProcessedResults((prev) =>
      prev.map((r) =>
        r.fileIndex === fileIndex
          ? {
              ...r,
              real_student_id: student.id,
              student_id: student.rollNo || r.student_id,
              student_name: student.name,
              doubtful: Boolean(r.ambiguous_count && r.ambiguous_count > 0),
            }
          : r
      )
    );
    setEditingRowIndex(null);
    toast.success(`Matched to ${student.name} (${student.rollNo})`);
  };

  // Detect if the same student was accidentally matched to 2+ sheets
  const duplicateStudentIds = useMemo(() => {
    const counts = new Map<string, number>();
    processedResults.forEach((r) => {
      if (r.real_student_id) {
        counts.set(r.real_student_id, (counts.get(r.real_student_id) || 0) + 1);
      }
    });
    const dupes = new Set<string>();
    counts.forEach((cnt, id) => {
      if (cnt > 1) dupes.add(id);
    });
    return dupes;
  }, [processedResults]);

  const handleSaveAll = async () => {
    if (processedResults.length === 0) return toast.error("No results to save.");
    if (!selectedExamId || !selectedClassId) return toast.error("Exam and Class must be selected.");

    const marksToSave: any[] = [];
    let missingStudents = 0;
    let savedStudentsCount = 0;

    processedResults.forEach((res) => {
      if (!res.real_student_id) {
        missingStudents++;
        return;
      }
      savedStudentsCount++;
      activeTemplate.subjects.forEach((sub) => {
        marksToSave.push({
          studentId: res.real_student_id,
          examId: selectedExamId,
          subjectId: sub.canonicalName,
          marksObtained: Number(res[sub.key] || 0),
          maxMarks: subjectMaxMarks,
        });
      });
    });

    if (marksToSave.length === 0) {
      return toast.error("No matched students found. Please assign students in the dropdown first.");
    }

    try {
      const loadingToast = toast.loading(`Saving marks for ${savedStudentsCount} students...`);
      await api.post("/api/marks/bulk", { marks: marksToSave });
      toast.dismiss(loadingToast);
      toast.success(`Saved marks for ${savedStudentsCount} students (${activeTemplate.subjects.length} subjects each) to database!`);
      if (missingStudents > 0) {
        toast.error(`${missingStudents} unmatched sheet(s) skipped — assign student & save again if needed.`);
      }
    } catch (err: any) {
      toast.dismiss();
      toast.error(`Failed to save: ${err?.response?.data?.message || err.message}`);
    }
  };

  const handleTemplateChange = (nextTemplate: OMRTemplateType) => {
    setTemplateType(nextTemplate);
    setMarksPerQuestion(TEMPLATE_CONFIG[nextTemplate].defaultMarksPerQ);
    setNegativeMarks(TEMPLATE_CONFIG[nextTemplate].defaultNegPerQ);
    setProcessedResults([]);
  };

  const handleExamChange = (examId: string) => {
    setSelectedExamId(examId);
    setProcessedResults([]);
    const picked = exams.find((ex) => String(ex.id) === String(examId));
    if (picked) {
      const isBoardExam =
        picked.category === "BOARD_OBJECTIVE" ||
        /BOARD\s*OBJECTIVE/i.test(String(picked.name || ""));
      const nextTpl: OMRTemplateType = isBoardExam ? "BOARD_OBJECTIVE_125" : "JEE_75";
      if (nextTpl !== templateType) {
        setTemplateType(nextTpl);
        setMarksPerQuestion(TEMPLATE_CONFIG[nextTpl].defaultMarksPerQ);
        setNegativeMarks(TEMPLATE_CONFIG[nextTpl].defaultNegPerQ);
      }
    }
  };

  const activeKeyCount = useMemo(() => {
    let cnt = 0;
    for (let q = 1; q <= activeTemplate.totalQuestions; q++) {
      if (["A", "B", "C", "D"].includes(String(answerKey[q] || "").toUpperCase())) {
        cnt++;
      }
    }
    return cnt;
  }, [answerKey, activeTemplate.totalQuestions]);

  const matchedCount = processedResults.filter((r) => Boolean(r.real_student_id)).length;
  const unmatchedCount = processedResults.length - matchedCount;
  const totalCorrect = processedResults.reduce((a, b) => a + b.correct, 0);
  const avgTotal = matchedCount > 0
    ? Math.round(
        processedResults.filter((r) => !r.error).reduce((a, b) => a + b.total, 0) /
          Math.max(1, processedResults.filter((r) => !r.error).length)
      )
    : processedResults.length > 0
      ? Math.round(processedResults.reduce((a, b) => a + b.total, 0) / processedResults.length)
      : 0;

  const filteredResults = useMemo(() => {
    if (resultFilter === "MATCHED") return processedResults.filter((r) => Boolean(r.real_student_id));
    if (resultFilter === "UNMATCHED") return processedResults.filter((r) => !r.real_student_id);
    return processedResults;
  }, [processedResults, resultFilter]);

  return (
    <div
      className={`bg-gray-50 dark:bg-[#0f0f1a] overflow-hidden ${isFullScreen ? "fixed inset-0 z-50" : "flex flex-col"}`}
      style={{ height: isFullScreen ? "100vh" : "calc(100vh - 4rem)" }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Header */}
      <div className="shrink-0 bg-white dark:bg-[#16162a] border-b border-gray-200 dark:border-gray-800 px-6 py-3 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2 rounded-xl shadow-lg">
            <Scan className="text-white w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-black text-gray-900 dark:text-white leading-none">OMR Scanner Pro</h1>
            <p className="text-[10px] text-indigo-500 font-bold uppercase tracking-widest">Batch PDF • ZIP • Folder • 3x Parallel CV Engine</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:flex text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 items-center gap-1.5">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            OpenCV Engine Ready
          </span>
          <button
            onClick={toggleFullScreen}
            className="p-2 text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-colors"
            title="Focus Mode"
          >
            {isFullScreen ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-5 overflow-hidden relative">
        {/* Full-screen Drag Overlay */}
        {isDragging && (
          <div className="absolute inset-0 z-40 bg-indigo-600/20 backdrop-blur-[2px] border-4 border-dashed border-indigo-500 flex items-center justify-center pointer-events-none">
            <div className="bg-white dark:bg-[#16162a] rounded-2xl shadow-2xl px-8 py-6 text-center border border-indigo-200">
              <Upload className="w-12 h-12 text-indigo-600 mx-auto mb-2" />
              <p className="text-lg font-black text-gray-900 dark:text-white">Drop OMR Sheets Here</p>
              <p className="text-xs text-gray-500 mt-1">Supports Images (JPG/PNG), Multi-Page PDF, or ZIP Archive</p>
            </div>
          </div>
        )}

        {/* LEFT: Live Preview */}
        <div className="lg:col-span-2 bg-gray-900 dark:bg-[#0a0a14] flex flex-col overflow-hidden relative border-r border-gray-800">
          {isProcessing && (
            <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
              <div className="scanner-line"></div>
              <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 to-transparent"></div>
            </div>
          )}

          <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10 bg-gradient-to-b from-black/80 to-transparent">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isProcessing ? "bg-emerald-400 animate-pulse" : "bg-gray-600"}`}></div>
              <span className="text-white/80 text-xs font-bold uppercase tracking-widest">
                {selectedResultIdx !== null ? `Sheet #${selectedResultIdx + 1} Preview` : "Live Preview"}
              </span>
            </div>
            {isProcessing && (
              <span className="text-emerald-400 text-xs font-bold animate-pulse">
                {completedCount}/{uploadedFiles.length} ({progress}%)
              </span>
            )}
          </div>

          <div className="flex-1 flex items-center justify-center p-6 min-h-0">
            {currentPreview ? (
              <div className="relative w-full h-full flex items-center justify-center group">
                <img
                  src={currentPreview}
                  onClick={() => setZoomedPreview(currentPreview)}
                  className="max-h-full max-w-full object-contain rounded-lg shadow-2xl border border-gray-700 cursor-zoom-in"
                  alt="Scanning"
                  title="Click to inspect full-resolution sheet"
                />
                <button
                  onClick={() => setZoomedPreview(currentPreview)}
                  className="absolute top-12 right-3 bg-black/70 hover:bg-indigo-600 text-white px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border border-white/15 transition-colors cursor-pointer"
                  title="Zoom full-resolution OMR sheet"
                >
                  <ZoomIn size={13} /> Zoom
                </button>
                {(isProcessing || isExtracting) && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/75 backdrop-blur-sm rounded-full px-4 py-2 flex items-center gap-2 border border-white/10">
                    <Loader className="animate-spin text-indigo-400 w-4 h-4" />
                    <p className="text-white text-xs font-bold whitespace-nowrap">
                      {isExtracting ? extractStatus : `Scanning ${completedCount}/${uploadedFiles.length} (3x parallel)...`}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div
                className="flex flex-col items-center gap-4 cursor-pointer group"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="w-28 h-28 rounded-2xl border-2 border-dashed border-gray-700 group-hover:border-indigo-500 flex items-center justify-center transition-all duration-300">
                  <ImagePlus className="w-12 h-12 text-gray-600 group-hover:text-indigo-400 transition-colors" />
                </div>
                <div className="text-center">
                  <p className="text-gray-300 font-bold text-sm">Drop Full Class Batch Here</p>
                  <p className="text-gray-500 text-xs mt-1 max-w-xs">
                    Upload 40–60 Images, a Multi-Page PDF, a ZIP Archive, or an entire Folder
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Thumbnail Strip */}
          {previewUrls.length > 1 && (
            <div className="shrink-0 p-2.5 bg-black/50 border-t border-gray-800 flex gap-2 overflow-x-auto">
              {previewUrls.map((url, i) => {
                const resItem = processedResults.find((r) => r.fileIndex === i);
                const statusRing = resItem
                  ? resItem.error
                    ? "border-red-500"
                    : resItem.real_student_id
                      ? "border-emerald-500"
                      : "border-amber-400"
                  : currentPreview === url
                    ? "border-indigo-500"
                    : "border-gray-700 opacity-65";
                return (
                  <button
                    key={i}
                    onClick={() => {
                      setCurrentPreview(url);
                      setSelectedResultIdx(i);
                    }}
                    className={`relative shrink-0 h-14 w-10 rounded overflow-hidden border-2 transition-all ${statusRing} ${selectedResultIdx === i ? "scale-105 ring-2 ring-white/40" : ""}`}
                    title={uploadedFiles[i]?.name || `Sheet ${i + 1}`}
                  >
                    <img src={url} className="w-full h-full object-cover" alt={`Sheet ${i + 1}`} />
                    <span className="absolute bottom-0 inset-x-0 bg-black/70 text-[9px] font-bold text-white leading-tight text-center">
                      {i + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Status bar */}
          {(currentFileName || isExtracting) && (
            <div className="shrink-0 px-4 py-2 bg-indigo-950/60 border-t border-indigo-800/50 flex items-center gap-2">
              <FileText className="text-indigo-400 w-3.5 h-3.5 shrink-0" />
              <span className="text-indigo-200 text-xs truncate font-mono">
                {isExtracting ? extractStatus : currentFileName}
              </span>
              <Loader className="animate-spin ml-auto text-indigo-400 w-3 h-3 shrink-0" />
            </div>
          )}

          <style>{`
            .scanner-line {
              position: absolute; left: 0; right: 0; height: 3px;
              background: linear-gradient(to right, transparent, #34d399, transparent);
              box-shadow: 0 0 20px #34d399;
              animation: scanDown 2s ease-in-out infinite;
            }
            @keyframes scanDown {
              0% { top: 10%; } 100% { top: 90%; }
            }
          `}</style>
        </div>

        {/* RIGHT: Controls + Results */}
        <div className="lg:col-span-3 flex flex-col overflow-y-auto custom-scrollbar bg-gray-50 dark:bg-[#0f0f1a]">
          <div className="p-5 space-y-4">
            {/* Setup Card */}
            <div className="bg-white dark:bg-[#16162a] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-4 bg-indigo-500 rounded-full"></div>
                  <h3 className="text-xs font-black text-gray-600 dark:text-gray-400 uppercase tracking-widest">Exam Setup</h3>
                </div>
                {classStudents.length > 0 && (
                  <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-900/20 px-2.5 py-0.5 rounded-full">
                    {classStudents.length} Students Loaded
                  </span>
                )}
              </div>
              <div className="p-4 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1.5 block">Target Exam</label>
                    <select
                      className="w-full bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-shadow dark:text-gray-200"
                      value={selectedExamId}
                      onChange={(e) => handleExamChange(e.target.value)}
                    >
                      <option value="">Select Exam...</option>
                      {exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1.5 block">Target Class</label>
                    <select
                      className="w-full bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-shadow dark:text-gray-200"
                      value={selectedClassId}
                      onChange={(e) => { setSelectedClassId(e.target.value); setProcessedResults([]); }}
                    >
                      <option value="">Select Class...</option>
                      {classes.map((c) => <option key={c.id} value={c.id}>{c.name} - {c.section}</option>)}
                    </select>
                  </div>
                </div>

                {/* Sheet Template & Marking Scheme */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-7">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1.5 block">Sheet Template</label>
                    <select
                      className="w-full bg-indigo-50/60 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-xl px-3 py-2.5 text-sm font-bold text-indigo-800 dark:text-indigo-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-shadow"
                      value={templateType}
                      onChange={(e) => handleTemplateChange(e.target.value as OMRTemplateType)}
                    >
                      <option value="JEE_75">{TEMPLATE_CONFIG.JEE_75.label}</option>
                      <option value="BOARD_OBJECTIVE_125">{TEMPLATE_CONFIG.BOARD_OBJECTIVE_125.label}</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1.5 block">Marks / Q</label>
                    <input
                      type="number"
                      min={0.25}
                      max={20}
                      step={0.25}
                      value={marksPerQuestion}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v > 0 && v <= 20) setMarksPerQuestion(v);
                      }}
                      className="w-full bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl px-2.5 py-2.5 text-sm font-bold text-center focus:ring-2 focus:ring-indigo-500 outline-none dark:text-gray-200"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1.5 flex items-center justify-between">
                      <span>Neg / Q</span>
                      <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400">Max {maxTotalMarks}</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      step={0.25}
                      value={negativeMarks}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v >= 0 && v <= 10) setNegativeMarks(v);
                      }}
                      className="w-full bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl px-2.5 py-2.5 text-sm font-bold text-center focus:ring-2 focus:ring-indigo-500 outline-none dark:text-gray-200"
                    />
                  </div>
                </div>

                {/* Answer Key Status */}
                <div className={`flex items-center gap-3 p-3 rounded-xl border ${activeKeyCount > 0 ? "bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800/40" : "bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/40"}`}>
                  <Key size={18} className={activeKeyCount > 0 ? "text-emerald-600" : "text-amber-500"} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-700 dark:text-gray-200">Master Answer Key</p>
                    <p className={`text-xs ${activeKeyCount > 0 ? "text-emerald-600" : "text-amber-500"}`}>
                      {activeKeyCount > 0
                        ? `Ready — ${activeKeyCount} / ${activeTemplate.totalQuestions} answers saved in database`
                        : "Not set — Click Manage Key to add answers"}
                    </p>
                  </div>
                  <button
                    onClick={() => setIsModalOpen(true)}
                    disabled={!selectedExamId || !selectedClassId}
                    className="shrink-0 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs px-4 py-2 rounded-lg font-bold transition-colors"
                  >
                    Manage Key
                  </button>
                </div>
              </div>
            </div>

            {/* Batch Upload & Scan Card */}
            <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-700 rounded-2xl overflow-hidden shadow-xl relative">
              <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -mr-12 -mt-12 blur-2xl"></div>
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-500/20 rounded-full -ml-8 -mb-8 blur-xl"></div>

              <div className="relative p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-indigo-200 text-[11px] font-bold uppercase tracking-widest mb-1">
                      Bulk Upload • PDF • ZIP • Folder • Drag & Drop
                    </p>
                    <h3 className="text-white text-2xl font-black leading-none">
                      {isExtracting
                        ? "Extracting Pages..."
                        : uploadedFiles.length === 0
                          ? "Upload Entire Class"
                          : `${uploadedFiles.length} Sheet${uploadedFiles.length > 1 ? "s" : ""} Loaded`}
                    </h3>
                    <p className="text-indigo-200 text-xs mt-1.5">
                      {isExtracting
                        ? extractStatus
                        : uploadedFiles.length === 0
                          ? "Select 40–60 photos, 1 multi-page scanner PDF, a ZIP file, or a folder"
                          : `Ready for fast 3x parallel scanning • Click Clear to start over`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {uploadedFiles.length > 0 && !isProcessing && !isExtracting && (
                      <button
                        onClick={clearQueue}
                        className="bg-white/15 hover:bg-red-500/80 text-white px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors border border-white/20"
                        title="Clear loaded sheets"
                      >
                        <Trash2 size={12} /> Clear
                      </button>
                    )}
                    <Zap className="text-indigo-300 w-7 h-7 shrink-0" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4">
                  <label className={`bg-white/15 hover:bg-white/25 border border-white/20 text-white py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${isProcessing || isExtracting ? "opacity-50 pointer-events-none" : "cursor-pointer"}`}>
                    <Upload size={14} /> Images / PDF / ZIP
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*,.pdf,application/pdf,.zip,application/zip"
                      className="hidden"
                      onChange={(e) => ingestSelectedFiles(e.target.files, uploadedFiles.length > 0)}
                    />
                  </label>

                  <label className={`bg-white/15 hover:bg-white/25 border border-white/20 text-white py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${isProcessing || isExtracting ? "opacity-50 pointer-events-none" : "cursor-pointer"}`}>
                    <FolderOpen size={14} /> Upload Folder
                    <input
                      ref={folderInputRef}
                      type="file"
                      multiple
                      className="hidden"
                      {...({ webkitdirectory: "", directory: "" } as any)}
                      onChange={(e) => ingestSelectedFiles(e.target.files, uploadedFiles.length > 0)}
                    />
                  </label>

                  {isProcessing ? (
                    <button
                      onClick={() => { cancelScanRef.current = true; }}
                      className="bg-red-500 hover:bg-red-600 text-white py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-lg"
                    >
                      <XCircle size={14} /> Stop Scan
                    </button>
                  ) : (
                    <button
                      onClick={processImages}
                      disabled={isExtracting || uploadedFiles.length === 0}
                      className="bg-white text-indigo-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-lg"
                    >
                      <Scan size={14} /> Start Scanner ({uploadedFiles.length})
                    </button>
                  )}
                </div>

                {(isProcessing || isExtracting) && (
                  <div className="mt-3.5">
                    <div className="flex justify-between text-white/80 text-xs mb-1">
                      <span>
                        {isExtracting
                          ? extractStatus
                          : `Scanning ${completedCount} of ${uploadedFiles.length} sheets${failedCount > 0 ? ` (${failedCount} failed)` : ""}...`}
                      </span>
                      <span>{isExtracting ? "..." : `${progress}%`}</span>
                    </div>
                    <div className="bg-white/20 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-2 rounded-full transition-all duration-300 ${isExtracting ? "bg-amber-300 animate-pulse w-2/3" : "bg-emerald-300"}`}
                        style={isExtracting ? undefined : { width: `${progress}%` }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Results */}
            {processedResults.length > 0 && (
              <div className="bg-white dark:bg-[#16162a] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
                {/* Summary Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-gray-100 dark:divide-gray-800 border-b border-gray-100 dark:border-gray-800">
                  <div className="p-3.5 text-center">
                    <p className="text-xl font-black text-indigo-600">{processedResults.length}</p>
                    <p className="text-[11px] text-gray-500 font-medium">Sheets Scanned</p>
                  </div>
                  <div className="p-3.5 text-center">
                    <p className="text-xl font-black text-emerald-600">{matchedCount}</p>
                    <p className="text-[11px] text-gray-500 font-medium">DB Matched</p>
                  </div>
                  <div className="p-3.5 text-center">
                    <p className={`text-xl font-black ${unmatchedCount > 0 ? "text-amber-500" : "text-gray-400"}`}>{unmatchedCount}</p>
                    <p className="text-[11px] text-gray-500 font-medium">Need Match</p>
                  </div>
                  <div className="p-3.5 text-center">
                    <p className="text-xl font-black text-purple-600">{avgTotal}<span className="text-xs font-bold text-gray-400">/{maxTotalMarks}</span></p>
                    <p className="text-[11px] text-gray-500 font-medium">Avg Total ({totalCorrect}✓)</p>
                  </div>
                </div>

                {/* Unmatched Banner */}
                {unmatchedCount > 0 && (
                  <div className="px-4 py-2.5 bg-amber-50 dark:bg-amber-900/15 border-b border-amber-200 dark:border-amber-800/40 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 text-xs font-bold">
                      <AlertTriangle size={14} className="shrink-0" />
                      <span>
                        {unmatchedCount} sheet(s) could not be auto-matched — pick the student directly from the dropdown below before saving.
                      </span>
                    </div>
                    <button
                      onClick={() => setResultFilter((prev) => (prev === "UNMATCHED" ? "ALL" : "UNMATCHED"))}
                      className="text-[11px] font-black bg-amber-500 hover:bg-amber-600 text-white px-2.5 py-1 rounded-md transition-colors"
                    >
                      {resultFilter === "UNMATCHED" ? "Show All" : "Show Unmatched"}
                    </button>
                  </div>
                )}

                {/* Results Toolbar */}
                <div className="px-4 py-3 flex flex-wrap justify-between items-center gap-2 border-b border-gray-100 dark:border-gray-800">
                  <div className="flex items-center gap-2 flex-wrap">
                    <BarChart3 size={16} className="text-indigo-500" />
                    <span className="text-sm font-bold text-gray-700 dark:text-gray-200">Scan Results</span>
                    <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-0.5 ml-1">
                      {(["ALL", "MATCHED", "UNMATCHED"] as const).map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setResultFilter(tab)}
                          className={`px-2 py-0.5 text-[10px] font-black rounded-md transition-colors ${resultFilter === tab ? "bg-white dark:bg-gray-700 text-indigo-600 dark:text-indigo-300 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                        >
                          {tab === "ALL" ? `All (${processedResults.length})` : tab === "MATCHED" ? `Matched (${matchedCount})` : `Fix (${unmatchedCount})`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={clearQueue}
                      className="text-xs text-gray-400 hover:text-red-500 flex items-center gap-1 transition-colors px-2 py-1"
                    >
                      <RefreshCw size={12} /> Reset
                    </button>
                    <button
                      onClick={handleSaveAll}
                      disabled={matchedCount === 0}
                      className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs px-4 py-1.5 rounded-lg font-bold transition-colors flex items-center gap-1.5 shadow-sm"
                    >
                      <Save size={12} /> Save All ({matchedCount})
                    </button>
                  </div>
                </div>

                {/* Results Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-800/50 text-[11px] text-gray-500 dark:text-gray-400 font-bold uppercase">
                        <th className="px-3 py-2.5 text-center w-10">#</th>
                        <th className="px-3 py-2.5 text-left">Student Info / Manual Match</th>
                        {activeTemplate.subjects.map((sub) => (
                          <th key={sub.key} className={`px-2 py-2.5 text-center ${sub.colorClass}`}>{sub.shortLabel}</th>
                        ))}
                        <th className="px-2.5 py-2.5 text-center text-purple-600 font-black">Total</th>
                        <th className="px-3 py-2.5 text-center">C/W</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {filteredResults.map((res) => {
                        const isSelected = selectedResultIdx === res.fileIndex;
                        const isDuplicate = Boolean(res.real_student_id && duplicateStudentIds.has(res.real_student_id));
                        const showDropdown = !res.error && (!res.real_student_id || editingRowIndex === res.fileIndex);

                        return (
                          <tr
                            key={res.fileIndex}
                            onClick={() => {
                              if (res.previewUrl) setCurrentPreview(res.previewUrl);
                              setSelectedResultIdx(res.fileIndex);
                            }}
                            className={`cursor-pointer transition-colors ${isSelected ? "bg-indigo-50/70 dark:bg-indigo-900/20" : "hover:bg-gray-50 dark:hover:bg-gray-800/30"} ${!res.real_student_id && !res.error ? "bg-amber-50/40 dark:bg-amber-900/5" : ""}`}
                          >
                            <td className="px-3 py-2.5 text-center text-[11px] font-bold text-gray-400">
                              {res.fileIndex + 1}
                            </td>
                            <td className="px-3 py-2.5 min-w-[210px]">
                              {res.error ? (
                                <div>
                                  <p className="text-xs font-bold text-red-600 flex items-center gap-1">
                                    <XCircle size={12} /> {res.fileName}
                                  </p>
                                  <p className="text-[10px] text-red-400 truncate max-w-[220px]">{res.error}</p>
                                </div>
                              ) : showDropdown ? (
                                <div onClick={(e) => e.stopPropagation()} className="space-y-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wide">
                                      Detected ID: {res.student_id}
                                    </span>
                                    {res.real_student_id && (
                                      <button
                                        onClick={() => setEditingRowIndex(null)}
                                        className="text-[10px] text-gray-400 hover:text-gray-600 font-bold"
                                      >
                                        Done
                                      </button>
                                    )}
                                  </div>
                                  <select
                                    value={res.real_student_id || ""}
                                    onChange={(e) => handleManualAssignStudent(res.fileIndex, e.target.value)}
                                    className="w-full max-w-[240px] bg-white dark:bg-gray-800 border border-amber-300 dark:border-amber-700 rounded-lg px-2 py-1 text-xs font-semibold text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-amber-400 outline-none"
                                  >
                                    <option value="">
                                      {classStudents.length === 0 ? "Select Target Class above..." : "Pick Student Manually..."}
                                    </option>
                                    {classStudents.map((s) => (
                                      <option key={s.id} value={s.id}>
                                        {s.name} ({s.rollNo})
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-bold text-gray-800 dark:text-gray-200 text-xs truncate max-w-[175px] flex items-center gap-1">
                                      <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
                                      <span className="truncate">{res.student_name}</span>
                                    </p>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                      <span className="text-indigo-500 text-[10px] font-bold">{res.student_id}</span>
                                      {isDuplicate && (
                                        <span className="text-[9px] font-black bg-red-100 text-red-600 px-1.5 py-0.5 rounded">
                                          DUPLICATE
                                        </span>
                                      )}
                                      {res.ambiguous_count ? (
                                        <span className="text-[9px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">
                                          {res.ambiguous_count} Check
                                        </span>
                                      ) : null}
                                    </div>
                                  </div>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingRowIndex(res.fileIndex);
                                    }}
                                    className="p-1 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded transition-colors shrink-0"
                                    title="Change matched student"
                                  >
                                    <Edit3 size={12} />
                                  </button>
                                </div>
                              )}
                            </td>
                            {activeTemplate.subjects.map((sub) => (
                              <td key={sub.key} className={`px-2 py-2.5 text-center font-bold text-xs ${sub.colorClass}`}>
                                {res.error ? "-" : res[sub.key]}
                              </td>
                            ))}
                            <td className="px-2.5 py-2.5 text-center">
                              {res.error ? (
                                <span className="text-xs text-gray-400">-</span>
                              ) : (
                                <span className="font-black text-purple-700 dark:text-purple-400 text-sm">{res.total}</span>
                              )}
                            </td>
                            <td
                              className="px-3 py-2.5 text-center whitespace-nowrap"
                              onClick={(e) => {
                                if (!res.error) {
                                  e.stopPropagation();
                                  setInspectingResult(res);
                                }
                              }}
                              title={`Click to compare Q1-Q${activeTemplate.totalQuestions} Detected vs Answer Key`}
                            >
                              {res.error ? (
                                <span className="text-[10px] font-bold text-red-500">ERR</span>
                              ) : (
                                <button className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors cursor-pointer">
                                  <span className="text-emerald-600 font-bold text-xs">{res.correct}✓</span>
                                  <span className="text-gray-400 text-xs">/</span>
                                  <span className="text-red-500 font-bold text-xs">{res.wrong}✗</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="h-4"></div>
          </div>
        </div>
      </div>

      <ManageAnswerKeyModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        examId={selectedExamId}
        classId={selectedClassId}
        templateType={templateType}
      />

      {/* Full-Resolution Zoom Preview Modal */}
      {zoomedPreview && (
        <div
          className="fixed inset-0 z-[140] bg-black/85 backdrop-blur-sm flex flex-col p-3 sm:p-5"
          onClick={() => setZoomedPreview(null)}
        >
          <div className="flex items-center justify-between text-white mb-3 shrink-0" onClick={(e) => e.stopPropagation()}>
            <span className="text-sm font-black">Full-Resolution OMR Proof Inspection</span>
            <button
              onClick={() => setZoomedPreview(null)}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
          <div
            className="flex-1 overflow-auto flex items-start justify-center rounded-xl bg-gray-950/60 p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={zoomedPreview}
              alt="Zoomed OMR Sheet"
              className="w-[1000px] max-w-none h-auto rounded-lg shadow-2xl"
            />
          </div>
        </div>
      )}

      {/* Dynamic Q1-Q75 / Q1-Q125 Detected Answer vs Master Answer Key Inspector Modal */}
      {inspectingResult && (
        <div
          className="fixed inset-0 z-[140] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={() => setInspectingResult(null)}
        >
          <div
            className="bg-white dark:bg-[#16162a] w-full max-w-5xl max-h-[88vh] rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-black text-gray-900 dark:text-white">
                  {inspectingResult.student_name} ({inspectingResult.student_id}) — Q1–Q{activeTemplate.totalQuestions} Check
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {activeTemplate.subjects.map((sub) => `${sub.shortLabel}: ${inspectingResult[sub.key]}`).join(" • ")} • Total: {inspectingResult.total}/{maxTotalMarks} ({inspectingResult.correct}✓ / {inspectingResult.wrong}✗)
                </p>
              </div>
              <button
                onClick={() => setInspectingResult(null)}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-4">
              {activeTemplate.subjects.map((sub) => (
                <div key={sub.key}>
                  <div className="flex items-center justify-between mb-2 pb-1 border-b border-gray-100 dark:border-gray-800">
                    <span className={`text-xs font-black uppercase tracking-wider ${sub.colorClass}`}>
                      {sub.canonicalName} (Q{sub.start}–Q{sub.start + sub.count - 1})
                    </span>
                    <span className="text-xs font-black text-gray-700 dark:text-gray-300">
                      {inspectingResult[sub.key]} / {subjectMaxMarks}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {Array.from({ length: sub.count }).map((_, i) => {
                      const q = sub.start + i;
                      const sheetNo = String(i + 1).padStart(2, "0");
                      const det = String(inspectingResult.answers?.[String(q)] || "-").toUpperCase();
                      const key = String(answerKey[q] || "-").toUpperCase();
                      const isMatch = det !== "-" && det !== "MULTIPLE" && det === key;
                      const isBlank = det === "-";
                      const isAmbig = inspectingResult.ambiguous_questions?.includes(q);
                      const cardCls = isMatch
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : isBlank
                          ? "bg-gray-50 border-gray-200 text-gray-600"
                          : isAmbig
                            ? "bg-amber-50 border-amber-300 text-amber-800"
                            : "bg-red-50 border-red-200 text-red-700";

                      return (
                        <div key={q} className={`rounded-lg border px-2.5 py-1.5 text-xs ${cardCls}`}>
                          <div className="flex items-center justify-between font-black">
                            <span>{isBoardTemplate ? `${sheetNo} (Q${q})` : `Q${q}`}</span>
                            <span>{isMatch ? "✓" : isBlank ? "–" : "✗"}</span>
                          </div>
                          <div className="text-[10px] font-bold mt-0.5 flex items-center justify-between">
                            <span>S: {det}</span>
                            <span>K: {key}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
