import React, { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { getSchoolBranding } from "../../config/branding";
import { getPhotoUrl } from "../../utils/photo";
import { PageHeader } from "../../components/UI/PageHeader";
import { LoadingSpinner } from "../../components/UI/LoadingSpinner";
import { useAuth } from "../../hooks/useAuth";
import { sortClasses } from "../../utils/sortClasses";
import {
  Plus,
  Trash2,
  Edit3,
  Calendar,
  User,
  Users,
  Layers,
  BarChart3,
  Clock,
  Settings,
  Save,
  X,
  Wand2,
  RefreshCw,
  Printer,
  Copy,
  Download,
  AlertTriangle,
  CheckCircle,
  Building,
  Search,
  ShieldCheck,
  Coffee,
  Utensils,
  Bookmark,
  Eye,
  RotateCcw,
} from "lucide-react";
import toast from "react-hot-toast";

/* ─── Types ─── */
interface PeriodConfig {
  id?: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  label: string;
  isBreak: boolean;
}

interface SlotData {
  id: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  day: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  room: string | null;
  isSubstitute?: boolean;
  subject?: { name: string; code?: string };
  teacher?: { id: string; user: { name: string }; employeeId?: string };
  class?: { id?: string; name: string; section: string };
}

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const CATEGORIES = ["PRIMARY", "HIGHER"] as const;

/* ─── Subject color & abbreviation helpers ─── */
const SUBJECT_COLORS = [
  { bg: "#FEF2F2", text: "#991B1B", border: "#FECACA" },
  { bg: "#EFF6FF", text: "#1E40AF", border: "#BFDBFE" },
  { bg: "#ECFDF5", text: "#065F46", border: "#A7F3D0" },
  { bg: "#FFFBEB", text: "#92400E", border: "#FDE68A" },
  { bg: "#F5F3FF", text: "#5B21B6", border: "#DDD6FE" },
  { bg: "#FDF2F8", text: "#9D174D", border: "#FBCFE8" },
  { bg: "#ECFEFF", text: "#155E75", border: "#A5F3FC" },
];

const SUBJECT_COLORS_MAPPING: Record<string, { bg: string; text: string; border: string }> = {
  mathematics: { bg: "#DCFCE7", text: "#166534", border: "#86EFAC" },
  maths: { bg: "#DCFCE7", text: "#166534", border: "#86EFAC" },
  math: { bg: "#DCFCE7", text: "#166534", border: "#86EFAC" },
  science: { bg: "#CCFBF1", text: "#115E59", border: "#5EEAD4" },
  "general science": { bg: "#CCFBF1", text: "#115E59", border: "#5EEAD4" },
  "physical science": { bg: "#E0F2FE", text: "#075985", border: "#7DD3FC" },
  "biological science": { bg: "#ECFDF5", text: "#065F46", border: "#6EE7B7" },
  physics: { bg: "#E0F2FE", text: "#075985", border: "#7DD3FC" },
  chemistry: { bg: "#F3E8FF", text: "#6B21A8", border: "#D8B4FE" },
  biology: { bg: "#ECFDF5", text: "#065F46", border: "#6EE7B7" },
  evs: { bg: "#DCFCE7", text: "#166534", border: "#86EFAC" },
  english: { bg: "#FCE7F3", text: "#9D174D", border: "#F9A8D4" },
  hindi: { bg: "#FFE4E6", text: "#9F1239", border: "#FDA4AF" },
  telugu: { bg: "#FFEDD5", text: "#9A3412", border: "#FDBA74" },
  "physical education": { bg: "#FEF3C7", text: "#92400E", border: "#FCD34D" },
  pt: { bg: "#FEF3C7", text: "#92400E", border: "#FCD34D" },
  sports: { bg: "#FEF3C7", text: "#92400E", border: "#FCD34D" },
  history: { bg: "#E0E7FF", text: "#3730A3", border: "#A5B4FC" },
  social: { bg: "#E0E7FF", text: "#3730A3", border: "#A5B4FC" },
  "social studies": { bg: "#E0E7FF", text: "#3730A3", border: "#A5B4FC" },
  computer: { bg: "#ECFEFF", text: "#155E75", border: "#67E8F9" },
  "general knowledge": { bg: "#FEF9C3", text: "#854D0E", border: "#FDE047" },
  gk: { bg: "#FEF9C3", text: "#854D0E", border: "#FDE047" },
  art: { bg: "#F5F3FF", text: "#5B21B6", border: "#C4B5FD" },
  "art & craft": { bg: "#F5F3FF", text: "#5B21B6", border: "#C4B5FD" },
};

const getColor = (name: string) => {
  const normalized = (name || "").toLowerCase().trim();
  if (SUBJECT_COLORS_MAPPING[normalized]) return SUBJECT_COLORS_MAPPING[normalized];
  let h = 0;
  for (let i = 0; i < normalized.length; i++) h = normalized.charCodeAt(i) + ((h << 5) - h);
  return SUBJECT_COLORS[Math.abs(h) % SUBJECT_COLORS.length];
};

const abbreviateSubject = (name: string) => {
  if (!name) return "";
  if (name.length <= 5) return name;
  const words = name.trim().split(/\s+/);
  if (words.length > 1) return words.map((w) => w[0]).join("").toUpperCase();
  return name.substring(0, 4) + ".";
};

const PRINT_SUBJECT_SHORT_MAP: Record<string, string> = {
  telugu: "Tel",
  hindi: "Hin",
  sanskrit: "San",
  english: "Eng",
  mathematics: "Mat",
  maths: "Mat",
  math: "Mat",
  evs: "EVS",
  "environmental studies": "EVS",
  science: "Sci",
  "general science": "Sci",
  "physical science": "Phy",
  physics: "Phy",
  chemistry: "Che",
  biology: "Bio",
  "biological science": "Bio",
  social: "Soc",
  "social studies": "Soc",
  history: "His",
  geography: "Geo",
  civics: "Civ",
  economics: "Eco",
  computer: "Comp",
  "computer science": "CS",
  "general knowledge": "GK",
  gk: "GK",
  "moral science": "Mor",
  "moral values": "Mor",
  art: "Art",
  "art & craft": "Art",
  drawing: "Drw",
  music: "Mus",
  "physical education": "PE",
  pt: "PT",
  sports: "PT",
};

const formatShortSubjectForPrint = (rawName: string): string => {
  const clean = (rawName || "").trim();
  if (!clean) return "Sub";
  const key = clean.toLowerCase();
  if (PRINT_SUBJECT_SHORT_MAP[key]) return PRINT_SUBJECT_SHORT_MAP[key];
  if (clean.length <= 4) return clean;
  const firstWord = clean.split(/\s+/)[0];
  const abbr = firstWord.slice(0, 3);
  return abbr.charAt(0).toUpperCase() + abbr.slice(1).toLowerCase();
};

/* Properly classifies NUR, LKG, UKG, PP1, PP2, 1st-5th as PRIMARY and 6th-10th+ as HIGHER */
const resolveClassCategory = (className?: string): "PRIMARY" | "HIGHER" => {
  const n = (className || "").toLowerCase().trim();
  if (!n) return "PRIMARY";
  if (
    n.includes("nur") ||
    n.includes("lkg") ||
    n.includes("ukg") ||
    n.includes("pp") ||
    n.includes("pre") ||
    n.includes("kg")
  ) {
    return "PRIMARY";
  }
  const num = parseInt(n.replace(/\D/g, ""), 10);
  if (!isNaN(num) && num <= 5) return "PRIMARY";
  return "HIGHER";
};

const calcDurationMins = (start: string, end: string): number | null => {
  if (!start || !end || !start.includes(":") || !end.includes(":")) return null;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if ([sh, sm, eh, em].some(isNaN)) return null;
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff : null;
};

const escapeHtml = (val: unknown): string =>
  String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const TimetablePage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";
  const isTeacher = user?.role === "TEACHER";
  const isStudent = user?.role === "STUDENT";

  const [activeTab, setActiveTab] = useState<"class" | "teacher" | "workload" | "settings" | "templates">(
    isTeacher ? "teacher" : "class"
  );
  const [activeCategory, setActiveCategory] = useState<"PRIMARY" | "HIGHER">("PRIMARY");
  const [selectedDayMobile, setSelectedDayMobile] = useState("Monday");

  // Core data
  const [classes, setClasses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedTeacherId, setSelectedTeacherId] = useState("");

  // Configs
  const [configs, setConfigs] = useState<Record<string, PeriodConfig[]>>({
    PRIMARY: [],
    HIGHER: [],
  });

  // Timetable data
  const [classTimetable, setClassTimetable] = useState<Record<string, SlotData[]>>({});
  const [teacherTimetable, setTeacherTimetable] = useState<Record<string, SlotData[]>>({});
  const [allSlots, setAllSlots] = useState<SlotData[]>([]);
  const [loading, setLoading] = useState(false);

  // Assign / Edit Slot Modal
  const [showModal, setShowModal] = useState(false);
  const [editingSlot, setEditingSlot] = useState<SlotData | null>(null);
  const [modalDay, setModalDay] = useState("Monday");
  const [modalPeriod, setModalPeriod] = useState(1);
  const [modalClassId, setModalClassId] = useState("");
  const [modalSubjectId, setModalSubjectId] = useState("");
  const [modalTeacherId, setModalTeacherId] = useState("");
  const [modalRoom, setModalRoom] = useState("");

  // Settings edit state
  const [editPeriods, setEditPeriods] = useState<PeriodConfig[]>([]);
  const [settingsCategory, setSettingsCategory] = useState<"PRIMARY" | "HIGHER">("PRIMARY");

  // Auto Generate Modal
  const [generating, setGenerating] = useState(false);
  const [showAutoModal, setShowAutoModal] = useState(false);
  const [clearExisting, setClearExisting] = useState(true);

  // Clash Validation Modal
  const [showValidateModal, setShowValidateModal] = useState(false);
  const [validating, setValidating] = useState(false);
  const [serverClashes, setServerClashes] = useState<any[]>([]);

  // Duplicate Timetable Modal
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [dupMode, setDupMode] = useState<"class" | "day">("class");
  const [dupTargetClassId, setDupTargetClassId] = useState("");
  const [dupSourceDay, setDupSourceDay] = useState("Monday");
  const [dupTargetDay, setDupTargetDay] = useState("Tuesday");
  const [duplicating, setDuplicating] = useState(false);

  // Free Teachers Finder Modal
  const [showFreeTeachersModal, setShowFreeTeachersModal] = useState(false);
  const [finderDay, setFinderDay] = useState("Monday");
  const [finderPeriod, setFinderPeriod] = useState<number>(1);
  const [finderSearch, setFinderSearch] = useState("");

  // Workload Matrix Filters
  const [workloadSearch, setWorkloadSearch] = useState("");
  const [workloadFilter, setWorkloadFilter] = useState<"ALL" | "OVERLOADED" | "OPTIMAL" | "UNDERLOADED">("ALL");

  // Timetable Templates State
  const [templates, setTemplates] = useState<any[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [templateSearch, setTemplateSearch] = useState("");
  const [templateScopeFilter, setTemplateScopeFilter] = useState<"ALL" | "SCHOOL" | "CLASS">("ALL");

  const [showSaveTemplateModal, setShowSaveTemplateModal] = useState(false);
  const [tplName, setTplName] = useState("");
  const [tplTag, setTplTag] = useState("Regular");
  const [tplScope, setTplScope] = useState<"SCHOOL" | "CLASS">("SCHOOL");
  const [tplDesc, setTplDesc] = useState("");
  const [savingTemplate, setSavingTemplate] = useState(false);

  const [applyTargetTpl, setApplyTargetTpl] = useState<any | null>(null);
  const [applyTargetClassId, setApplyTargetClassId] = useState("");
  const [applyPeriodConfig, setApplyPeriodConfig] = useState(true);
  const [autoBackupBeforeApply, setAutoBackupBeforeApply] = useState(true);
  const [applyingTemplate, setApplyingTemplate] = useState(false);

  const [previewTpl, setPreviewTpl] = useState<any | null>(null);
  const [previewClassId, setPreviewClassId] = useState("");

  /* ─── Default period templates ─── */
  const defaultPeriods = (cat: string): PeriodConfig[] => {
    if (cat === "PRIMARY") {
      return [
        { periodNumber: 1, startTime: "09:00", endTime: "09:40", label: "Period 1", isBreak: false },
        { periodNumber: 2, startTime: "09:40", endTime: "10:20", label: "Period 2", isBreak: false },
        { periodNumber: 3, startTime: "10:20", endTime: "10:35", label: "Break", isBreak: true },
        { periodNumber: 4, startTime: "10:35", endTime: "11:15", label: "Period 3", isBreak: false },
        { periodNumber: 5, startTime: "11:15", endTime: "11:55", label: "Period 4", isBreak: false },
        { periodNumber: 6, startTime: "11:55", endTime: "12:30", label: "Lunch", isBreak: true },
        { periodNumber: 7, startTime: "12:30", endTime: "13:10", label: "Period 5", isBreak: false },
        { periodNumber: 8, startTime: "13:10", endTime: "13:50", label: "Period 6", isBreak: false },
      ];
    }
    return [
      { periodNumber: 1, startTime: "09:00", endTime: "09:45", label: "Period 1", isBreak: false },
      { periodNumber: 2, startTime: "09:45", endTime: "10:30", label: "Period 2", isBreak: false },
      { periodNumber: 3, startTime: "10:30", endTime: "10:45", label: "Break", isBreak: true },
      { periodNumber: 4, startTime: "10:45", endTime: "11:30", label: "Period 3", isBreak: false },
      { periodNumber: 5, startTime: "11:30", endTime: "12:15", label: "Period 4", isBreak: false },
      { periodNumber: 6, startTime: "12:15", endTime: "13:00", label: "Lunch", isBreak: true },
      { periodNumber: 7, startTime: "13:00", endTime: "13:45", label: "Period 5", isBreak: false },
      { periodNumber: 8, startTime: "13:45", endTime: "14:30", label: "Period 6", isBreak: false },
      { periodNumber: 9, startTime: "14:30", endTime: "15:15", label: "Period 7", isBreak: false },
      { periodNumber: 10, startTime: "15:15", endTime: "16:00", label: "Period 8", isBreak: false },
    ];
  };

  /* ─── Fetch helpers ─── */
  const fetchBaseData = async () => {
    try {
      const [cRes, tRes]: any = await Promise.all([
        api.get("/api/classes?limit=5000"),
        isTeacher ? Promise.resolve({ data: [] }) : api.get("/api/teachers?limit=5000"),
      ]);
      const rawClasses = Array.isArray(cRes) ? cRes : cRes?.data?.data || cRes?.data || [];
      const cl = sortClasses(rawClasses);
      const rawTeachers = Array.isArray(tRes) ? tRes : tRes?.data?.data || tRes?.data || [];
      const tl = [...rawTeachers].sort((a: any, b: any) =>
        (a.user?.name || "").localeCompare(b.user?.name || "")
      );

      setClasses(cl);
      setTeachers(tl);

      if (cl.length) {
        const studentClassId = isStudent ? (user as any)?.student?.classId : "";
        const initialClass = studentClassId && cl.some((c: any) => c.id === studentClassId) ? studentClassId : cl[0].id;
        setSelectedClassId(initialClass);
        setModalClassId(initialClass);
        if (cl.length > 1) setDupTargetClassId(cl[1].id);
      }
      if (isTeacher && user?.teacher?.id) {
        setSelectedTeacherId(user.teacher.id);
        setModalTeacherId(user.teacher.id);
      } else if (tl.length) {
        setSelectedTeacherId(tl[0].id);
        setModalTeacherId(tl[0].id);
      }
    } catch {
      /* ignore */
    }
  };

  const fetchConfigs = async () => {
    try {
      const res: any = await api.get("/api/timetable/config");
      const all: PeriodConfig[] = Array.isArray(res) ? res : res?.data || [];
      const grouped: Record<string, PeriodConfig[]> = {
        PRIMARY: [],
        HIGHER: [],
      };
      all.forEach((c: any) => {
        if (!grouped[c.category]) grouped[c.category] = [];
        grouped[c.category].push(c);
      });
      Object.keys(grouped).forEach((k) =>
        grouped[k].sort((a, b) => a.periodNumber - b.periodNumber)
      );
      setConfigs(grouped);
    } catch {
      /* ignore */
    }
  };

  const fetchClassSchedule = async () => {
    if (!selectedClassId) return;
    setLoading(true);
    try {
      const [tRes, sRes]: any = await Promise.all([
        api.get(`/api/timetable/class?classId=${selectedClassId}`),
        api.get(`/api/classes/${selectedClassId}/subjects`),
      ]);
      setClassTimetable(tRes?.data || tRes || {});
      setSubjects(Array.isArray(sRes) ? sRes : sRes?.data || []);
    } catch {
      toast.error("Failed to load schedule");
    } finally {
      setLoading(false);
    }
  };

  const fetchTeacherSchedule = async () => {
    if (!selectedTeacherId && !isTeacher) return;
    setLoading(true);
    try {
      const endpoint = isTeacher
        ? "/api/timetable/teacher"
        : `/api/timetable/teacher/${selectedTeacherId}`;
      const res: any = await api.get(endpoint);
      setTeacherTimetable(res?.data || res || {});
    } catch {
      toast.error("Failed to load teacher schedule");
    } finally {
      setLoading(false);
    }
  };

  const loadAllSlots = async (classList = classes) => {
    if (!classList.length) return;
    try {
      const responses = await Promise.all(
        classList.map((c) => api.get(`/api/timetable/class?classId=${c.id}`))
      );
      const all: SlotData[] = [];
      responses.forEach((r: any, idx: number) => {
        const clsObj = classList[idx];
        const byDay = r?.data || r || {};
        Object.values(byDay).forEach((slots: any) => {
          if (Array.isArray(slots)) {
            slots.forEach((s) => {
              all.push({
                ...s,
                class: s.class || { id: clsObj.id, name: clsObj.name, section: clsObj.section },
              });
            });
          }
        });
      });
      setAllSlots(all);
    } catch {
      /* ignore */
    }
  };

  /* ─── Effects ─── */
  useEffect(() => {
    fetchBaseData();
    fetchConfigs();
  }, []);

  const fetchTemplates = async () => {
    if (!isAdmin) return;
    setLoadingTemplates(true);
    try {
      const res: any = await api.get("/api/timetable/templates");
      const list = Array.isArray(res) ? res : res?.data || [];
      setTemplates(Array.isArray(list) ? list : []);
    } catch {
      /* ignore if empty */
    } finally {
      setLoadingTemplates(false);
    }
  };

  useEffect(() => {
    if (isAdmin) fetchTemplates();
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin && classes.length) loadAllSlots(classes);
  }, [isAdmin, classes]);

  useEffect(() => {
    if (isTeacher) {
      if (user?.teacher?.id) {
        setSelectedTeacherId(user.teacher.id);
        setModalTeacherId(user.teacher.id);
      }
      fetchTeacherSchedule();
    }
  }, [user, isTeacher]);

  useEffect(() => {
    if (selectedClassId) fetchClassSchedule();
  }, [selectedClassId]);

  useEffect(() => {
    if (selectedTeacherId && !isTeacher) fetchTeacherSchedule();
  }, [selectedTeacherId]);

  useEffect(() => {
    if (activeTab === "workload" && classes.length) loadAllSlots(classes);
  }, [activeTab, classes]);

  useEffect(() => {
    if (activeTab === "settings") {
      setEditPeriods(
        configs[settingsCategory]?.length
          ? configs[settingsCategory].map((p) => ({ ...p }))
          : defaultPeriods(settingsCategory)
      );
    }
  }, [activeTab, settingsCategory, configs]);

  useEffect(() => {
    if (modalClassId) {
      api
        .get(`/api/classes/${modalClassId}/subjects`)
        .then((r: any) => setSubjects(Array.isArray(r) ? r : r?.data || []))
        .catch(() => {});
    }
  }, [modalClassId]);

  /* ─── Category & Periods Resolution ─── */
  const getClassCategory = (targetClassId = selectedClassId): "PRIMARY" | "HIGHER" => {
    const cls = classes.find((c) => c.id === targetClassId);
    if (!cls) return activeCategory;
    return resolveClassCategory(cls.name);
  };

  const getPeriodsForCategory = (cat: "PRIMARY" | "HIGHER"): PeriodConfig[] => {
    if (configs[cat]?.length) return configs[cat];
    return defaultPeriods(cat);
  };

  const currentPeriods = (): PeriodConfig[] => {
    const cat = activeTab === "class" ? getClassCategory() : activeCategory;
    return getPeriodsForCategory(cat);
  };

  const modalPeriodsList = useMemo(() => {
    const cat = getClassCategory(modalClassId || selectedClassId);
    return getPeriodsForCategory(cat).filter((p) => !p.isBreak);
  }, [modalClassId, selectedClassId, configs, classes]);

  /* ─── Accurate ERP Stats & Conflicts ─── */
  const conflictSlotKeys = useMemo(() => {
    const counts = new Map<string, number>();
    allSlots.forEach((s) => {
      if (!s.teacherId) return;
      const key = `${s.teacherId}_${s.day}_${s.periodNumber}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return counts;
  }, [allSlots]);

  const isConflicting = (slot: SlotData) => {
    if (!slot.teacherId || !allSlots.length) return false;
    return (conflictSlotKeys.get(`${slot.teacherId}_${slot.day}_${slot.periodNumber}`) || 0) > 1;
  };

  const totalConflicts = useMemo(() => {
    let clashes = 0;
    conflictSlotKeys.forEach((val) => {
      if (val > 1) clashes += val;
    });
    return clashes;
  }, [conflictSlotKeys]);

  /* Busy teachers map for currently opened Assign Slot modal or Finder */
  const getBusyTeacherMap = (day: string, periodNumber: number, excludeSlotId?: string) => {
    const busy = new Map<string, string>();
    allSlots.forEach((s) => {
      if (s.id === excludeSlotId) return;
      if (s.day === day && s.periodNumber === periodNumber && s.teacherId) {
        const clsLabel = s.class ? `${s.class.name}-${s.class.section}` : "Another class";
        busy.set(s.teacherId, `${clsLabel} (${s.subject?.name || "Class"})`);
      }
    });
    return busy;
  };

  /* ─── Modal & Action Handlers ─── */
  const openSlotModal = (day: string, periodNumber?: number, existingSlot?: SlotData) => {
    if (!isAdmin) return;
    const cat = getClassCategory(existingSlot?.classId || selectedClassId);
    const validTeachingPeriods = getPeriodsForCategory(cat).filter((p) => !p.isBreak);
    const defaultPeriod = periodNumber || validTeachingPeriods[0]?.periodNumber || 1;

    setModalDay(day);
    setModalPeriod(defaultPeriod);
    if (existingSlot) {
      setEditingSlot(existingSlot);
      setModalClassId(existingSlot.classId);
      setModalSubjectId(existingSlot.subjectId);
      setModalTeacherId(existingSlot.teacherId);
      setModalRoom(existingSlot.room || "");
    } else {
      setEditingSlot(null);
      setModalClassId(selectedClassId);
      setModalSubjectId("");
      setModalTeacherId(teachers[0]?.id || "");
      const clsObj = classes.find((c) => c.id === selectedClassId);
      setModalRoom(clsObj ? `${clsObj.name}-${clsObj.section}` : "");
    }
    setShowModal(true);
  };

  const handleSlotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = getClassCategory(modalClassId);
    const period = getPeriodsForCategory(cat).find((p) => p.periodNumber === modalPeriod);
    const payload = {
      classId: modalClassId,
      subjectId: modalSubjectId,
      teacherId: modalTeacherId,
      day: modalDay,
      periodNumber: modalPeriod,
      startTime: period?.startTime || "",
      endTime: period?.endTime || "",
      room: modalRoom,
    };
    try {
      if (editingSlot) {
        await api.put(`/api/timetable/${editingSlot.id}`, payload);
        toast.success("Slot updated!");
      } else {
        await api.post("/api/timetable", payload);
        toast.success("Slot assigned!");
      }
      setShowModal(false);
      await Promise.all([
        fetchClassSchedule(),
        fetchTeacherSchedule(),
        isAdmin ? loadAllSlots(classes) : Promise.resolve(),
      ]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err.message || "Teacher or class conflict detected!");
    }
  };

  const handleDeleteSlot = async (id: string) => {
    if (!confirm("Delete this timetable slot?")) return;
    try {
      await api.delete(`/api/timetable/${id}`);
      toast.success("Slot deleted");
      await Promise.all([
        fetchClassSchedule(),
        fetchTeacherSchedule(),
        isAdmin ? loadAllSlots(classes) : Promise.resolve(),
      ]);
    } catch {
      toast.error("Failed to delete slot");
    }
  };

  /* ─── Validate Clashes Handler ─── */
  const handleValidateTimetable = async () => {
    setShowValidateModal(true);
    setValidating(true);
    try {
      const res: any = await api.get("/api/timetable/clashes");
      const list = Array.isArray(res) ? res : res?.data || [];
      setServerClashes(list);
      if (isAdmin) await loadAllSlots(classes);
    } catch {
      toast.error("Failed to run server clash validation");
    } finally {
      setValidating(false);
    }
  };

  /* ─── Duplicate Timetable Handler ─── */
  const handleDuplicateConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId) return;
    setDuplicating(true);
    let created = 0;
    let skipped = 0;

    try {
      if (dupMode === "day") {
        if (dupSourceDay === dupTargetDay) {
          toast.error("Source and target days must be different");
          setDuplicating(false);
          return;
        }
        const sourceSlots = classTimetable[dupSourceDay] || [];
        if (sourceSlots.length === 0) {
          toast.error(`No slots scheduled on ${dupSourceDay} to copy`);
          setDuplicating(false);
          return;
        }
        for (const s of sourceSlots) {
          try {
            await api.post("/api/timetable", {
              classId: selectedClassId,
              subjectId: s.subjectId,
              teacherId: s.teacherId,
              day: dupTargetDay,
              periodNumber: s.periodNumber,
              startTime: s.startTime,
              endTime: s.endTime,
              room: s.room || "",
            });
            created++;
          } catch {
            skipped++;
          }
        }
      } else {
        if (!dupTargetClassId || dupTargetClassId === selectedClassId) {
          toast.error("Select a different target class");
          setDuplicating(false);
          return;
        }
        const sourceAll = Object.values(classTimetable).flat();
        if (sourceAll.length === 0) {
          toast.error("Current class has no slots to copy");
          setDuplicating(false);
          return;
        }
        for (const s of sourceAll) {
          try {
            await api.post("/api/timetable", {
              classId: dupTargetClassId,
              subjectId: s.subjectId,
              teacherId: s.teacherId,
              day: s.day,
              periodNumber: s.periodNumber,
              startTime: s.startTime,
              endTime: s.endTime,
              room: s.room || "",
            });
            created++;
          } catch {
            skipped++;
          }
        }
      }

      toast.success(
        `Copied ${created} slots successfully${skipped > 0 ? ` (${skipped} skipped due to clashes/existing slots)` : ""}`
      );
      setShowDuplicateModal(false);
      await Promise.all([fetchClassSchedule(), loadAllSlots(classes)]);
    } catch {
      toast.error("Duplicate operation failed");
    } finally {
      setDuplicating(false);
    }
  };

  /* ─── CSV Export ─── */
  const handleExportCSV = () => {
    const periods = currentPeriods();
    const rows: string[][] = [];
    if (activeTab === "workload") {
      rows.push(["Teacher", "Employee ID", "Specialization", "Periods/Week", "Classes"]);
      teachers.forEach((t) => {
        const tSlots = allSlots.filter((s) => s.teacherId === t.id);
        const clsNames = [...new Set(tSlots.map((s) => `${s.class?.name}-${s.class?.section}`))].join(" | ");
        rows.push([t.user?.name || "", t.employeeId || "", t.specialization || "General", String(tSlots.length), clsNames]);
      });
    } else {
      const source = activeTab === "class" ? classTimetable : teacherTimetable;
      rows.push(["Day", ...periods.map((p) => `${p.label} (${p.startTime}-${p.endTime})`)]);
      DAYS.forEach((day) => {
        const line = [day];
        periods.forEach((p) => {
          if (p.isBreak) line.push(p.label);
          else {
            const slot = (source[day] || []).find((s) => s.periodNumber === p.periodNumber);
            if (!slot) line.push("-");
            else if (activeTab === "class") line.push(`${slot.subject?.name || ""} (${slot.teacher?.user?.name || ""})`);
            else line.push(`${slot.subject?.name || ""} (${slot.class?.name}-${slot.class?.section})`);
          }
        });
        rows.push(line);
      });
    }
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `timetable-${activeTab}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported!");
  };

  /* ─── Settings save ─── */
  const handleSaveSettings = async () => {
    try {
      await api.post("/api/timetable/config", {
        category: settingsCategory,
        periods: editPeriods.map((p, i) => ({ ...p, periodNumber: i + 1 })),
      });
      toast.success(`${settingsCategory} period config saved!`);
      fetchConfigs();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err.message || "Failed to save");
    }
  };

  const addPeriodRow = () => {
    const teachingCount = editPeriods.filter((p) => !p.isBreak).length;
    setEditPeriods([
      ...editPeriods,
      {
        periodNumber: editPeriods.length + 1,
        startTime: "",
        endTime: "",
        label: `Period ${teachingCount + 1}`,
        isBreak: false,
      },
    ]);
  };

  const removePeriodRow = (idx: number) => {
    setEditPeriods(editPeriods.filter((_, i) => i !== idx));
  };

  const updatePeriodRow = (idx: number, field: string, value: any) => {
    const copy = [...editPeriods];
    (copy[idx] as any)[field] = value;
    setEditPeriods(copy);
  };

  const handleAutoRenumberLabels = () => {
    let count = 1;
    setEditPeriods(
      editPeriods.map((p, idx) => ({
        ...p,
        periodNumber: idx + 1,
        label: p.isBreak ? p.label : `Period ${count++}`,
      }))
    );
    toast.success("Period numbers & labels cleaned in preview — click Save Config to apply");
  };

  /* ─── Auto Generate ─── */
  const handleAutoGenerate = async () => {
    setGenerating(true);
    try {
      const res: any = await api.post("/api/timetable/generate-auto", { clearExisting });
      const count = res.data?.count || res?.count || 0;
      toast.success(`Auto-generated ${count} timetable slots successfully!`);
      setShowAutoModal(false);
      await Promise.all([fetchClassSchedule(), fetchTeacherSchedule(), loadAllSlots(classes)]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err.message || "Auto-generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const selectedClassObj = classes.find((c) => c.id === selectedClassId);
  const selectedClassCategory = getClassCategory();
  const selectedClassLabel = selectedClassObj
    ? `${selectedClassObj.name}${selectedClassObj.section ? `-${selectedClassObj.section}` : ""}`
    : "All Classes";
  const selectedClassTeacherName = selectedClassObj?.classTeacher?.user?.name || "";
  const selectedTeacherObj = teachers.find((t) => t.id === selectedTeacherId);

  /* ─── Shared Pure-White A4 Landscape Print Engine ─── */
  const buildScheduleTableHtml = (
    periods: PeriodConfig[],
    sourceByDay: Record<string, any[]>,
    isClassMode: boolean
  ): string => {
    const thCols = periods
      .map(
        (p) => `
          <th class="${p.isBreak ? "break-th" : ""}">
            <div class="th-label">${escapeHtml(p.label)}</div>
            <div class="th-time">${escapeHtml(p.startTime)} – ${escapeHtml(p.endTime)}</div>
          </th>
        `
      )
      .join("");

    const bodyRows = DAYS.map((day, idx) => {
      const daySlots = sourceByDay[day] || [];
      const cells = periods
        .map((p) => {
          if (p.isBreak) {
            if (idx !== 0) return "";
            return `
              <td class="break-td" rowspan="${DAYS.length}">
                <div class="break-pill">${escapeHtml(p.label.toUpperCase())}</div>
              </td>
            `;
          }
          const slot = daySlots.find((s) => s.periodNumber === p.periodNumber);
          if (!slot) {
            return `<td class="slot-td empty-td"><div class="empty-dash">—</div></td>`;
          }
          const shortSubj = formatShortSubjectForPrint(slot.subject?.name || slot.subjectName || "Subject");
          const subLine = isClassMode
            ? slot.teacher?.user?.name || slot.teacherName || "Unassigned"
            : `${slot.class?.name || slot.className || ""}${(slot.class?.section || slot.classSection) ? `-${slot.class?.section || slot.classSection}` : ""}`;
          return `
            <td class="slot-td">
              <div class="slot-card">
                <div class="slot-subject">${escapeHtml(shortSubj)}</div>
                <div class="slot-meta">${escapeHtml(subLine)}</div>
              </div>
            </td>
          `;
        })
        .join("");

      return `
        <tr>
          <td class="day-td">
            <div class="day-name">${escapeHtml(day.toUpperCase())}</div>
          </td>
          ${cells}
        </tr>
      `;
    }).join("");

    return `
      <table class="tt-table">
        <thead>
          <tr>
            <th class="day-th">DAY \\ PERIOD</th>
            ${thCols}
          </tr>
        </thead>
        <tbody>
          ${bodyRows}
        </tbody>
      </table>
    `;
  };

  const openA4PrintWindow = (
    docTitle: string,
    sheetHeading: string,
    metaCardsHtml: string,
    tableHtml: string
  ) => {
    const branding = getSchoolBranding();
    const resolvedLogo = getPhotoUrl(branding.logoUrl || "");
    const absLogoUrl = resolvedLogo
      ? resolvedLogo.startsWith("http") || resolvedLogo.startsWith("data:")
        ? resolvedLogo
        : `${window.location.origin}${resolvedLogo.startsWith("/") ? "" : "/"}${resolvedLogo}`
      : "";

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    @page { size: A4 landscape; margin: 7mm 8mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%;
      height: 100%;
      font-family: "Inter", "Segoe UI", system-ui, -apple-system, sans-serif;
      color: #000000;
      background: #ffffff;
    }
    .sheet {
      width: 100%;
      height: 193mm;
      display: flex;
      flex-direction: column;
      border: 1.5px solid #000000;
      border-radius: 8px;
      padding: 8px 10px;
      background: #ffffff;
    }
    .header-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 6px;
      border-bottom: 2px solid #000000;
    }
    .brand-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .brand-logo {
      width: 40px; height: 40px; object-fit: contain;
      border-radius: 6px; border: 1px solid #000000; background: #ffffff; padding: 2px; flex-shrink: 0;
    }
    .brand-badge {
      width: 38px; height: 38px; border-radius: 8px; background: #ffffff; border: 1.5px solid #000000;
      color: #000000; font-weight: 900; font-size: 15px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .school-title {
      font-size: 18px; font-weight: 900; color: #000000; letter-spacing: 0.4px; text-transform: uppercase; line-height: 1.15;
    }
    .title-pill {
      background: #ffffff; color: #000000; border: 1.5px solid #000000;
      padding: 5px 14px; border-radius: 6px; font-size: 12.5px; font-weight: 900;
      letter-spacing: 0.5px; text-transform: uppercase; white-space: nowrap; flex-shrink: 0;
    }
    .meta-strip { display: flex; gap: 8px; margin: 6px 0; }
    .meta-chip {
      flex: 1; border: 1px solid #000000; background: #ffffff; border-radius: 6px;
      padding: 4px 9px; display: flex; flex-direction: column;
    }
    .meta-chip span { font-size: 7.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; color: #334155; }
    .meta-chip strong {
      font-size: 11px; font-weight: 900; color: #000000; margin-top: 1px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .table-wrap { flex: 1; display: flex; flex-direction: column; min-height: 0; }
    .tt-table {
      width: 100%; height: 100%; border-collapse: collapse; table-layout: fixed;
      border: 1.5px solid #000000; background: #ffffff;
    }
    .tt-table th {
      background: #ffffff; color: #000000; border: 1.2px solid #000000; padding: 6px 4px; text-align: center;
    }
    .tt-table th.day-th { width: 88px; font-size: 10px; font-weight: 900; letter-spacing: 0.4px; }
    .tt-table th.break-th { width: 46px; }
    .th-label { font-size: 10px; font-weight: 900; text-transform: uppercase; color: #000000; }
    .th-time { font-size: 8px; font-weight: 700; color: #1E293B; margin-top: 2px; }
    .tt-table td { background: #ffffff; border: 1.2px solid #000000; vertical-align: middle; padding: 3px; }
    .day-td { background: #ffffff; text-align: center; padding: 4px !important; }
    .day-name { font-size: 11px; font-weight: 900; color: #000000; letter-spacing: 0.3px; }
    .break-td { background: #ffffff; text-align: center; vertical-align: middle; padding: 4px !important; }
    .break-pill {
      font-size: 14px; font-weight: 900; color: #000000; letter-spacing: 4px;
      writing-mode: vertical-rl; transform: rotate(180deg); display: inline-block; margin: 0 auto;
    }
    .slot-card {
      background: #ffffff; padding: 3px 4px; height: 100%; min-height: 23mm;
      display: flex; flex-direction: column; justify-content: center; text-align: center;
    }
    .slot-subject { font-size: 18px; font-weight: 900; line-height: 1.1; letter-spacing: 0.2px; color: #000000; }
    .slot-meta { font-size: 9.5px; font-weight: 700; color: #111827; margin-top: 3px; line-height: 1.15; word-break: break-word; }
    .empty-dash { text-align: center; font-size: 12px; font-weight: 700; color: #94A3B8; }
    .workload-table { height: auto; table-layout: auto; }
    .workload-table td { padding: 5px 8px; font-size: 10px; }
    .workload-table .sub { font-size: 8.5px; color: #475569; }
  </style>
</head>
<body>
  <div class="sheet">
    <div>
      <div class="header-bar">
        <div class="brand-left">
          ${
            absLogoUrl
              ? `<img src="${escapeHtml(absLogoUrl)}" class="brand-logo" alt="Logo" />`
              : `<div class="brand-badge">${escapeHtml((branding.shortName || "JY").slice(0, 2).toUpperCase())}</div>`
          }
          <div class="school-title">${escapeHtml(branding.schoolName)}</div>
        </div>
        <div class="title-pill">${escapeHtml(sheetHeading)}</div>
      </div>
      <div class="meta-strip">${metaCardsHtml}</div>
    </div>
    <div class="table-wrap">${tableHtml}</div>
  </div>
</body>
</html>`;

    const existingFrame = document.getElementById("timetable-print-iframe");
    if (existingFrame) existingFrame.remove();

    const iframe = document.createElement("iframe");
    iframe.id = "timetable-print-iframe";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      toast.error("Unable to initialize print frame");
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();

    let triggered = false;
    const triggerPrint = () => {
      if (triggered) return;
      triggered = true;
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      }, 180);
    };

    const img = doc.querySelector("img");
    if (img && !img.complete) {
      img.addEventListener("load", triggerPrint, { once: true });
      img.addEventListener("error", triggerPrint, { once: true });
      setTimeout(triggerPrint, 700);
    } else {
      triggerPrint();
    }
  };

  const handlePrintTimetable = () => {
    if (activeTab === "settings" || activeTab === "templates") {
      toast.error("Select Class Timetable, Teacher Timetable, or click Print inside a Saved Template");
      return;
    }

    const branding = getSchoolBranding();
    const periods = currentPeriods();

    if (activeTab === "workload") {
      const printedOn = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      const metaCardsHtml = `
        <div class="meta-chip"><span>Total Faculty</span><strong>${teachers.length} Teachers</strong></div>
        <div class="meta-chip"><span>Scheduled Slots</span><strong>${allSlots.length} Periods / Wk</strong></div>
        <div class="meta-chip"><span>Date</span><strong>${escapeHtml(printedOn)}</strong></div>
      `;
      const rowsHtml = teachers
        .map((t, idx) => {
          const tSlots = allSlots.filter((s) => s.teacherId === t.id);
          const count = tSlots.length;
          const uniqueClasses = [...new Set(tSlots.map((s) => `${s.class?.name || ""}-${s.class?.section || ""}`))].join(", ") || "—";
          const status = count > 30 ? "Overloaded" : count >= 20 ? "Optimal" : "Light";
          return `
            <tr>
              <td style="text-align:center;font-weight:800;">${idx + 1}</td>
              <td><strong>${escapeHtml(t.user?.name || "—")}</strong><div class="sub">${escapeHtml(t.specialization || "General")}</div></td>
              <td style="text-align:center;">${escapeHtml(t.employeeId || "—")}</td>
              <td style="text-align:center;font-weight:900;">${count}</td>
              <td>${escapeHtml(uniqueClasses)}</td>
              <td style="text-align:center;font-weight:800;">${status}</td>
            </tr>
          `;
        })
        .join("");
      const tableHtml = `
        <table class="tt-table workload-table">
          <thead>
            <tr>
              <th style="width:42px;">#</th>
              <th>Faculty Name</th>
              <th style="width:110px;">Employee ID</th>
              <th style="width:110px;">Periods / Wk</th>
              <th>Classes Covered</th>
              <th style="width:110px;">Load Status</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      `;
      openA4PrintWindow(
        `${branding.schoolName} - Faculty Workload Matrix`,
        "FACULTY WEEKLY WORKLOAD MATRIX",
        metaCardsHtml,
        tableHtml
      );
      return;
    }

    const isClassMode = activeTab === "class";
    const source = isClassMode ? classTimetable : teacherTimetable;
    const teacherDisplayName = isTeacher
      ? user?.name || "Teacher"
      : selectedTeacherObj?.user?.name || "Faculty";
    const bellLabel = isClassMode ? selectedClassCategory : activeCategory;
    const teachingCount = periods.filter((p) => !p.isBreak).length;

    const docTitle = isClassMode
      ? `${branding.schoolName} - ${selectedClassLabel} Timetable`
      : `${branding.schoolName} - ${teacherDisplayName} Timetable`;
    const sheetHeading = isClassMode
      ? `CLASS TIMETABLE — ${selectedClassLabel}`
      : `FACULTY TIMETABLE — ${teacherDisplayName}`;
    const metaCardsHtml = isClassMode
      ? `
          <div class="meta-chip"><span>Class &amp; Section</span><strong>${escapeHtml(selectedClassLabel)}</strong></div>
          <div class="meta-chip"><span>Class Teacher</span><strong>${escapeHtml(selectedClassTeacherName || "Not Assigned")}</strong></div>
          <div class="meta-chip"><span>Academic Session</span><strong>${escapeHtml(selectedClassObj?.academicYear || "2026-2027")}</strong></div>
          <div class="meta-chip"><span>Bell Schedule</span><strong>${escapeHtml(bellLabel)} (${teachingCount} Periods/Day)</strong></div>
        `
      : `
          <div class="meta-chip"><span>Faculty Name</span><strong>${escapeHtml(teacherDisplayName)}</strong></div>
          <div class="meta-chip"><span>Employee ID</span><strong>${escapeHtml(selectedTeacherObj?.employeeId || (user as any)?.teacher?.employeeId || "Staff")}</strong></div>
          <div class="meta-chip"><span>Weekly Load</span><strong>${teacherWeeklyCount} Periods / Week</strong></div>
          <div class="meta-chip"><span>Bell Schedule</span><strong>${escapeHtml(bellLabel)} (${teachingCount} Periods/Day)</strong></div>
        `;

    openA4PrintWindow(docTitle, sheetHeading, metaCardsHtml, buildScheduleTableHtml(periods, source, isClassMode));
  };

  /* ─── Timetable Template Actions ─── */
  const getTemplateClassOptions = (tpl: any) => {
    const slots: any[] = Array.isArray(tpl?.slotsSnapshot) ? tpl.slotsSnapshot : [];
    const map = new Map<string, { id: string; label: string; name: string }>();
    slots.forEach((s) => {
      if (s.classId && !map.has(s.classId)) {
        map.set(s.classId, {
          id: s.classId,
          name: s.className || "",
          label: `${s.className || ""}${s.classSection ? `-${s.classSection}` : ""}` || "Class",
        });
      }
    });
    return sortClasses(Array.from(map.values()).map((c) => ({ ...c, section: "" }))).map((c) => ({
      id: c.id,
      label: c.label,
      name: c.name,
    }));
  };

  const openSaveTemplateModal = (defaultScope?: "SCHOOL" | "CLASS") => {
    const scope = defaultScope || (activeTab === "class" && allSlots.length === 0 ? "CLASS" : "SCHOOL");
    setTplScope(scope);
    setTplTag("Regular");
    setTplName(
      scope === "CLASS"
        ? `${selectedClassLabel} Template`
        : `Regular School Timetable ${new Date().getFullYear()}`
    );
    setTplDesc("");
    setShowSaveTemplateModal(true);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim()) {
      toast.error("Please enter a template name");
      return;
    }
    setSavingTemplate(true);
    try {
      await api.post("/api/timetable/templates", {
        name: tplName.trim(),
        tag: tplTag,
        scope: tplScope,
        classId: tplScope === "CLASS" ? selectedClassId : undefined,
        description: tplDesc.trim() || undefined,
      });
      toast.success("Timetable template saved safely!");
      setShowSaveTemplateModal(false);
      await fetchTemplates();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to save template");
    } finally {
      setSavingTemplate(false);
    }
  };

  const openApplyTemplateModal = (tpl: any) => {
    setApplyTargetTpl(tpl);
    setApplyTargetClassId(tpl.scope === "CLASS" ? (tpl.sourceClassId || selectedClassId || classes[0]?.id || "") : "");
    setApplyPeriodConfig(true);
    setAutoBackupBeforeApply(true);
  };

  const handleConfirmApplyTemplate = async () => {
    if (!applyTargetTpl) return;
    setApplyingTemplate(true);
    try {
      const res: any = await api.post(`/api/timetable/templates/${applyTargetTpl.id}/apply`, {
        targetClassId: applyTargetTpl.scope === "CLASS" ? applyTargetClassId : undefined,
        applyPeriodConfig: applyTargetTpl.scope === "SCHOOL" ? applyPeriodConfig : false,
        autoBackup: autoBackupBeforeApply,
      });
      const data = res?.data || res || {};
      const skippedMsg = data.skippedCount > 0 ? ` (${data.skippedCount} skipped due to clashes/missing mapping)` : "";
      const backupMsg = data.backupCreated ? " · Safety backup saved" : "";
      toast.success(`Loaded ${data.appliedCount ?? 0} periods cleanly!${skippedMsg}${backupMsg}`);
      setApplyTargetTpl(null);
      if (applyTargetTpl.scope === "CLASS" && applyTargetClassId) {
        setSelectedClassId(applyTargetClassId);
      }
      await Promise.all([
        fetchConfigs(),
        fetchClassSchedule(),
        fetchTeacherSchedule(),
        loadAllSlots(classes),
        fetchTemplates(),
      ]);
      setActiveTab("class");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to apply template");
    } finally {
      setApplyingTemplate(false);
    }
  };

  const handleDeleteTemplate = async (tpl: any) => {
    if (!confirm(`Delete saved template "${tpl.name}"? Live timetables will NOT be affected.`)) return;
    try {
      await api.delete(`/api/timetable/templates/${tpl.id}`);
      toast.success("Template deleted");
      await fetchTemplates();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to delete template");
    }
  };

  const openPreviewTemplateModal = (tpl: any) => {
    const classOpts = getTemplateClassOptions(tpl);
    setPreviewTpl(tpl);
    const preferred = classOpts.find((c) => c.id === selectedClassId)?.id || classOpts[0]?.id || "";
    setPreviewClassId(preferred);
  };

  const printTemplateSheet = (tpl: any, classIdOverride?: string) => {
    const branding = getSchoolBranding();
    const classOpts = getTemplateClassOptions(tpl);
    const targetCId = classIdOverride || classOpts[0]?.id || tpl.sourceClassId || "";
    const targetMeta = classOpts.find((c) => c.id === targetCId);
    const liveClsObj = classes.find((c) => c.id === targetCId);
    const classLabel =
      targetMeta?.label ||
      (liveClsObj ? `${liveClsObj.name}${liveClsObj.section ? `-${liveClsObj.section}` : ""}` : tpl.sourceClassLabel || "Class");
    const classTeacher = liveClsObj?.classTeacher?.user?.name || "—";
    const bellCat = resolveClassCategory(targetMeta?.name || liveClsObj?.name || classLabel);

    const tplPeriodsRaw: PeriodConfig[] = Array.isArray(tpl.periodsSnapshot)
      ? tpl.periodsSnapshot.filter((p: any) => p.category === bellCat).sort((a: any, b: any) => a.periodNumber - b.periodNumber)
      : [];
    const periods = tplPeriodsRaw.length > 0 ? tplPeriodsRaw : getPeriodsForCategory(bellCat);
    const teachingCount = periods.filter((p) => !p.isBreak).length;

    const slots: any[] = (Array.isArray(tpl.slotsSnapshot) ? tpl.slotsSnapshot : []).filter(
      (s) => !targetCId || s.classId === targetCId
    );
    const dayMap: Record<string, any[]> = {};
    DAYS.forEach((d) => { dayMap[d] = []; });
    slots.forEach((s) => {
      if (!dayMap[s.day]) dayMap[s.day] = [];
      dayMap[s.day].push(s);
    });

    const metaCardsHtml = `
      <div class="meta-chip"><span>Class &amp; Section</span><strong>${escapeHtml(classLabel)}</strong></div>
      <div class="meta-chip"><span>Class Teacher</span><strong>${escapeHtml(classTeacher)}</strong></div>
      <div class="meta-chip"><span>Template</span><strong>${escapeHtml(tpl.name)} (${escapeHtml(tpl.tag || "Saved")})</strong></div>
      <div class="meta-chip"><span>Bell Schedule</span><strong>${escapeHtml(bellCat)} (${teachingCount} Periods/Day)</strong></div>
    `;

    openA4PrintWindow(
      `${branding.schoolName} - ${classLabel} (${tpl.name})`,
      `CLASS TIMETABLE — ${classLabel}`,
      metaCardsHtml,
      buildScheduleTableHtml(periods, dayMap, true)
    );
  };

  /* Teacher Schedule Weekly Load */
  const teacherWeeklyCount = useMemo(() => {
    return Object.values(teacherTimetable).flat().length;
  }, [teacherTimetable]);

  /* Break/Period Misconfig Detection inside Period Settings */
  const misconfiguredBreakRows = editPeriods.filter(
    (p) => p.isBreak && p.label.toLowerCase().includes("period")
  );

  const tabs = [
    ...(!isTeacher
      ? [
          {
            key: "class",
            label: "Class Timetable",
            icon: Layers,
            activeGrad: "from-[#5B21B6] via-[#6D28D9] to-[#7C3AED] shadow-violet-500/25",
            idleBadge: "bg-[#EFEAFE] text-[#5B21B6]",
            idleHover: "hover:bg-[#F5F2FF] hover:text-[#5B21B6]",
          },
        ]
      : []),
    {
      key: "teacher",
      label: isTeacher ? "My Timetable" : "Teacher Timetable",
      icon: User,
      activeGrad: "from-[#2563EB] via-[#1D4ED8] to-[#0284C7] shadow-blue-500/25",
      idleBadge: "bg-[#EFF6FF] text-[#2563EB]",
      idleHover: "hover:bg-[#EFF6FF] hover:text-[#1D4ED8]",
    },
    ...(isAdmin
      ? [
          {
            key: "workload",
            label: "Workload Matrix",
            icon: BarChart3,
            activeGrad: "from-[#059669] via-[#10B981] to-[#0D9488] shadow-emerald-500/25",
            idleBadge: "bg-[#ECFDF5] text-[#059669]",
            idleHover: "hover:bg-[#ECFDF5] hover:text-[#047857]",
          },
          {
            key: "settings",
            label: "Period Settings",
            icon: Settings,
            activeGrad: "from-[#EA580C] via-[#F59E0B] to-[#D97706] shadow-amber-500/25",
            idleBadge: "bg-[#FFF7ED] text-[#EA580C]",
            idleHover: "hover:bg-[#FFF7ED] hover:text-[#C2410C]",
          },
          {
            key: "templates",
            label: `Saved Templates${templates.length ? ` (${templates.length})` : ""}`,
            icon: Bookmark,
            activeGrad: "from-[#0D9488] via-[#0F766E] to-[#0891B2] shadow-teal-500/25",
            idleBadge: "bg-[#F0FDFA] text-[#0D9488]",
            idleHover: "hover:bg-[#F0FDFA] hover:text-[#0F766E]",
          },
        ]
      : []),
  ];

  const currentBusyTeachers = useMemo(() => {
    return getBusyTeacherMap(modalDay, modalPeriod, editingSlot?.id);
  }, [allSlots, modalDay, modalPeriod, editingSlot]);

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-[#F3F4FC] via-[#F7F5FF] to-[#EEF2FC] overflow-hidden print-landscape">
      {/* ══ HEADER ══ */}
      <PageHeader
        title={isTeacher ? "My Weekly Timetable" : "Timetable Studio & Scheduler"}
        icon={<Calendar className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2 no-print">
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setShowFreeTeachersModal(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Free Teachers</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAutoModal(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-white text-[#5B21B6] hover:bg-indigo-50 text-xs font-black flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" /> Auto Generate
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handlePrintTimetable}
              className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
              title="Print A4 Landscape Timetable"
            >
              <Printer className="w-3.5 h-3.5" /> Print A4
            </button>
          </div>
        }
      />

      <div
        className={`flex-1 min-h-0 px-2 sm:px-3 pt-2 pb-1.5 flex flex-col print:p-0 ${
          activeTab === "class" || activeTab === "teacher" ? "overflow-y-auto md:overflow-hidden" : "overflow-y-auto"
        }`}
      >
        <div
          className={`flex flex-col gap-2 w-full print:max-w-none print:w-full ${
            activeTab === "class" || activeTab === "teacher" ? "md:flex-1 md:min-h-0" : "pb-6"
          }`}
        >

          {/* ══ COLORFUL STUDIO NAVIGATION TABS ══ */}
          {!isTeacher && !isStudent && (
            <div className="bg-white/95 backdrop-blur-md rounded-[18px] border border-[#DDD7F3] shadow-[0_6px_18px_-6px_rgba(91,33,182,0.10)] px-2 py-1.5 no-print flex items-center justify-between gap-2 overflow-x-auto custom-scrollbar shrink-0">
              <div className="flex items-center gap-1.5">
                {tabs.map((t) => {
                  const Icon = t.icon;
                  const isSelected = activeTab === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => {
                        if (t.key === "settings") {
                          setSettingsCategory(activeTab === "class" ? selectedClassCategory : activeCategory);
                        }
                        setActiveTab(t.key as any);
                      }}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
                        isSelected
                          ? `bg-gradient-to-r ${t.activeGrad} text-white shadow-md`
                          : `text-slate-600 ${t.idleHover}`
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                          isSelected ? "bg-white/20 text-white" : t.idleBadge
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {isAdmin && (
                <div className="hidden lg:flex items-center gap-2 pr-1 text-[11px] font-extrabold shrink-0">
                  <span className="px-3 py-1 rounded-xl bg-gradient-to-r from-[#F5F3FF] to-[#EEF2FF] text-[#5B21B6] border border-[#DDD6FE]">
                    {classes.length} Classes &bull; {teachers.length} Faculty
                  </span>
                </div>
              )}
            </div>
          )}

          {/* ══ COMPACT COMMAND TOOLBAR ══ */}
          {(activeTab === "class" || activeTab === "teacher") && (
            <div className="bg-white/95 px-3 py-1.5 rounded-[16px] shadow-[0_4px_14px_-6px_rgba(79,70,229,0.10)] border border-[#DDD7F3] flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-2 no-print shrink-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                {isAdmin && activeTab === "class" && (
                  <>
                    <button
                      type="button"
                      onClick={() => openSlotModal("Monday")}
                      className="px-3 py-1.5 bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] hover:opacity-95 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Assign Slot
                    </button>
                    <button
                      type="button"
                      onClick={handleValidateTimetable}
                      className={`px-3 py-1.5 border rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                        totalConflicts > 0
                          ? "bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700"
                          : "bg-[#F8FAFF] hover:bg-emerald-50 border-indigo-100 text-[#1E1B4B] hover:text-emerald-700"
                      }`}
                    >
                      {totalConflicts > 0 ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                      ) : (
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                      <span>{totalConflicts > 0 ? `${totalConflicts} Clashes` : "Validate Clashes"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDuplicateModal(true)}
                      className="px-3 py-1.5 bg-[#F8FAFF] hover:bg-[#F2EDFF] border border-indigo-100 text-[#1E1B4B] hover:text-[#5B21B6] rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-indigo-500" /> Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => openSaveTemplateModal()}
                      className="px-3 py-1.5 bg-[#F0FDFA] hover:bg-[#CCFBF1] border border-teal-200 text-[#0F766E] rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-[#0D9488]" /> Save Template
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="px-3 py-1.5 bg-[#F8FAFF] hover:bg-emerald-50 border border-indigo-100 hover:border-emerald-200 text-[#1E1B4B] hover:text-emerald-700 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600" /> Export CSV
                </button>
              </div>

              {/* Filter Selector + Class Teacher Indicator */}
              <div className="flex flex-wrap items-center gap-2 bg-[#F8FAFF] px-3 py-1 rounded-xl border border-indigo-100">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                  {activeTab === "class" ? "Class:" : "Faculty:"}
                </span>
                {isTeacher ? (
                  <span className="text-xs font-black text-[#1E1B4B]">
                    {user?.name} {user?.teacher?.employeeId ? `(${user.teacher.employeeId})` : ""}
                  </span>
                ) : activeTab === "class" ? (
                  <>
                    <select
                      value={selectedClassId}
                      onChange={(e) => setSelectedClassId(e.target.value)}
                      disabled={isStudent}
                      className="bg-white border border-indigo-200 rounded-lg px-2.5 py-1 text-xs font-black text-[#1E1B4B] outline-none focus:border-[#5B21B6] cursor-pointer"
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}{c.section ? `-${c.section}` : ""}
                        </option>
                      ))}
                    </select>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10.5px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      <User className="w-3 h-3 text-emerald-600" />
                      <span>CT: {selectedClassTeacherName || "Unassigned"}</span>
                    </span>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase border ${
                      selectedClassCategory === "PRIMARY"
                        ? "bg-blue-50 text-blue-700 border-blue-200"
                        : "bg-[#F2EDFF] text-[#5B21B6] border-[#DDD7F3]"
                    }`}>
                      {selectedClassCategory} BELLS
                    </span>
                  </>
                ) : (
                  <>
                    <select
                      value={selectedTeacherId}
                      onChange={(e) => setSelectedTeacherId(e.target.value)}
                      className="bg-white border border-indigo-200 rounded-lg px-2.5 py-1 text-xs font-black text-[#1E1B4B] outline-none focus:border-[#5B21B6] cursor-pointer max-w-[230px]"
                    >
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.user?.name} ({t.employeeId || "Staff"})
                        </option>
                      ))}
                    </select>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-[#F2EDFF] text-[#5B21B6] border border-[#DDD7F3]">
                      {teacherWeeklyCount} Periods / Week
                    </span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ══ CONTENT AREA ══ */}
          {loading ? (
            <LoadingSpinner size="lg" className="py-16" />
          ) : (
            <>
              {/* ── TAB 1: CLASS TIMETABLE GRID ── */}
              {activeTab === "class" && (
                <div className="bg-white rounded-[22px] border border-[#DDD7F3] shadow-[0_10px_28px_-8px_rgba(79,70,229,0.12)] overflow-hidden md:flex-1 md:min-h-0 md:flex md:flex-col">

                  {/* Mobile Day Switcher */}
                  <div className="md:hidden p-3 border-b border-indigo-50 bg-[#F8FAFF] no-print">
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {DAYS.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setSelectedDayMobile(d)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-black shrink-0 transition-all cursor-pointer ${
                            selectedDayMobile === d
                              ? "bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white shadow-xs"
                              : "bg-white text-slate-600 border border-indigo-100"
                          }`}
                        >
                          {d.substring(0, 3)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mobile Day Cards View */}
                  <div className="md:hidden p-3.5 space-y-2.5 no-print">
                    {currentPeriods().map((period) => {
                      if (period.isBreak) {
                        return (
                          <div key={period.periodNumber} className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-2xl flex items-center justify-between">
                            <span className="text-xs font-black text-amber-800 flex items-center gap-1.5">
                              {period.label.toLowerCase().includes("lunch") ? <Utensils className="w-3.5 h-3.5" /> : <Coffee className="w-3.5 h-3.5" />}
                              {period.label}
                            </span>
                            <span className="text-[11px] font-bold text-amber-700">{period.startTime} – {period.endTime}</span>
                          </div>
                        );
                      }
                      const slot = (classTimetable[selectedDayMobile] || []).find((s) => s.periodNumber === period.periodNumber);
                      if (slot) {
                        const color = getColor(slot.subject?.name || "");
                        const conflict = isConflicting(slot);
                        return (
                          <div
                            key={period.periodNumber}
                            onClick={() => isAdmin && openSlotModal(selectedDayMobile, period.periodNumber, slot)}
                            className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${conflict ? "ring-2 ring-rose-500" : ""}`}
                            style={{ backgroundColor: color.bg, color: color.text, borderColor: conflict ? "#F43F5E" : color.border }}
                          >
                            <div className="min-w-0">
                              <div className="text-[10px] font-black uppercase opacity-75">{period.label} · {period.startTime}–{period.endTime}</div>
                              <div className="font-black text-sm truncate mt-0.5">{slot.subject?.name}</div>
                              <div className="text-xs font-bold opacity-85 truncate">{slot.teacher?.user?.name}</div>
                            </div>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleDeleteSlot(slot.id); }}
                                className="p-2 rounded-xl bg-white/80 text-rose-500 shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        );
                      }
                      return (
                        <div
                          key={period.periodNumber}
                          onClick={() => isAdmin && openSlotModal(selectedDayMobile, period.periodNumber)}
                          className="p-3.5 rounded-2xl border border-dashed border-indigo-200 bg-[#F8FAFF] flex items-center justify-between text-slate-400"
                        >
                          <div>
                            <div className="text-xs font-black text-slate-600">{period.label}</div>
                            <div className="text-[10px] font-bold">{period.startTime} – {period.endTime}</div>
                          </div>
                          {isAdmin && <span className="text-[11px] font-black text-[#5B21B6]">+ Assign</span>}
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Weekly Matrix (Equal-Row CSS Grid for 100% Uniform 6-Day Fit) */}
                  <div className="hidden md:flex md:flex-col md:flex-1 md:min-h-0 overflow-auto">
                    {currentPeriods().length === 0 ? (
                      <div className="flex-1 flex items-center justify-center p-10 text-center text-sm font-bold text-slate-400">
                        No period configuration found. Go to <strong className="mx-1">Period Settings</strong> tab to set up periods first.
                      </div>
                    ) : (
                      (() => {
                        const periods = currentPeriods();
                        const teachTotal = periods.filter((p) => !p.isBreak).length;
                        const gridCols = `114px ${periods
                          .map((p) => (p.isBreak ? "84px" : "minmax(108px, 1fr)"))
                          .join(" ")}`;
                        const gridRows = `auto repeat(${DAYS.length}, minmax(64px, 1fr))`;

                        return (
                          <div
                            className="grid w-full min-w-[900px] flex-1"
                            style={{ gridTemplateColumns: gridCols, gridTemplateRows: gridRows }}
                          >
                            {/* Header Row */}
                            <div className="px-3 py-2.5 flex items-center text-[10.5px] font-black uppercase tracking-wider text-white bg-gradient-to-r from-[#7D3CEF] to-[#6D38EA] sticky left-0 top-0 z-30 border-r border-white/15">
                              Day \ Period
                            </div>
                            {periods.map((period) => (
                              <div
                                key={`h-${period.periodNumber}`}
                                className={`px-2 py-2.5 flex flex-col items-center justify-center text-center border-l border-white/15 sticky top-0 z-20 ${
                                  period.isBreak
                                    ? "bg-gradient-to-b from-[#F59E0B] to-[#D97706]"
                                    : "bg-gradient-to-r from-[#6D38EA] to-[#5B21B6]"
                                }`}
                              >
                                <div className="text-[11px] font-black text-white uppercase tracking-wide flex items-center justify-center gap-1">
                                  {period.isBreak && <Coffee className="w-3 h-3 text-amber-100" />}
                                  {period.label}
                                </div>
                                <div className="text-[9.5px] text-white/85 font-bold mt-0.5">
                                  {period.startTime} – {period.endTime}
                                </div>
                              </div>
                            ))}

                            {/* 6 Uniform Day Rows */}
                            {DAYS.map((day, dIdx) => {
                              const daySlots = classTimetable[day] || [];
                              const rowBg = dIdx % 2 === 0 ? "bg-white" : "bg-[#FAF9FF]";
                              const borderB = dIdx === DAYS.length - 1 ? "" : "border-b border-indigo-100/80";

                              return (
                                <React.Fragment key={day}>
                                  <div
                                    className={`px-3 py-2 flex flex-col justify-center border-r border-indigo-100 sticky left-0 z-10 ${rowBg} ${borderB}`}
                                  >
                                    <div className="text-xs font-black text-[#1E1B4B] uppercase tracking-wider">{day}</div>
                                    <div className="text-[10px] font-bold text-slate-400 mt-0.5">
                                      {daySlots.length}/{teachTotal} filled
                                    </div>
                                  </div>

                                  {periods.map((period) => {
                                    if (period.isBreak) {
                                      const isLunch = period.label.toLowerCase().includes("lunch");
                                      return (
                                        <div
                                          key={`${day}-${period.periodNumber}`}
                                          className={`px-1.5 py-2 border-l border-indigo-100/80 ${borderB} flex items-center justify-center ${
                                            isLunch ? "bg-orange-50/55" : "bg-amber-50/45"
                                          }`}
                                        >
                                          <span
                                            className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-[9.5px] font-black uppercase tracking-wide ${
                                              isLunch
                                                ? "bg-orange-100 text-orange-700 border border-orange-200/80"
                                                : "bg-amber-100 text-amber-700 border border-amber-200/80"
                                            }`}
                                          >
                                            {isLunch ? <Utensils className="w-3 h-3" /> : <Coffee className="w-3 h-3" />}
                                            {period.label}
                                          </span>
                                        </div>
                                      );
                                    }

                                    const slot = daySlots.find((s) => s.periodNumber === period.periodNumber);
                                    if (slot) {
                                      const color = getColor(slot.subject?.name || "");
                                      const conflict = isConflicting(slot);
                                      return (
                                        <div
                                          key={`${day}-${period.periodNumber}`}
                                          className={`p-1.5 border-l border-indigo-100/80 ${rowBg} ${borderB}`}
                                        >
                                          <div
                                            onClick={() => isAdmin && openSlotModal(day, period.periodNumber, slot)}
                                            className={`rounded-xl px-2.5 py-2 h-full w-full flex flex-col justify-center relative group transition-all border shadow-2xs ${
                                              isAdmin ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-sm" : ""
                                            } ${conflict ? "ring-2 ring-rose-500" : ""}`}
                                            style={{
                                              backgroundColor: color.bg,
                                              color: color.text,
                                              borderColor: conflict ? "#EF4444" : color.border,
                                            }}
                                          >
                                            <div className="font-black text-[11.5px] leading-tight truncate flex items-center gap-1">
                                              {conflict && <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />}
                                              <span className="hidden lg:inline">{slot.subject?.name}</span>
                                              <span className="lg:hidden">{abbreviateSubject(slot.subject?.name || "")}</span>
                                            </div>
                                            <div className="text-[10px] font-bold text-slate-600 mt-1 truncate flex items-center gap-1">
                                              <User className="w-2.5 h-2.5 opacity-60 shrink-0" />
                                              {slot.teacher?.user?.name || "Unassigned"}
                                            </div>
                                            {slot.room && (
                                              <div className="text-[8.5px] font-bold text-slate-500 flex items-center gap-0.5 truncate mt-0.5">
                                                <Building className="w-2 h-2 shrink-0" /> {slot.room}
                                              </div>
                                            )}
                                            {isAdmin && (
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleDeleteSlot(slot.id);
                                                }}
                                                className="absolute top-1.5 right-1.5 p-0.5 rounded-md bg-white/90 text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-50 cursor-pointer no-print shadow-xs"
                                                title="Remove slot"
                                              >
                                                <Trash2 className="w-3 h-3" />
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    }

                                    return (
                                      <div
                                        key={`${day}-${period.periodNumber}`}
                                        className={`p-1.5 border-l border-indigo-100/80 ${rowBg} ${borderB}`}
                                      >
                                        <div
                                          onClick={() => isAdmin && openSlotModal(day, period.periodNumber)}
                                          className={`rounded-xl border border-dashed border-indigo-200/80 bg-[#F8FAFF]/65 h-full w-full flex flex-col items-center justify-center transition-all ${
                                            isAdmin ? "cursor-pointer hover:bg-[#F2EDFF] hover:border-[#5B21B6]/50 group" : ""
                                          }`}
                                        >
                                          {isAdmin ? (
                                            <Plus className="w-4 h-4 text-indigo-300 group-hover:text-[#5B21B6] transition-colors no-print" />
                                          ) : (
                                            <span className="text-[10px] font-bold text-slate-300">—</span>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </React.Fragment>
                              );
                            })}
                          </div>
                        );
                      })()
                    )}
                  </div>
                </div>
              )}

              {/* ── TAB 2: TEACHER TIMETABLE GRID ── */}
              {activeTab === "teacher" && (
                <div className="bg-white rounded-[22px] border border-[#DDD7F3] shadow-[0_10px_28px_-8px_rgba(79,70,229,0.12)] overflow-hidden md:flex-1 md:min-h-0 md:flex md:flex-col">

                  {/* Category toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-indigo-50 bg-[#F8FAFF] no-print">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 mr-1">Bell Grid:</span>
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setActiveCategory(cat)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                            activeCategory === cat
                              ? "bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white shadow-xs"
                              : "bg-white border border-indigo-100 text-slate-600 hover:text-[#5B21B6]"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                    <span className="text-xs font-bold text-slate-500">
                      Assigned Weekly Periods: <strong className="text-[#5B21B6]">{teacherWeeklyCount}</strong>
                    </span>
                  </div>

                  {/* Mobile Day Selector */}
                  <div className="md:hidden p-3 border-b border-indigo-50 bg-[#F8FAFF] no-print">
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {DAYS.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setSelectedDayMobile(d)}
                          className={`px-4 py-2 rounded-xl text-xs font-black shrink-0 transition-all cursor-pointer ${
                            selectedDayMobile === d
                              ? "bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white shadow-sm"
                              : "bg-white text-slate-600 border border-indigo-100"
                          }`}
                        >
                          {d.substring(0, 3)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mobile Schedule Cards */}
                  <div className="md:hidden p-3.5 space-y-2.5 no-print">
                    {getPeriodsForCategory(activeCategory).map((period) => {
                      if (period.isBreak) {
                        return (
                          <div key={period.periodNumber} className="p-3 bg-amber-50/70 border border-amber-200 rounded-2xl flex items-center justify-between">
                            <span className="text-amber-800 font-black text-xs flex items-center gap-2">
                              <Clock className="w-4 h-4" /> {period.label}
                            </span>
                            <span className="text-[11px] font-bold text-amber-700">{period.startTime} – {period.endTime}</span>
                          </div>
                        );
                      }
                      const slot = (teacherTimetable[selectedDayMobile] || []).find((s) => s.periodNumber === period.periodNumber);
                      if (slot) {
                        const color = getColor(slot.subject?.name || "");
                        return (
                          <div key={period.periodNumber} className="p-4 rounded-2xl border flex items-center justify-between gap-3" style={{ backgroundColor: color.bg, color: color.text, borderColor: color.border }}>
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-white/85 flex flex-col items-center justify-center font-black text-xs shrink-0">
                                P{period.periodNumber}
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-black text-sm truncate">{slot.subject?.name}</h4>
                                <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-white/85 inline-block mt-1">
                                  {slot.class?.name}-{slot.class?.section}
                                </span>
                              </div>
                            </div>
                            <div className="text-right text-[10px] font-bold shrink-0">
                              <div>{period.startTime}</div>
                              <div className="opacity-70">{period.endTime}</div>
                            </div>
                          </div>
                        );
                      }
                      return (
                        <div key={period.periodNumber} className="p-3.5 rounded-2xl border border-dashed border-indigo-200 bg-[#F8FAFF] flex items-center justify-between text-slate-400">
                          <div>
                            <p className="text-xs font-black text-slate-600">{period.label} — Free</p>
                            <p className="text-[10px] font-semibold">{period.startTime} – {period.endTime}</p>
                          </div>
                          <span className="text-[10px] font-black uppercase px-2 py-1 bg-white border border-indigo-100 text-slate-400 rounded-lg">Free</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Teacher Matrix (Equal-Row CSS Grid for 100% Uniform 6-Day Fit) */}
                  <div className="hidden md:flex md:flex-col md:flex-1 md:min-h-0 overflow-auto">
                    {(() => {
                      const periods = getPeriodsForCategory(activeCategory);
                      const gridCols = `114px ${periods
                        .map((p) => (p.isBreak ? "84px" : "minmax(108px, 1fr)"))
                        .join(" ")}`;
                      const gridRows = `auto repeat(${DAYS.length}, minmax(64px, 1fr))`;

                      return (
                        <div
                          className="grid w-full min-w-[900px] flex-1"
                          style={{ gridTemplateColumns: gridCols, gridTemplateRows: gridRows }}
                        >
                          <div className="px-3 py-2.5 flex items-center text-[10.5px] font-black uppercase tracking-wider text-white bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] sticky left-0 top-0 z-30 border-r border-white/15">
                            Day \ Period
                          </div>
                          {periods.map((period) => (
                            <div
                              key={`th-${period.periodNumber}`}
                              className={`px-2 py-2.5 flex flex-col items-center justify-center text-center border-l border-white/15 sticky top-0 z-20 ${
                                period.isBreak
                                  ? "bg-gradient-to-b from-[#F59E0B] to-[#D97706]"
                                  : "bg-gradient-to-r from-[#4F46E5] to-[#5B21B6]"
                              }`}
                            >
                              <div className="text-[11px] font-black text-white uppercase flex items-center justify-center gap-1">
                                {period.isBreak && <Coffee className="w-3 h-3 text-amber-100" />}
                                {period.label}
                              </div>
                              <div className="text-[9.5px] text-white/85 font-bold mt-0.5">{period.startTime} – {period.endTime}</div>
                            </div>
                          ))}

                          {DAYS.map((day, dIdx) => {
                            const rowBg = dIdx % 2 === 0 ? "bg-white" : "bg-[#FAF9FF]";
                            const borderB = dIdx === DAYS.length - 1 ? "" : "border-b border-indigo-100/80";

                            return (
                              <React.Fragment key={day}>
                                <div className={`px-3 py-2 flex items-center border-r border-indigo-100 sticky left-0 z-10 ${rowBg} ${borderB}`}>
                                  <div className="text-xs font-black text-[#1E1B4B] uppercase tracking-wider">{day}</div>
                                </div>
                                {periods.map((period) => {
                                  if (period.isBreak) {
                                    const isLunch = period.label.toLowerCase().includes("lunch");
                                    return (
                                      <div
                                        key={`${day}-${period.periodNumber}`}
                                        className={`px-1.5 py-2 border-l border-indigo-100/80 ${borderB} flex items-center justify-center ${
                                          isLunch ? "bg-orange-50/55" : "bg-amber-50/45"
                                        }`}
                                      >
                                        <span
                                          className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-[9.5px] font-black uppercase ${
                                            isLunch
                                              ? "bg-orange-100 text-orange-700 border border-orange-200/80"
                                              : "bg-amber-100 text-amber-700 border border-amber-200/80"
                                          }`}
                                        >
                                          {isLunch ? <Utensils className="w-3 h-3" /> : <Coffee className="w-3 h-3" />}
                                          {period.label}
                                        </span>
                                      </div>
                                    );
                                  }
                                  const slot = (teacherTimetable[day] || []).find((s) => s.periodNumber === period.periodNumber);
                                  if (slot) {
                                    const color = getColor(slot.subject?.name || "");
                                    const conflict = isConflicting(slot);
                                    return (
                                      <div key={`${day}-${period.periodNumber}`} className={`p-1.5 border-l border-indigo-100/80 ${rowBg} ${borderB}`}>
                                        <div
                                          className={`rounded-xl px-2.5 py-2 h-full w-full flex flex-col justify-center border shadow-2xs ${conflict ? "ring-2 ring-rose-500" : ""}`}
                                          style={{ backgroundColor: color.bg, color: color.text, borderColor: conflict ? "#EF4444" : color.border }}
                                        >
                                          <div className="font-black text-[11.5px] truncate flex items-center gap-1">
                                            {conflict && <AlertTriangle className="w-3 h-3 text-rose-600" />}
                                            {slot.subject?.name}
                                          </div>
                                          <div className="text-[10px] font-bold text-slate-600 mt-1 truncate">
                                            {slot.class?.name}-{slot.class?.section}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  }
                                  return (
                                    <div key={`${day}-${period.periodNumber}`} className={`p-1.5 border-l border-indigo-100/80 ${rowBg} ${borderB}`}>
                                      <div className="rounded-xl border border-dashed border-indigo-100 bg-[#F8FAFF]/65 h-full w-full flex items-center justify-center text-[10px] font-bold text-slate-300">
                                        Free
                                      </div>
                                    </div>
                                  );
                                })}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* ── TAB 3: WORKLOAD MATRIX ── */}
              {activeTab === "workload" && (
                <div className="space-y-4">
                  <div className="bg-white rounded-[20px] border border-[#DDD7F3] p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-xs no-print">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={workloadSearch}
                        onChange={(e) => setWorkloadSearch(e.target.value)}
                        placeholder="Search faculty name, ID or specialization..."
                        className="w-full pl-10 pr-4 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 bg-[#F8FAFF] p-1 rounded-xl border border-indigo-100">
                      {[
                        { id: "ALL", label: "All Faculty" },
                        { id: "OVERLOADED", label: "Overloaded (>30)" },
                        { id: "OPTIMAL", label: "Optimal (20–30)" },
                        { id: "UNDERLOADED", label: "Light (<20)" },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setWorkloadFilter(f.id as any)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                            workloadFilter === f.id
                              ? "bg-[#5B21B6] text-white shadow-xs"
                              : "text-slate-600 hover:text-[#5B21B6]"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={handleExportCSV}
                        className="ml-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" /> CSV
                      </button>
                    </div>
                  </div>

                  <div className="bg-white rounded-[22px] border border-[#DDD7F3] shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="student-grid-table w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6]">
                            <th className="p-3.5 font-black !text-white text-xs uppercase tracking-wider">Teacher</th>
                            <th className="p-3.5 font-black !text-white text-xs uppercase tracking-wider">Employee ID</th>
                            <th className="p-3.5 font-black !text-white text-xs uppercase tracking-wider text-center">Periods / Wk</th>
                            <th className="p-3.5 font-black !text-white text-xs uppercase tracking-wider">Classes Covered</th>
                            <th className="p-3.5 font-black !text-white text-xs uppercase tracking-wider w-56">Load Gauge</th>
                            <th className="p-3.5 font-black !text-white text-xs uppercase tracking-wider text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-indigo-50">
                          {teachers
                            .filter((t) => {
                              const tCount = allSlots.filter((s) => s.teacherId === t.id).length;
                              const q = workloadSearch.trim().toLowerCase();
                              const matchesQ =
                                !q ||
                                (t.user?.name || "").toLowerCase().includes(q) ||
                                (t.employeeId || "").toLowerCase().includes(q) ||
                                (t.specialization || "").toLowerCase().includes(q);
                              const matchesSt =
                                workloadFilter === "ALL" ||
                                (workloadFilter === "OVERLOADED" && tCount > 30) ||
                                (workloadFilter === "OPTIMAL" && tCount >= 20 && tCount <= 30) ||
                                (workloadFilter === "UNDERLOADED" && tCount < 20);
                              return matchesQ && matchesSt;
                            })
                            .map((t) => {
                              const tSlots = allSlots.filter((s) => s.teacherId === t.id);
                              const count = tSlots.length;
                              const maxLoad = 30;
                              const pct = Math.min((count / maxLoad) * 100, 100);
                              const uniqueClasses =
                                [...new Set(tSlots.map((s) => `${s.class?.name}-${s.class?.section}`))].join(", ") || "—";
                              return (
                                <tr key={t.id} className="hover:bg-[#F8FAFF] transition-colors">
                                  <td className="p-3.5">
                                    <div className="font-black text-[#1E1B4B] text-sm">{t.user?.name}</div>
                                    <div className="text-[11px] font-semibold text-slate-400">{t.specialization || "General"}</div>
                                  </td>
                                  <td className="p-3.5">
                                    <span className="px-2.5 py-1 rounded-lg bg-[#F2EDFF] text-[#5B21B6] border border-[#DDD7F3] text-xs font-black">
                                      {t.employeeId || "—"}
                                    </span>
                                  </td>
                                  <td className="p-3.5 text-center text-sm font-black text-[#1E1B4B]">{count}</td>
                                  <td className="p-3.5 text-xs text-slate-600 font-bold max-w-[220px] truncate" title={uniqueClasses}>
                                    {uniqueClasses}
                                  </td>
                                  <td className="p-3.5">
                                    <div className="w-full bg-indigo-50 rounded-full h-2.5 overflow-hidden">
                                      <div
                                        className={`h-full rounded-full transition-all duration-500 ${
                                          count > 30 ? "bg-rose-500" : count >= 20 ? "bg-emerald-500" : "bg-amber-500"
                                        }`}
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                    <div className="text-[10px] text-slate-400 font-black mt-1 text-right">{count}/{maxLoad}</div>
                                  </td>
                                  <td className="p-3.5 text-right">
                                    <span
                                      className={`inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                                        count > 30
                                          ? "bg-rose-50 text-rose-700 border-rose-200"
                                          : count >= 20
                                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                          : "bg-amber-50 text-amber-800 border-amber-200"
                                      }`}
                                    >
                                      {count > 30 ? "Overloaded" : count >= 20 ? "Optimal" : "Light"}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ── TAB 4: PERIOD SETTINGS ── */}
              {activeTab === "settings" && isAdmin && (
                <div className="bg-white rounded-[24px] border border-[#DDD7F3] shadow-[0_6px_24px_-8px_rgba(79,70,229,0.1)] p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-indigo-50">
                    <div>
                      <h3 className="text-lg font-black text-[#1E1B4B]">Bell Schedule & Period Configuration</h3>
                      <p className="text-xs font-semibold text-slate-500 mt-0.5">
                        Configure teaching slots, start/end timings, and break intervals separately for Primary & Higher sections
                      </p>
                    </div>
                    <div className="flex items-center gap-2 bg-[#F8FAFF] p-1 rounded-xl border border-indigo-100">
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSettingsCategory(cat)}
                          className={`px-4 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                            settingsCategory === cat
                              ? "bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white shadow-xs"
                              : "text-slate-600 hover:text-[#5B21B6]"
                          }`}
                        >
                          {cat === "PRIMARY" ? "PRIMARY (Nur–5th)" : "HIGHER (6th–10th)"}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Smart Misconfiguration Warning */}
                  {misconfiguredBreakRows.length > 0 && (
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5 text-amber-900">
                        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        <div className="text-xs font-bold leading-relaxed">
                          <span className="font-black block">Misconfigured Break Detected!</span>
                          {misconfiguredBreakRows.map((m) => m.label).join(", ")} is currently marked as <strong>Type: Break</strong> even though its label says "Period". Switch Type to <strong>Teaching Period</strong> if students have classes then!
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleAutoRenumberLabels}
                        className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-800 text-[11px] font-black shrink-0 cursor-pointer hover:bg-amber-100"
                      >
                        Auto-Fix Numbering
                      </button>
                    </div>
                  )}

                  {/* Period rows editor */}
                  <div className="space-y-2.5">
                    <div className="hidden sm:grid grid-cols-12 gap-3 text-[10px] font-black uppercase tracking-wider text-slate-400 px-3">
                      <div className="col-span-1">#</div>
                      <div className="col-span-3">Label</div>
                      <div className="col-span-2">Start Time</div>
                      <div className="col-span-2">End Time</div>
                      <div className="col-span-1 text-center">Dur</div>
                      <div className="col-span-2">Type</div>
                      <div className="col-span-1 text-right">Del</div>
                    </div>

                    {editPeriods.map((p, idx) => {
                      const mins = calcDurationMins(p.startTime, p.endTime);
                      return (
                        <div
                          key={idx}
                          className={`grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-2xl border transition-colors ${
                            p.isBreak
                              ? "bg-amber-50/60 border-amber-200"
                              : "bg-[#F8FAFF] border-indigo-100"
                          }`}
                        >
                          <div className="col-span-1 text-xs font-black text-[#5B21B6]">#{idx + 1}</div>
                          <div className="col-span-1 sm:col-span-3">
                            <input
                              value={p.label}
                              onChange={(e) => updatePeriodRow(idx, "label", e.target.value)}
                              className="w-full bg-white border border-indigo-100 rounded-xl px-3 py-2 text-xs font-black text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                            />
                          </div>
                          <div className="col-span-1 sm:col-span-2">
                            <input
                              type="time"
                              value={p.startTime}
                              onChange={(e) => updatePeriodRow(idx, "startTime", e.target.value)}
                              className="w-full bg-white border border-indigo-100 rounded-xl px-2.5 py-2 text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                            />
                          </div>
                          <div className="col-span-1 sm:col-span-2">
                            <input
                              type="time"
                              value={p.endTime}
                              onChange={(e) => updatePeriodRow(idx, "endTime", e.target.value)}
                              className="w-full bg-white border border-indigo-100 rounded-xl px-2.5 py-2 text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                            />
                          </div>
                          <div className="col-span-1 text-center">
                            <span className="px-2 py-1 rounded-lg bg-white border border-indigo-100 text-[10px] font-black text-slate-600">
                              {mins ? `${mins}m` : "—"}
                            </span>
                          </div>
                          <div className="col-span-1 sm:col-span-2">
                            <select
                              value={p.isBreak ? "break" : "period"}
                              onChange={(e) => updatePeriodRow(idx, "isBreak", e.target.value === "break")}
                              className="w-full bg-white border border-indigo-100 rounded-xl px-2.5 py-2 text-xs font-black text-[#1E1B4B] outline-none cursor-pointer"
                            >
                              <option value="period">Teaching Period</option>
                              <option value="break">Break / Lunch</option>
                            </select>
                          </div>
                          <div className="col-span-2 sm:col-span-1 text-right">
                            <button
                              type="button"
                              onClick={() => removePeriodRow(idx)}
                              className="p-2 rounded-xl bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-indigo-100 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-indigo-50">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={addPeriodRow}
                        className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-dashed border-[#5B21B6]/40 bg-[#F8FAFF] text-xs font-black text-[#5B21B6] hover:bg-[#F2EDFF] transition-all cursor-pointer"
                      >
                        <Plus className="w-4 h-4" /> Add Period / Break
                      </button>
                      <button
                        type="button"
                        onClick={handleAutoRenumberLabels}
                        className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFF] border border-indigo-100 text-xs font-black text-slate-600 hover:text-[#5B21B6] cursor-pointer"
                      >
                        Renumber Labels
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveSettings}
                      className="px-6 py-2.5 bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] hover:opacity-95 text-white rounded-xl flex items-center gap-2 text-xs font-black shadow-md shadow-indigo-500/20 cursor-pointer"
                    >
                      <Save className="w-4 h-4" /> Save {settingsCategory} Config
                    </button>
                  </div>
                </div>
              )}

              {/* ── TAB 5: SAVED TIMETABLE TEMPLATES ── */}
              {activeTab === "templates" && isAdmin && (
                <div className="space-y-3.5">
                  <div className="bg-white/95 rounded-[20px] border border-[#DDD7F3] p-3.5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 shadow-xs">
                    <div className="flex flex-wrap items-center gap-2.5 flex-1">
                      <div className="relative flex-1 min-w-[210px] max-w-sm">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={templateSearch}
                          onChange={(e) => setTemplateSearch(e.target.value)}
                          placeholder="Search saved templates..."
                          className="w-full pl-10 pr-4 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#0D9488]"
                        />
                      </div>

                      <div className="inline-flex items-center bg-[#F4F5FB] p-1 rounded-xl border border-indigo-100 text-[11px] font-black">
                        {[
                          { id: "ALL", label: "All" },
                          { id: "SCHOOL", label: "Full School" },
                          { id: "CLASS", label: "Single Class" },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setTemplateScopeFilter(f.id as any)}
                            className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                              templateScopeFilter === f.id
                                ? "bg-[#0D9488] text-white shadow-2xs"
                                : "text-slate-600 hover:text-[#0F766E]"
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openSaveTemplateModal()}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#0891B2] hover:opacity-95 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
                    >
                      <Bookmark className="w-3.5 h-3.5" /> Save Current Timetable
                    </button>
                  </div>

                  {loadingTemplates ? (
                    <div className="bg-white rounded-[22px] border border-[#DDD7F3] py-16 flex flex-col items-center justify-center">
                      <LoadingSpinner size="lg" />
                      <p className="text-xs font-bold text-slate-400 mt-3 uppercase tracking-wider">Loading templates...</p>
                    </div>
                  ) : (() => {
                    const filteredTemplates = templates.filter((tpl) => {
                      if (templateScopeFilter !== "ALL" && tpl.scope !== templateScopeFilter) return false;
                      const q = templateSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (tpl.name || "").toLowerCase().includes(q) ||
                        (tpl.tag || "").toLowerCase().includes(q) ||
                        (tpl.sourceClassLabel || "").toLowerCase().includes(q)
                      );
                    });

                    if (filteredTemplates.length === 0) {
                      return (
                        <div className="bg-white rounded-[22px] border border-dashed border-[#CBD5E1] p-14 text-center flex flex-col items-center justify-center">
                          <div className="w-14 h-14 rounded-2xl bg-[#F0FDFA] border border-teal-200 flex items-center justify-center mb-3">
                            <Bookmark className="w-7 h-7 text-[#0D9488]" />
                          </div>
                          <h3 className="text-base font-black text-[#1E1B4B]">
                            {templates.length === 0 ? "No Timetable Templates Saved Yet" : "No Templates Matched Your Filter"}
                          </h3>
                          <p className="text-xs font-medium text-slate-500 max-w-md mt-1">
                            Save your current live timetable as a reusable template (such as Regular Schedule, Summer Half-Day, or Exam Revision) and restore it anytime with one click.
                          </p>
                          <button
                            type="button"
                            onClick={() => openSaveTemplateModal()}
                            className="mt-4 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#0891B2] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Plus className="w-3.5 h-3.5" /> Save First Template
                          </button>
                        </div>
                      );
                    }

                    return (
                      <div className="bg-white rounded-[20px] border border-[#DDD7F3] shadow-[0_10px_28px_-8px_rgba(91,33,182,0.10)] divide-y divide-indigo-100/80 overflow-hidden">
                        {filteredTemplates.map((tpl) => {
                          const tagColor =
                            tpl.tag === "Summer"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : tpl.tag === "Exam Prep"
                              ? "bg-purple-50 text-[#5B21B6] border-purple-200"
                              : tpl.tag === "Backup"
                              ? "bg-slate-100 text-slate-700 border-slate-200"
                              : "bg-blue-50 text-blue-700 border-blue-200";
                          const createdStr = tpl.createdAt
                            ? new Date(tpl.createdAt).toLocaleString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "";

                          return (
                            <div
                              key={tpl.id}
                              className="p-4 hover:bg-[#FAF9FF] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3.5"
                            >
                              <div className="flex items-start gap-3.5 min-w-0">
                                <div
                                  className={`w-11 h-11 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-xs ${
                                    tpl.scope === "CLASS"
                                      ? "bg-gradient-to-br from-[#5B21B6] to-[#7C3AED]"
                                      : "bg-gradient-to-br from-[#0D9488] to-[#0891B2]"
                                  }`}
                                >
                                  <Bookmark className="w-5 h-5" />
                                </div>
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h3 className="text-sm font-black text-[#1E1B4B] truncate">{tpl.name}</h3>
                                    {tpl.isActive && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        <CheckCircle className="w-3 h-3" /> Active Live
                                      </span>
                                    )}
                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${tagColor}`}>
                                      {tpl.tag || "Regular"}
                                    </span>
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#F4F2FC] text-[#5B21B6] border border-[#DDD6FE]">
                                      {tpl.scope === "CLASS" ? `Class: ${tpl.sourceClassLabel || "Single"}` : "Full School"}
                                    </span>
                                  </div>
                                  {tpl.description && (
                                    <p className="text-xs font-medium text-slate-500">{tpl.description}</p>
                                  )}
                                  <div className="flex items-center gap-3 flex-wrap text-[11px] font-bold text-slate-500">
                                    <span className="text-[#1E1B4B]">{tpl.classesCount || 0} Classes</span>
                                    <span>&bull;</span>
                                    <span className="text-[#0F766E]">{tpl.totalSlots || 0} Periods</span>
                                    {tpl.createdByName && (
                                      <>
                                        <span>&bull;</span>
                                        <span>Saved by {tpl.createdByName}</span>
                                      </>
                                    )}
                                    {createdStr && (
                                      <>
                                        <span>&bull;</span>
                                        <span>{createdStr}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 flex-wrap shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openPreviewTemplateModal(tpl)}
                                  className="px-3 py-1.5 rounded-xl bg-[#F8FAFF] hover:bg-[#EFEAFE] border border-indigo-100 text-[#1E1B4B] hover:text-[#5B21B6] text-xs font-black inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" /> Preview
                                </button>
                                <button
                                  type="button"
                                  onClick={() => printTemplateSheet(tpl)}
                                  className="px-3 py-1.5 rounded-xl bg-[#F8FAFF] hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-black inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Printer className="w-3.5 h-3.5" /> Print A4
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openApplyTemplateModal(tpl)}
                                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] hover:opacity-95 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" /> Apply
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTemplate(tpl)}
                                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 transition-colors cursor-pointer"
                                  title="Delete template"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}
            </>
          )}

          {/* ══ ASSIGN / EDIT SLOT MODAL (With Live Availability Check) ══ */}
          {showModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4 animate-fade-in">
              <div className="bg-white rounded-[26px] border border-[#DDD7F3] shadow-2xl w-full max-w-md overflow-hidden">
                <div className="bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-6 py-4 text-white flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-black">{editingSlot ? "Edit Slot" : "Assign Timetable Slot"}</h3>
                    <p className="text-xs font-semibold text-indigo-100">{modalDay} · Period {modalPeriod}</p>
                  </div>
                  <button onClick={() => setShowModal(false)} className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSlotSubmit} className="p-6 space-y-4 bg-[#F8FAFF]">
                  <div>
                    <label className="label">Class</label>
                    <select value={modalClassId} onChange={(e) => setModalClassId(e.target.value)} className="input" required>
                      <option value="">Select Class</option>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}{c.section ? `-${c.section}` : ""}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label">Day</label>
                      <select value={modalDay} onChange={(e) => setModalDay(e.target.value)} className="input">
                        {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label">Teaching Period</label>
                      <select
                        value={modalPeriod}
                        onChange={(e) => setModalPeriod(Number(e.target.value))}
                        className="input"
                        required
                      >
                        {modalPeriodsList.map((p) => (
                          <option key={p.periodNumber} value={p.periodNumber}>
                            {p.label} ({p.startTime}–{p.endTime})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="label">Subject</label>
                    <select value={modalSubjectId} onChange={(e) => setModalSubjectId(e.target.value)} className="input" required>
                      <option value="">Select Subject</option>
                      {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="label mb-0">Teacher (Live Availability)</label>
                      {modalTeacherId && (
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                          currentBusyTeachers.has(modalTeacherId)
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}>
                          {currentBusyTeachers.has(modalTeacherId)
                            ? `Busy: ${currentBusyTeachers.get(modalTeacherId)}`
                            : "Available"}
                        </span>
                      )}
                    </div>
                    <select value={modalTeacherId} onChange={(e) => setModalTeacherId(e.target.value)} className="input" required>
                      <option value="">Select Teacher</option>
                      {teachers.map((t) => {
                        const busyIn = currentBusyTeachers.get(t.id);
                        return (
                          <option key={t.id} value={t.id}>
                            {t.user?.name} {busyIn ? `[Busy: ${busyIn}]` : "[Free]"}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="label">Room (optional)</label>
                    <input type="text" value={modalRoom} onChange={(e) => setModalRoom(e.target.value)} placeholder="e.g. Room 201" className="input" />
                  </div>

                  <div className="flex gap-3 justify-end pt-2">
                    <button type="button" onClick={() => setShowModal(false)} className="btn-secondary text-xs font-black uppercase">Cancel</button>
                    <button type="submit" className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white text-xs font-black uppercase shadow-sm cursor-pointer">
                      {editingSlot ? "Update Slot" : "Assign Slot"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ══ VALIDATION & CLASH DIAGNOSTIC MODAL ══ */}
          {showValidateModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4 animate-fade-in">
              <div className="bg-white rounded-[26px] border border-[#DDD7F3] shadow-2xl w-full max-w-2xl overflow-hidden">
                <div className="bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-6 py-4 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-5 h-5" />
                    <div>
                      <h3 className="text-base font-black">Timetable Clash Validator</h3>
                      <p className="text-[11px] font-semibold text-indigo-100">Live conflict scan across all classes & teachers</p>
                    </div>
                  </div>
                  <button onClick={() => setShowValidateModal(false)} className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 bg-[#F8FAFF] max-h-[70vh] overflow-y-auto space-y-4">
                  {validating ? (
                    <LoadingSpinner size="md" className="py-10" />
                  ) : serverClashes.length === 0 ? (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-2">
                      <CheckCircle className="w-10 h-10 text-emerald-600 mx-auto" />
                      <h4 className="text-base font-black text-emerald-950">Zero Schedule Conflicts Detected!</h4>
                      <p className="text-xs font-bold text-emerald-700">No teacher is double-booked across any day or period.</p>
                    </div>
                  ) : (
                    serverClashes.map((clash, idx) => (
                      <div key={idx} className="bg-white border border-rose-200 rounded-2xl p-4 space-y-2 shadow-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-black text-rose-800 flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-rose-500" /> {clash.teacher}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-black uppercase">
                            {clash.day} · Period {clash.periodNumber}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {(clash.conflictingSlots || []).map((cs: any) => (
                            <div key={cs.id} className="p-2.5 rounded-xl bg-rose-50/60 border border-rose-100 flex items-center justify-between text-xs font-bold text-slate-700">
                              <span>{cs.class?.name}-{cs.class?.section} · {cs.subject?.name}</span>
                              <button
                                type="button"
                                onClick={() => { setShowValidateModal(false); handleDeleteSlot(cs.id); }}
                                className="text-rose-600 hover:underline font-black cursor-pointer"
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="px-6 py-4 bg-white border-t border-indigo-50 flex justify-end">
                  <button onClick={() => setShowValidateModal(false)} className="px-5 py-2 rounded-xl bg-[#5B21B6] text-white text-xs font-black uppercase cursor-pointer">
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ══ DUPLICATE TIMETABLE MODAL ══ */}
          {showDuplicateModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4 animate-fade-in">
              <div className="bg-white rounded-[26px] border border-[#DDD7F3] shadow-2xl w-full max-w-md overflow-hidden">
                <div className="bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-6 py-4 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Copy className="w-5 h-5" />
                    <h3 className="text-base font-black">Duplicate / Copy Schedule</h3>
                  </div>
                  <button onClick={() => setShowDuplicateModal(false)} className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleDuplicateConfirm} className="p-6 space-y-4 bg-[#F8FAFF]">
                  <div className="grid grid-cols-2 gap-2 bg-white p-1 rounded-xl border border-indigo-100">
                    <button
                      type="button"
                      onClick={() => setDupMode("class")}
                      className={`py-2 rounded-lg text-xs font-black cursor-pointer ${dupMode === "class" ? "bg-[#5B21B6] text-white" : "text-slate-600"}`}
                    >
                      Copy to Another Class
                    </button>
                    <button
                      type="button"
                      onClick={() => setDupMode("day")}
                      className={`py-2 rounded-lg text-xs font-black cursor-pointer ${dupMode === "day" ? "bg-[#5B21B6] text-white" : "text-slate-600"}`}
                    >
                      Copy Day → Day
                    </button>
                  </div>

                  <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs font-bold text-[#5B21B6]">
                    Source Class: <strong>{selectedClassObj?.name}-{selectedClassObj?.section}</strong>
                  </div>

                  {dupMode === "class" ? (
                    <div>
                      <label className="label">Target Class</label>
                      <select value={dupTargetClassId} onChange={(e) => setDupTargetClassId(e.target.value)} className="input" required>
                        <option value="">Select Target Class...</option>
                        {classes.filter((c) => c.id !== selectedClassId).map((c) => (
                          <option key={c.id} value={c.id}>{c.name}-{c.section}</option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="label">From Day</label>
                        <select value={dupSourceDay} onChange={(e) => setDupSourceDay(e.target.value)} className="input">
                          {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="label">To Day</label>
                        <select value={dupTargetDay} onChange={(e) => setDupTargetDay(e.target.value)} className="input">
                          {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                    </div>
                  )}

                  <p className="text-[11px] font-semibold text-slate-500">
                    Note: Conflicting teacher slots or already filled periods are automatically skipped safely.
                  </p>

                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setShowDuplicateModal(false)} className="btn-secondary text-xs font-black uppercase">Cancel</button>
                    <button type="submit" disabled={duplicating} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white text-xs font-black uppercase shadow-sm cursor-pointer disabled:opacity-60">
                      {duplicating ? "Copying..." : "Copy Schedule"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ══ FREE TEACHERS FINDER MODAL ══ */}
          {showFreeTeachersModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4 animate-fade-in">
              <div className="bg-white rounded-[26px] border border-[#DDD7F3] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[88vh]">
                <div className="bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-6 py-4 text-white flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2.5">
                    <Users className="w-5 h-5" />
                    <div>
                      <h3 className="text-base font-black">Free Teachers Finder (Substitution Lookup)</h3>
                      <p className="text-[11px] font-semibold text-indigo-100">Instantly inspect which teachers are free vs busy for any day & period</p>
                    </div>
                  </div>
                  <button onClick={() => setShowFreeTeachersModal(false)} className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 bg-[#F8FAFF] border-b border-indigo-100 grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
                  <select value={finderDay} onChange={(e) => setFinderDay(e.target.value)} className="input text-xs font-bold">
                    {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <select value={finderPeriod} onChange={(e) => setFinderPeriod(Number(e.target.value))} className="input text-xs font-bold">
                    {currentPeriods().filter((p) => !p.isBreak).map((p) => (
                      <option key={p.periodNumber} value={p.periodNumber}>{p.label} ({p.startTime}–{p.endTime})</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={finderSearch}
                    onChange={(e) => setFinderSearch(e.target.value)}
                    placeholder="Filter teacher..."
                    className="input text-xs font-bold"
                  />
                </div>

                <div className="flex-1 overflow-y-auto p-5 bg-[#F8FAFF] space-y-2.5 custom-scrollbar">
                  {(() => {
                    const busyMap = getBusyTeacherMap(finderDay, finderPeriod);
                    return teachers
                      .filter((t) => !finderSearch.trim() || (t.user?.name || "").toLowerCase().includes(finderSearch.trim().toLowerCase()))
                      .sort((a, b) => Number(busyMap.has(a.id)) - Number(busyMap.has(b.id)))
                      .map((t) => {
                        const busyReason = busyMap.get(t.id);
                        return (
                          <div key={t.id} className="bg-white p-3.5 rounded-2xl border border-indigo-100 flex items-center justify-between gap-3">
                            <div>
                              <div className="text-sm font-black text-[#1E1B4B]">{t.user?.name}</div>
                              <div className="text-[11px] font-bold text-slate-400">{t.employeeId || "Staff"} · {t.specialization || "General"}</div>
                            </div>
                            {busyReason ? (
                              <span className="px-3 py-1 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-black">
                                Busy · {busyReason}
                              </span>
                            ) : (
                              <span className="px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-black">
                                Free / Available
                              </span>
                            )}
                          </div>
                        );
                      });
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* ══ AUTO GENERATE MODAL ══ */}
          {showAutoModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4 animate-fade-in">
              <div className="bg-white rounded-[26px] border border-[#DDD7F3] shadow-2xl w-full max-w-md overflow-hidden">
                <div className="bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-6 py-4 text-white flex items-center justify-between">
                  <h3 className="text-base font-black flex items-center gap-2">
                    <Wand2 className="w-5 h-5" /> Auto Generate Timetable
                  </h3>
                  <button onClick={() => setShowAutoModal(false)} className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-4 bg-[#F8FAFF]">
                  <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100">
                    <p className="text-xs font-bold text-[#1E1B4B] leading-relaxed">
                      <strong>How it works:</strong> Reads all Class → Subject → Teacher assignments from the Subjects module and your Period Settings (PRIMARY & HIGHER), then builds a clash-free Monday–Saturday timetable.
                    </p>
                  </div>

                  <label className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-indigo-100 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={clearExisting}
                      onChange={(e) => setClearExisting(e.target.checked)}
                      className="w-4 h-4 text-[#5B21B6] rounded"
                    />
                    <div>
                      <span className="text-sm font-black text-[#1E1B4B] block">Clear existing timetable first</span>
                      <span className="text-[11px] font-semibold text-slate-400">If unchecked, fills only empty slots</span>
                    </div>
                  </label>

                  {clearExisting && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                      Warning: This will replace all existing timetable entries across classes.
                    </div>
                  )}

                  <div className="flex gap-3 justify-end pt-2">
                    <button type="button" onClick={() => setShowAutoModal(false)} className="btn-secondary text-xs font-black uppercase">Cancel</button>
                    <button
                      type="button"
                      onClick={handleAutoGenerate}
                      disabled={generating}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white text-xs font-black uppercase shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {generating ? (
                        <><RefreshCw className="w-4 h-4 animate-spin" /> Generating...</>
                      ) : (
                        <><Wand2 className="w-4 h-4" /> Generate Now</>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* ══ SAVE TIMETABLE TEMPLATE MODAL ══ */}
          {showSaveTemplateModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4 animate-fade-in">
              <div className="bg-white rounded-[26px] border border-[#DDD7F3] shadow-2xl w-full max-w-lg overflow-hidden">
                <div className="bg-gradient-to-r from-[#0D9488] to-[#0891B2] px-6 py-4 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Bookmark className="w-5 h-5" />
                    <div>
                      <h3 className="text-base font-black">Save Timetable as Template</h3>
                      <p className="text-[11px] font-semibold text-teal-100">
                        Create a reusable snapshot without affecting the live schedule
                      </p>
                    </div>
                  </div>
                  <button onClick={() => setShowSaveTemplateModal(false)} className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSaveTemplate} className="p-6 space-y-4 bg-[#F8FAFF]">
                  <div>
                    <label className="label">Save Scope</label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setTplScope("SCHOOL");
                          setTplName(`Regular School Timetable ${new Date().getFullYear()}`);
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          tplScope === "SCHOOL"
                            ? "bg-teal-50 border-[#0D9488] ring-2 ring-[#0D9488]/20"
                            : "bg-white border-indigo-100 hover:border-teal-300"
                        }`}
                      >
                        <div className="text-xs font-black text-[#1E1B4B]">Full School Snapshot</div>
                        <div className="text-[10.5px] font-semibold text-slate-500 mt-0.5">
                          All classes ({allSlots.length} periods) + Bell timings
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTplScope("CLASS");
                          setTplName(`${selectedClassLabel} Schedule`);
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          tplScope === "CLASS"
                            ? "bg-violet-50 border-[#5B21B6] ring-2 ring-[#5B21B6]/20"
                            : "bg-white border-indigo-100 hover:border-indigo-300"
                        }`}
                      >
                        <div className="text-xs font-black text-[#1E1B4B]">Current Class Only</div>
                        <div className="text-[10.5px] font-semibold text-slate-500 mt-0.5">
                          Only {selectedClassLabel} ({Object.values(classTimetable).flat().length} periods)
                        </div>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="label">Template Name</label>
                    <input
                      type="text"
                      required
                      value={tplName}
                      onChange={(e) => setTplName(e.target.value)}
                      placeholder="e.g. Regular Term-1, Summer Half-Day Schedule"
                      className="input text-xs font-bold"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {["Regular Academic", "Summer Half-Day", "Exam Revision", "Rainy Day Schedule"].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setTplName(tplScope === "CLASS" ? `${selectedClassLabel} - ${preset}` : preset)
                          }
                          className="px-2.5 py-1 rounded-lg bg-white border border-indigo-100 text-[10.5px] font-bold text-slate-600 hover:text-[#0F766E] hover:border-teal-300 cursor-pointer"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="label">Category Tag</label>
                    <div className="flex flex-wrap gap-1.5">
                      {["Regular", "Summer", "Exam Prep", "Backup", "Custom"].map((tagOpt) => (
                        <button
                          key={tagOpt}
                          type="button"
                          onClick={() => setTplTag(tagOpt)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                            tplTag === tagOpt
                              ? "bg-[#0D9488] text-white border-[#0D9488] shadow-xs"
                              : "bg-white text-slate-600 border-indigo-100 hover:border-teal-300"
                          }`}
                        >
                          {tagOpt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="label">Notes (Optional)</label>
                    <input
                      type="text"
                      value={tplDesc}
                      onChange={(e) => setTplDesc(e.target.value)}
                      placeholder="e.g. Morning 8:30 AM to 1:00 PM half-day schedule"
                      className="input text-xs font-semibold"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setShowSaveTemplateModal(false)} className="btn-secondary text-xs font-black uppercase">
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingTemplate}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#0891B2] text-white text-xs font-black uppercase shadow-sm cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      {savingTemplate ? <LoadingSpinner size="sm" /> : <><Save className="w-3.5 h-3.5" /> Save Template</>}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ══ APPLY TEMPLATE CONFIRMATION MODAL ══ */}
          {applyTargetTpl && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4 animate-fade-in">
              <div className="bg-white rounded-[26px] border border-[#DDD7F3] shadow-2xl w-full max-w-md overflow-hidden">
                <div className="bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-6 py-4 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <RotateCcw className="w-5 h-5" />
                    <div>
                      <h3 className="text-base font-black">Apply Timetable Template</h3>
                      <p className="text-[11px] font-semibold text-indigo-100 truncate max-w-[260px]">
                        {applyTargetTpl.name}
                      </p>
                    </div>
                  </div>
                  <button onClick={() => setApplyTargetTpl(null)} className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-4 bg-[#F8FAFF]">
                  <div className="p-3.5 rounded-2xl bg-indigo-50/80 border border-indigo-100 text-xs font-bold text-[#1E1B4B] space-y-1">
                    <div>
                      Scope: <strong>{applyTargetTpl.scope === "CLASS" ? `Class Template (${applyTargetTpl.sourceClassLabel})` : "Full School Timetable"}</strong>
                    </div>
                    <div>
                      Contains: <strong>{applyTargetTpl.totalSlots || 0} Periods</strong> across <strong>{applyTargetTpl.classesCount || 0} Classes</strong>
                    </div>
                  </div>

                  {applyTargetTpl.scope === "CLASS" ? (
                    <div>
                      <label className="label">Target Class to Apply</label>
                      <select
                        value={applyTargetClassId}
                        onChange={(e) => setApplyTargetClassId(e.target.value)}
                        className="input text-xs font-black"
                      >
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}{c.section ? `-${c.section}` : ""}
                          </option>
                        ))}
                      </select>
                      <p className="text-[10.5px] font-semibold text-slate-500 mt-1">
                        Subjects are automatically matched by name, and teacher clashes with other classes are prevented safely.
                      </p>
                    </div>
                  ) : (
                    <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-indigo-100 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={applyPeriodConfig}
                        onChange={(e) => setApplyPeriodConfig(e.target.checked)}
                        className="w-4 h-4 text-[#5B21B6] rounded"
                      />
                      <div>
                        <span className="text-xs font-black text-[#1E1B4B] block">Restore Bell Schedule Timings too</span>
                        <span className="text-[10.5px] font-semibold text-slate-400">Applies saved Primary &amp; Higher period start/end times</span>
                      </div>
                    </label>
                  )}

                  <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={autoBackupBeforeApply}
                      onChange={(e) => setAutoBackupBeforeApply(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded"
                    />
                    <div>
                      <span className="text-xs font-black text-emerald-900 block">Auto-Backup Current Live Timetable First</span>
                      <span className="text-[10.5px] font-semibold text-emerald-700">Saves current schedule safely before applying this template</span>
                    </div>
                  </label>

                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setApplyTargetTpl(null)} className="btn-secondary text-xs font-black uppercase">
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmApplyTemplate}
                      disabled={applyingTemplate || (applyTargetTpl.scope === "CLASS" && !applyTargetClassId)}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white text-xs font-black uppercase shadow-sm cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      {applyingTemplate ? <LoadingSpinner size="sm" /> : <><RotateCcw className="w-3.5 h-3.5" /> Apply Now</>}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══ TEMPLATE PREVIEW MODAL ══ */}
          {previewTpl && (() => {
            const classOpts = getTemplateClassOptions(previewTpl);
            const activeClassOpt = classOpts.find((c) => c.id === previewClassId) || classOpts[0];
            const bellCat = resolveClassCategory(activeClassOpt?.name || previewTpl.sourceClassLabel || "");
            const tplPeriodsRaw: PeriodConfig[] = Array.isArray(previewTpl.periodsSnapshot)
              ? previewTpl.periodsSnapshot
                  .filter((p: any) => p.category === bellCat)
                  .sort((a: any, b: any) => a.periodNumber - b.periodNumber)
              : [];
            const previewPeriods = tplPeriodsRaw.length > 0 ? tplPeriodsRaw : getPeriodsForCategory(bellCat);
            const previewSlots = (Array.isArray(previewTpl.slotsSnapshot) ? previewTpl.slotsSnapshot : []).filter(
              (s: any) => !activeClassOpt || s.classId === activeClassOpt.id
            );

            return (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-fade-in">
                <div className="bg-white rounded-[26px] border border-[#DDD7F3] shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]">
                  <div className="bg-gradient-to-r from-[#1E1B4B] via-[#312E81] to-[#5B21B6] px-6 py-4 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <div>
                      <h3 className="text-base font-black flex items-center gap-2">
                        <Eye className="w-5 h-5" /> Preview: {previewTpl.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-indigo-200">
                        {previewTpl.tag} &bull; {previewTpl.classesCount} Classes &bull; {previewTpl.totalSlots} Periods
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {classOpts.length > 1 && (
                        <select
                          value={activeClassOpt?.id || ""}
                          onChange={(e) => setPreviewClassId(e.target.value)}
                          className="bg-white text-[#1E1B4B] rounded-xl px-3 py-1.5 text-xs font-black outline-none cursor-pointer"
                        >
                          {classOpts.map((c) => (
                            <option key={c.id} value={c.id}>{c.label}</option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        onClick={() => printTemplateSheet(previewTpl, activeClassOpt?.id)}
                        className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" /> Print A4
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const target = previewTpl;
                          setPreviewTpl(null);
                          openApplyTemplateModal(target);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-white text-[#5B21B6] text-xs font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Apply
                      </button>
                      <button onClick={() => setPreviewTpl(null)} className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-auto p-4 bg-[#F8FAFF]">
                    <div className="bg-white rounded-2xl border border-[#DDD7F3] overflow-auto">
                      <table className="w-full border-collapse min-w-[780px] text-xs">
                        <thead>
                          <tr className="bg-gradient-to-r from-[#6D38EA] to-[#5B21B6] text-white">
                            <th className="px-3 py-2.5 text-left font-black uppercase w-24 border-r border-white/15">Day</th>
                            {previewPeriods.map((p) => (
                              <th key={p.periodNumber} className={`px-2 py-2 text-center border-l border-white/15 ${p.isBreak ? "bg-amber-600/80 w-16" : ""}`}>
                                <div className="font-black uppercase text-[10.5px]">{p.label}</div>
                                <div className="text-[9px] opacity-80">{p.startTime}–{p.endTime}</div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {DAYS.map((day, dIdx) => {
                            const daySlots = previewSlots.filter((s: any) => s.day === day);
                            return (
                              <tr key={day} className={dIdx % 2 === 0 ? "bg-white" : "bg-[#FAF9FF]"}>
                                <td className="px-3 py-2.5 font-black text-[#1E1B4B] border-r border-b border-indigo-100">{day.slice(0, 3)}</td>
                                {previewPeriods.map((p) => {
                                  if (p.isBreak) {
                                    return (
                                      <td key={p.periodNumber} className="px-1 py-2 text-center bg-amber-50/50 border-l border-b border-indigo-100 text-[9.5px] font-black text-amber-700">
                                        {p.label}
                                      </td>
                                    );
                                  }
                                  const slot = daySlots.find((s: any) => s.periodNumber === p.periodNumber);
                                  return (
                                    <td key={p.periodNumber} className="p-1.5 border-l border-b border-indigo-100 text-center">
                                      {slot ? (
                                        <div className="rounded-lg px-2 py-1.5 bg-[#F5F3FF] border border-[#DDD6FE]">
                                          <div className="font-black text-[11px] text-[#5B21B6] truncate">{slot.subjectName || "Subject"}</div>
                                          <div className="text-[9.5px] font-bold text-slate-600 truncate">{slot.teacherName || "Unassigned"}</div>
                                        </div>
                                      ) : (
                                        <span className="text-slate-300 font-bold">—</span>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};

export default TimetablePage;
