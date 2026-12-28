import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  LayoutGrid,
  UserCheck,
  Printer,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  Shuffle,
  Search,
  ArrowLeftRight,
  Phone,
  AlertTriangle,
  Sparkles,
  FileSpreadsheet,
  ClipboardList,
  ShieldCheck,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { formatExamOptionLabel } from '../../utils/formatters';
import { sortClasses } from '../../utils/sortClasses';
import { getEffectiveSchoolName, getEffectiveSchoolAddress } from '../../config/branding';

interface ExamHall {
  id: string;
  name: string;
  code?: string | null;
  building?: string | null;
  floor?: string | null;
  rows: number;
  benchesPerRow: number;
  studentsPerBench: number;
  capacity: number;
  isActive: boolean;
  notes?: string | null;
}

interface AllocationRow {
  id: string;
  examId: string;
  hallId: string;
  studentId: string;
  rowNumber: number;
  columnNumber: number;
  benchNumber: number;
  seatPosition: 'LEFT' | 'CENTER' | 'RIGHT';
  seatLabel: string;
  hall?: ExamHall;
  student?: {
    id: string;
    rollNo: string;
    user?: { id: string; name: string; photoUrl?: string | null; phone?: string | null };
    class?: { id: string; name: string; section: string; classTeacherId?: string | null };
  };
}

interface DutyRow {
  id: string;
  examId: string;
  hallId: string;
  teacherId: string;
  examDate: string;
  session: 'FN' | 'AN' | 'FULL' | string;
  startTime?: string | null;
  endTime?: string | null;
  role: string;
  notes?: string | null;
  hall?: ExamHall;
  teacher?: {
    id: string;
    employeeId?: string;
    user?: { id: string; name: string; phone?: string | null; photoUrl?: string | null };
  };
}

type SubTab = 'halls' | 'allocate' | 'duties' | 'reports';
type AllocationStrategy = 'INTERLEAVE_CLASSES' | 'ROLL_NO_SEQUENTIAL' | 'ALTERNATE_SEAT_SKIP' | 'MIXED_RANDOM';

const CLASS_PALETTE = [
  { bg: 'bg-[#EEF2FF]', border: 'border-[#4F46E5]/40', text: 'text-[#1E1B4B]', dot: 'bg-[#0E2666]', hex: '#0E2666', soft: '#EEF2FF' },
  { bg: 'bg-teal-50', border: 'border-teal-400/60', text: 'text-teal-900', dot: 'bg-teal-600', hex: '#0D9488', soft: '#F0FDFA' },
  { bg: 'bg-amber-50', border: 'border-amber-400/60', text: 'text-amber-900', dot: 'bg-amber-500', hex: '#D97706', soft: '#FFFBEB' },
  { bg: 'bg-rose-50', border: 'border-rose-400/60', text: 'text-rose-900', dot: 'bg-rose-600', hex: '#E11D48', soft: '#FFF1F2' },
  { bg: 'bg-violet-50', border: 'border-violet-400/60', text: 'text-violet-900', dot: 'bg-violet-600', hex: '#7C3AED', soft: '#F5F3FF' },
  { bg: 'bg-emerald-50', border: 'border-emerald-400/60', text: 'text-emerald-900', dot: 'bg-emerald-600', hex: '#059669', soft: '#ECFDF5' },
  { bg: 'bg-sky-50', border: 'border-sky-400/60', text: 'text-sky-900', dot: 'bg-sky-600', hex: '#0284C7', soft: '#F0F9FF' },
  { bg: 'bg-orange-50', border: 'border-orange-400/60', text: 'text-orange-900', dot: 'bg-orange-600', hex: '#EA580C', soft: '#FFF7ED' },
];

const STRATEGY_OPTIONS: Array<{
  key: AllocationStrategy;
  label: string;
  desc: string;
  badge?: string;
}> = [
  {
    key: 'INTERLEAVE_CLASSES',
    label: 'Interleave Classes',
    desc: 'Alternates classes on each bench so classmates do not sit side-by-side.',
    badge: 'Anti-Copy',
  },
  {
    key: 'ROLL_NO_SEQUENTIAL',
    label: 'Roll No. Sequential',
    desc: 'Places students neatly in class and roll number order.',
  },
  {
    key: 'ALTERNATE_SEAT_SKIP',
    label: 'Alternate Empty Seat',
    desc: 'Leaves spacing between candidates on every bench for Board / JEE style.',
    badge: 'Spaced',
  },
  {
    key: 'MIXED_RANDOM',
    label: 'Mixed Random',
    desc: 'Shuffles selected classes randomly across all benches.',
  },
];

const escapeHtml = (val: unknown): string =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatDateShort = (raw?: string | null): string => {
  if (!raw) return '-';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const getSeatPositions = (spb: number): Array<'LEFT' | 'CENTER' | 'RIGHT'> => {
  if (spb <= 1) return ['CENTER'];
  if (spb === 2) return ['LEFT', 'RIGHT'];
  return ['LEFT', 'CENTER', 'RIGHT'];
};

const SEAT_POS_ORDER: Record<string, number> = { LEFT: 0, CENTER: 1, RIGHT: 2 };

const naturalSort = (a: string, b: string): number =>
  String(a || '').localeCompare(String(b || ''), undefined, {
    numeric: true,
    sensitivity: 'base',
  });

const extractArray = (res: any): any[] => {
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res)) return res;
  return [];
};

const extractObject = (res: any, probeKey: string): Record<string, any> => {
  const d = res?.data;
  if (d && typeof d === 'object' && !Array.isArray(d)) {
    if (probeKey in d) return d;
    if (d.data && typeof d.data === 'object' && !Array.isArray(d.data)) return d.data;
  }
  return {};
};

export const ExamHallAllocationPage: React.FC<{ exams: any[] }> = ({ exams }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const [subTab, setSubTab] = useState<SubTab>(isAdmin ? 'allocate' : 'duties');
  const [selectedExamId, setSelectedExamId] = useState<string>(() => exams[0]?.id || '');

  // Master data
  const [halls, setHalls] = useState<ExamHall[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loadingMaster, setLoadingMaster] = useState(false);

  // Selected exam allocation data
  const [allocations, setAllocations] = useState<AllocationRow[]>([]);
  const [duties, setDuties] = useState<DutyRow[]>([]);
  const [myDuties, setMyDuties] = useState<any[]>([]);
  const [summary, setSummary] = useState<{
    totalAllocated: number;
    usedCapacity: number;
    byHall: Array<{ hallId: string; hallName: string; count: number; classes: Record<string, { count: number; rollMin: string; rollMax: string }> }>;
    byClass: Array<{ classLabel: string; count: number }>;
  }>({ totalAllocated: 0, usedCapacity: 0, byHall: [], byClass: [] });
  const [loadingExamData, setLoadingExamData] = useState(false);

  // Hall Master Form Modal
  const [showHallForm, setShowHallForm] = useState(false);
  const [editingHall, setEditingHall] = useState<ExamHall | null>(null);
  const [hallForm, setHallForm] = useState({
    name: '',
    code: '',
    building: 'Main Block',
    floor: 'Ground Floor',
    rows: 5,
    benchesPerRow: 3,
    studentsPerBench: 2,
    isActive: true,
    notes: '',
  });
  const [savingHall, setSavingHall] = useState(false);

  // Auto-Allocate Controls
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [selectedHallIds, setSelectedHallIds] = useState<string[]>([]);
  const [strategy, setStrategy] = useState<AllocationStrategy>('INTERLEAVE_CLASSES');
  const [allocating, setAllocating] = useState(false);
  const [dryRunResult, setDryRunResult] = useState<any | null>(null);

  // Visual Seating Grid State
  const [activeHallId, setActiveHallId] = useState<string>('');
  const [seatSearch, setSeatSearch] = useState('');
  const [swapPick, setSwapPick] = useState<AllocationRow | null>(null);
  const [swapping, setSwapping] = useState(false);

  // Duties Controls
  const [dutyDate, setDutyDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [dutySession, setDutySession] = useState<'FN' | 'AN' | 'FULL'>('FN');
  const [dutyStartTime, setDutyStartTime] = useState('09:30 AM');
  const [dutyEndTime, setDutyEndTime] = useState('12:30 PM');
  const [dutyRole, setDutyRole] = useState<'INVIGILATOR' | 'CHIEF' | 'RELIEVER'>('INVIGILATOR');
  const [dutyHallId, setDutyHallId] = useState('');
  const [dutyTeacherId, setDutyTeacherId] = useState('');
  const [avoidOwnCT, setAvoidOwnCT] = useState(true);
  const [assigningDuty, setAssigningDuty] = useState(false);

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || null,
    [exams, selectedExamId]
  );

  // Keep selectedExamId valid when exams finish loading
  useEffect(() => {
    if (!selectedExamId && exams.length > 0) {
      setSelectedExamId(exams[0].id);
    }
  }, [exams, selectedExamId]);

  const fetchMasterData = async () => {
    setLoadingMaster(true);
    try {
      const [hallsRes, classesRes, teachersRes]: any = await Promise.all([
        api.get(`/api/exam-halls?includeInactive=${isAdmin ? 'true' : 'false'}`),
        api.get('/api/classes').catch(() => ({ data: [] })),
        isAdmin ? api.get('/api/teachers?limit=500').catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
      ]);
      const hList: ExamHall[] = extractArray(hallsRes).sort((a, b) => naturalSort(a.name, b.name));
      setHalls(hList);
      const activeIds = new Set(hList.filter((h) => h.isActive).map((h) => h.id));
      setSelectedHallIds((prev) => {
        const kept = prev.filter((id) => activeIds.has(id));
        return kept.length > 0 ? kept : Array.from(activeIds);
      });
      const cList = extractArray(classesRes);
      setClasses(sortClasses(cList));
      const tList = extractArray(teachersRes);
      setTeachers(tList);
      setDutyHallId((prev) => {
        if (prev && hList.some((h) => h.id === prev)) return prev;
        return hList[0]?.id || '';
      });
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to load hall allocation data');
    } finally {
      setLoadingMaster(false);
    }
  };

  const fetchExamAllocations = async (examId: string) => {
    if (!examId) {
      setAllocations([]);
      setDuties([]);
      setSummary({ totalAllocated: 0, usedCapacity: 0, byHall: [], byClass: [] });
      return;
    }
    setLoadingExamData(true);
    try {
      const res: any = await api.get(`/api/exam-halls/exam/${examId}/allocations`);
      const payload = extractObject(res, 'allocations');
      const nextAllocs: AllocationRow[] = Array.isArray(payload.allocations) ? payload.allocations : [];
      setAllocations(nextAllocs);
      setDuties(Array.isArray(payload.duties) ? payload.duties : []);
      setSummary(payload.summary || { totalAllocated: 0, usedCapacity: 0, byHall: [], byClass: [] });
      // Do NOT overwrite full hall list (which may contain inactive halls for admins)
      if (Array.isArray(payload.halls) && payload.halls.length > 0) {
        setHalls((prev) => (prev.length > 0 ? prev : payload.halls));
      }
      const firstUsedHall = nextAllocs[0]?.hallId || payload.halls?.[0]?.id || '';
      setActiveHallId((prev) => {
        if (prev && nextAllocs.some((a) => a.hallId === prev)) return prev;
        return firstUsedHall;
      });
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to load seating allocations');
    } finally {
      setLoadingExamData(false);
    }
  };

  const fetchMyDuties = async () => {
    try {
      const res: any = await api.get('/api/exam-halls/my-duties');
      setMyDuties(extractArray(res));
    } catch {
      setMyDuties([]);
    }
  };

  useEffect(() => {
    fetchMasterData();
    if (!isAdmin) {
      fetchMyDuties();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedExamId) {
      fetchExamAllocations(selectedExamId);
      setDryRunResult(null);
      setSwapPick(null);
      const ex = exams.find((e) => e.id === selectedExamId);
      if (ex?.examDate) {
        try {
          setDutyDate(new Date(ex.examDate).toISOString().split('T')[0]);
        } catch {}
      }
      if (ex?.classes?.length > 0) {
        setSelectedClassIds(ex.classes.map((c: any) => c.id));
      } else {
        setSelectedClassIds([]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedExamId]);

  // Color mapping per class label across halls
  const classColorMap = useMemo(() => {
    const labels = Array.from(
      new Set(
        allocations.map((a) =>
          a.student?.class ? `${a.student.class.name}-${a.student.class.section}` : 'Unassigned'
        )
      )
    ).sort();
    const map = new Map<string, (typeof CLASS_PALETTE)[number]>();
    labels.forEach((lbl, idx) => map.set(lbl, CLASS_PALETTE[idx % CLASS_PALETTE.length]));
    return map;
  }, [allocations]);

  // Capacity & student count calculation for live bar
  const selectedStudentsCount = useMemo(() => {
    return classes
      .filter((c) => selectedClassIds.includes(c.id))
      .reduce((sum, c) => sum + (Number(c._count?.students ?? c.studentCount ?? 0) || 0), 0);
  }, [classes, selectedClassIds]);

  const selectedSeatsCount = useMemo(() => {
    return halls
      .filter((h) => selectedHallIds.includes(h.id))
      .reduce((sum, h) => {
        if (strategy === 'ALTERNATE_SEAT_SKIP') {
          const spbEff = h.studentsPerBench === 3 ? 2 : 1;
          return sum + h.rows * h.benchesPerRow * spbEff;
        }
        return sum + (Number(h.capacity) || h.rows * h.benchesPerRow * h.studentsPerBench);
      }, 0);
  }, [halls, selectedHallIds, strategy]);

  const capacityBuffer = selectedSeatsCount - selectedStudentsCount;

  // Halls that have allocations for the current exam
  const allocatedHallList = useMemo(() => {
    const ids = new Set(allocations.map((a) => a.hallId));
    return halls.filter((h) => ids.has(h.id)).sort((a, b) => naturalSort(a.name, b.name));
  }, [halls, allocations]);

  const currentHallObj = useMemo(
    () => halls.find((h) => h.id === activeHallId) || allocatedHallList[0] || halls[0] || null,
    [halls, activeHallId, allocatedHallList]
  );

  const currentHallSeatLookup = useMemo(() => {
    const map = new Map<string, AllocationRow>();
    if (!currentHallObj) return map;
    for (const a of allocations) {
      if (a.hallId === currentHallObj.id) {
        map.set(`${a.rowNumber}-${a.columnNumber}-${a.seatPosition}`, a);
      }
    }
    return map;
  }, [allocations, currentHallObj]);

  const matchingSearchCount = useMemo(() => {
    const q = seatSearch.trim().toLowerCase();
    if (!q) return 0;
    return allocations.filter(
      (a) =>
        (a.student?.user?.name || '').toLowerCase().includes(q) ||
        (a.student?.rollNo || '').toLowerCase().includes(q)
    ).length;
  }, [allocations, seatSearch]);

  // ── Hall Master Actions ──
  const openCreateHall = () => {
    setEditingHall(null);
    setHallForm({
      name: '',
      code: '',
      building: 'Main Block',
      floor: 'Ground Floor',
      rows: 5,
      benchesPerRow: 3,
      studentsPerBench: 2,
      isActive: true,
      notes: '',
    });
    setShowHallForm(true);
  };

  const openEditHall = (hall: ExamHall) => {
    setEditingHall(hall);
    setHallForm({
      name: hall.name,
      code: hall.code || '',
      building: hall.building || '',
      floor: hall.floor || '',
      rows: hall.rows,
      benchesPerRow: hall.benchesPerRow,
      studentsPerBench: hall.studentsPerBench,
      isActive: hall.isActive !== false,
      notes: hall.notes || '',
    });
    setShowHallForm(true);
  };

  const handleSaveHall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hallForm.name.trim()) return toast.error('Hall name is required');
    setSavingHall(true);
    try {
      if (editingHall) {
        await api.put(`/api/exam-halls/${editingHall.id}`, hallForm);
        toast.success('Exam hall updated!');
      } else {
        await api.post('/api/exam-halls', hallForm);
        toast.success('Exam hall created!');
      }
      setShowHallForm(false);
      await fetchMasterData();
      if (selectedExamId) await fetchExamAllocations(selectedExamId);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save exam hall');
    } finally {
      setSavingHall(false);
    }
  };

  const handleDeleteHall = async (hall: ExamHall) => {
    if (!window.confirm(`Delete "${hall.name}"? Existing seat allocations in this hall will be removed.`)) return;
    try {
      await api.delete(`/api/exam-halls/${hall.id}`);
      toast.success('Exam hall deleted');
      await fetchMasterData();
      if (selectedExamId) await fetchExamAllocations(selectedExamId);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete hall');
    }
  };

  const handleImportFromClasses = async () => {
    const tid = toast.loading('Importing rooms from classes...');
    try {
      const res: any = await api.post('/api/exam-halls/import-from-classes');
      const d = extractObject(res, 'createdCount');
      const msg =
        typeof d.createdCount === 'number'
          ? d.createdCount > 0
            ? `Imported ${d.createdCount} exam hall(s) (${d.skippedCount || 0} already existed).`
            : `All ${d.skippedCount || 0} class room(s) already exist in Hall Master.`
          : 'Imported halls successfully!';
      toast.success(msg, { id: tid });
      await fetchMasterData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Import failed', { id: tid });
    }
  };

  // ── Auto-Allocate Actions ──
  const runAllocation = async (dryRun: boolean) => {
    if (!selectedExamId) return toast.error('Please select an exam');
    if (selectedClassIds.length === 0) return toast.error('Select at least one class');
    if (selectedHallIds.length === 0) return toast.error('Select at least one exam hall');
    if (
      !dryRun &&
      allocations.length > 0 &&
      !window.confirm(
        `This exam already has ${allocations.length} seated student(s). Generating a new plan will replace the entire current seating for this exam. Continue?`
      )
    ) {
      return;
    }
    setAllocating(true);
    const tid = toast.loading(dryRun ? 'Calculating seating preview...' : 'Allocating seats...');
    try {
      const res: any = await api.post('/api/exam-halls/auto-allocate', {
        examId: selectedExamId,
        hallIds: selectedHallIds,
        classIds: selectedClassIds,
        strategy,
        dryRun,
      });
      const d = extractObject(res, 'assignedCount');
      if (dryRun) {
        setDryRunResult(Object.keys(d).length > 0 ? d : null);
        toast.success('Preview ready! Review below before saving.', { id: tid });
      } else {
        setDryRunResult(null);
        const msg =
          typeof d.assignedCount === 'number'
            ? `Allocated ${d.assignedCount} student(s) across ${selectedHallIds.length} hall(s)!`
            : 'Seats allocated successfully!';
        toast.success(msg, { id: tid });
        await fetchExamAllocations(selectedExamId);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Allocation failed', { id: tid });
    } finally {
      setAllocating(false);
    }
  };

  const handleClearAllocations = async () => {
    if (!selectedExamId) return;
    if (!window.confirm('Clear ALL seating allocations for this exam?')) return;
    try {
      await api.delete(`/api/exam-halls/exam/${selectedExamId}/allocations`);
      toast.success('All seating allocations cleared');
      setSwapPick(null);
      await fetchExamAllocations(selectedExamId);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to clear allocations');
    }
  };

  const handleSeatClick = async (alloc: AllocationRow) => {
    if (!isAdmin || swapping) return;
    if (!swapPick) {
      setSwapPick(alloc);
      return;
    }
    if (swapPick.id === alloc.id) {
      setSwapPick(null);
      return;
    }
    setSwapping(true);
    const tid = toast.loading('Swapping seats...');
    try {
      await api.post('/api/exam-halls/swap-seats', {
        examId: selectedExamId,
        allocationIdA: swapPick.id,
        allocationIdB: alloc.id,
      });
      toast.success(
        `Swapped ${swapPick.student?.user?.name || 'Student 1'} ↔ ${alloc.student?.user?.name || 'Student 2'}`,
        { id: tid }
      );
      setSwapPick(null);
      await fetchExamAllocations(selectedExamId);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Swap failed', { id: tid });
    } finally {
      setSwapping(false);
    }
  };

  // ── Duty Actions ──
  const handleAssignDuty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId || !dutyHallId || !dutyTeacherId || !dutyDate) {
      return toast.error('Select hall, teacher, and exam date');
    }
    setAssigningDuty(true);
    try {
      await api.post('/api/exam-halls/duties', {
        examId: selectedExamId,
        hallId: dutyHallId,
        teacherId: dutyTeacherId,
        examDate: dutyDate,
        session: dutySession,
        startTime: dutyStartTime,
        endTime: dutyEndTime,
        role: dutyRole,
      });
      toast.success('Invigilator duty assigned!');
      setDutyTeacherId('');
      await fetchExamAllocations(selectedExamId);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to assign duty');
    } finally {
      setAssigningDuty(false);
    }
  };

  const handleAutoAssignDuties = async () => {
    if (!selectedExamId || !dutyDate) return toast.error('Select exam and date first');
    setAssigningDuty(true);
    const tid = toast.loading('Auto-assigning invigilators...');
    try {
      const res: any = await api.post('/api/exam-halls/duties/auto-assign', {
        examId: selectedExamId,
        examDate: dutyDate,
        session: dutySession,
        startTime: dutyStartTime,
        endTime: dutyEndTime,
        avoidOwnClassTeacher: avoidOwnCT,
        hallIds: allocatedHallList.length > 0 ? allocatedHallList.map((h) => h.id) : selectedHallIds,
      });
      const d = extractObject(res, 'assignedCount');
      const msg =
        typeof d.assignedCount === 'number'
          ? d.assignedCount > 0
            ? `Auto-assigned ${d.assignedCount} invigilator(s)${d.skippedCount ? ` (${d.skippedCount} skipped)` : ''}.`
            : 'All selected halls are already covered or no free teachers are available.'
          : 'Auto-assigned invigilators!';
      toast.success(msg, { id: tid });
      await fetchExamAllocations(selectedExamId);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Auto-assign failed', { id: tid });
    } finally {
      setAssigningDuty(false);
    }
  };

  const handleDeleteDuty = async (id: string) => {
    try {
      await api.delete(`/api/exam-halls/duties/${id}`);
      toast.success('Duty removed');
      await fetchExamAllocations(selectedExamId);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to remove duty');
    }
  };

  // ── Isolated A4 Print Helpers ──
  const openPrintIframe = (title: string, bodyHtml: string, landscape = false) => {
    const old = document.getElementById('jy-hall-print-iframe');
    if (old) old.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'jy-hall-print-iframe';
    iframe.style.cssText =
      'position:fixed;top:0;left:0;width:210mm;height:297mm;border:0;opacity:0;pointer-events:none;z-index:-9999;';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument;
    const win = iframe.contentWindow;
    if (!doc || !win) return;

    doc.open();
    doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: 10mm; }
    * { box-sizing: border-box; }
    body { font-family: "Segoe UI", Arial, sans-serif; color: #0F172A; margin: 0; padding: 0; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .page { page-break-after: always; break-after: page; padding: 4mm 0; }
    .page:last-child { page-break-after: auto; break-after: auto; }
    .hdr { text-align: center; border-bottom: 2.5px solid #0E2666; padding-bottom: 6px; margin-bottom: 10px; }
    .hdr h1 { margin: 0; font-size: 18px; color: #0E2666; letter-spacing: 0.4px; text-transform: uppercase; }
    .hdr p { margin: 2px 0 0; font-size: 11px; color: #475569; font-weight: 600; }
    .hall-banner { background: #0E2666; color: #fff; padding: 10px 16px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .hall-banner .title { font-size: 26px; font-weight: 900; letter-spacing: 0.6px; }
    .hall-banner .meta { font-size: 12px; color: #FDE68A; font-weight: 700; text-align: right; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 11px; }
    tr { page-break-inside: avoid; break-inside: avoid; }
    th { background: #EEF2FF; color: #0E2666; border: 1px solid #94A3B8; padding: 6px 8px; text-align: left; font-weight: 800; text-transform: uppercase; font-size: 10px; }
    td { border: 1px solid #CBD5E1; padding: 5px 8px; vertical-align: middle; }
    .center { text-align: center; }
    .bold { font-weight: 800; }
    .sig-row { display: flex; justify-content: space-between; margin-top: 28px; font-size: 11px; font-weight: 700; }
    .sig-box { width: 30%; text-align: center; border-top: 1.5px solid #334155; padding-top: 5px; }
    .bench-grid { display: grid; gap: 8px; margin-top: 10px; }
    .bench { border: 1.5px solid #0E2666; border-radius: 6px; overflow: hidden; break-inside: avoid; }
    .bench-hd { background: #0E2666; color: #FDE68A; font-size: 9px; font-weight: 800; padding: 2px 6px; text-align: center; }
    .bench-seats { display: flex; }
    .seat { flex: 1; padding: 5px 4px; border-right: 1px solid #CBD5E1; text-align: center; min-height: 44px; font-size: 9px; }
    .seat:last-child { border-right: none; }
    .seat .roll { font-weight: 900; font-size: 10px; color: #0E2666; }
    .seat .nm { font-weight: 700; color: #0F172A; margin-top: 1px; }
    .seat .cls { font-size: 8px; font-weight: 800; color: #475569; margin-top: 1px; }
    .notice-box { border: 2px solid #0E2666; border-radius: 12px; padding: 14px; }
    .big-stat { display: inline-block; background: #FFFBEB; border: 1.5px solid #F59E0B; color: #92400E; font-weight: 900; padding: 6px 14px; border-radius: 8px; font-size: 13px; margin-top: 10px; }
  </style>
</head>
<body>${bodyHtml}</body>
</html>`);
    doc.close();

    setTimeout(() => {
      win.focus();
      win.print();
      setTimeout(() => {
        if (iframe.parentNode) iframe.remove();
      }, 1500);
    }, 250);
  };

  const schoolName = getEffectiveSchoolName();
  const schoolAddr = getEffectiveSchoolAddress();
  const examName = selectedExam?.name || 'Examination';

  const handlePrintDoorNotice = () => {
    if (summary.byHall.length === 0) return toast.error('No allocations to print');
    const pages = summary.byHall
      .map((h) => {
        const hallMeta = halls.find((x) => x.id === h.hallId);
        const hallDuties = duties.filter((d) => d.hallId === h.hallId);
        const dutyHtml =
          hallDuties.length > 0
            ? `<div class="big-stat">Invigilator${hallDuties.length > 1 ? 's' : ''}: ${hallDuties
                .map((d) => `${escapeHtml(d.teacher?.user?.name || '-')} (${escapeHtml(d.session)} • ${escapeHtml(formatDateShort(d.examDate))})`)
                .join(' &nbsp;|&nbsp; ')}</div>`
            : '';
        const rows = Object.entries(h.classes)
          .sort(([a], [b]) => naturalSort(a, b))
          .map(
            ([cls, info], i) => `
          <tr>
            <td class="center bold">${i + 1}</td>
            <td class="bold" style="font-size:16px">${escapeHtml(cls)}</td>
            <td class="center bold" style="font-size:15px">${escapeHtml(info.rollMin)}</td>
            <td class="center bold" style="font-size:15px">${escapeHtml(info.rollMax)}</td>
            <td class="center bold" style="font-size:16px;color:#0E2666">${info.count}</td>
          </tr>`
          )
          .join('');
        return `
        <div class="page">
          <div class="notice-box">
            <div class="hdr">
              <h1>${escapeHtml(schoolName)}</h1>
              <p>${escapeHtml(schoolAddr)}</p>
              <p style="margin-top:4px;font-size:13px;color:#0F172A"><strong>${escapeHtml(examName)} — HALL DOOR NOTICE</strong></p>
            </div>
            <div class="hall-banner">
              <div class="title">${escapeHtml(h.hallName)}</div>
              <div class="meta">
                ${escapeHtml(hallMeta?.building || '')}${hallMeta?.floor ? ` • ${escapeHtml(hallMeta.floor)}` : ''}<br/>
                Total Candidates: ${h.count}
              </div>
            </div>
            <table>
              <thead>
                <tr>
                  <th class="center" style="width:50px">S.No</th>
                  <th>Class &amp; Section</th>
                  <th class="center">From Roll No.</th>
                  <th class="center">To Roll No.</th>
                  <th class="center" style="width:100px">Count</th>
                </tr>
              </thead>
              <tbody>
                ${rows}
                <tr style="background:#FFFBEB">
                  <td colspan="4" class="bold" style="text-align:right;font-size:14px">TOTAL CANDIDATES IN THIS HALL</td>
                  <td class="center bold" style="font-size:18px;color:#92400E">${h.count}</td>
                </tr>
              </tbody>
            </table>
            ${dutyHtml}
            <p style="margin-top:16px;font-size:11px;color:#475569"><strong>Note:</strong> Please occupy your allotted seat 15 minutes before the commencement of the examination. Carry your Admit Card and School ID.</p>
            <div class="sig-row">
              <div class="sig-box">Exam In-Charge</div>
              <div class="sig-box">Principal</div>
            </div>
          </div>
        </div>`;
      })
      .join('');
    openPrintIframe(`${examName} - Door Notices`, pages, false);
  };

  const handlePrintSeatingChart = () => {
    if (allocatedHallList.length === 0) return toast.error('No allocations to print');
    const pages = allocatedHallList
      .map((hall) => {
        const hallAllocs = allocations.filter((a) => a.hallId === hall.id);
        const lookup = new Map<string, AllocationRow>();
        hallAllocs.forEach((a) => lookup.set(`${a.rowNumber}-${a.columnNumber}-${a.seatPosition}`, a));
        const positions = getSeatPositions(hall.studentsPerBench);
        let benchNo = 0;
        const benches: string[] = [];
        for (let r = 1; r <= hall.rows; r++) {
          for (let c = 1; c <= hall.benchesPerRow; c++) {
            benchNo += 1;
            const seatHtml = positions
              .map((pos) => {
                const a = lookup.get(`${r}-${c}-${pos}`);
                if (!a) {
                  return `<div class="seat" style="color:#94A3B8"><em>Empty</em></div>`;
                }
                const clsLabel = a.student?.class ? `${a.student.class.name}-${a.student.class.section}` : '';
                const pal = classColorMap.get(clsLabel) || CLASS_PALETTE[0];
                return `<div class="seat" style="background:${pal.soft}">
                  <div class="roll">${escapeHtml(a.student?.rollNo || '-')}</div>
                  <div class="nm">${escapeHtml(a.student?.user?.name || '')}</div>
                  <div class="cls" style="color:${pal.hex}">${escapeHtml(clsLabel)}</div>
                </div>`;
              })
              .join('');
            benches.push(`<div class="bench"><div class="bench-hd">ROW ${r} • BENCH ${benchNo}</div><div class="bench-seats">${seatHtml}</div></div>`);
          }
        }
        return `
        <div class="page">
          <div class="hdr">
            <h1>${escapeHtml(schoolName)}</h1>
            <p>${escapeHtml(examName)} — VISUAL SEATING LAYOUT</p>
          </div>
          <div class="hall-banner">
            <div class="title" style="font-size:20px">${escapeHtml(hall.name)}</div>
            <div class="meta">Capacity: ${hallAllocs.length} / ${hall.capacity} • ${hall.rows} Rows × ${hall.benchesPerRow} Benches</div>
          </div>
          <div style="text-align:center;background:#E2E8F0;font-size:10px;font-weight:800;letter-spacing:2px;padding:4px;border-radius:4px;margin-bottom:8px">▲ BLACKBOARD / INVIGILATOR DESK ▲</div>
          <div class="bench-grid" style="grid-template-columns: repeat(${hall.benchesPerRow}, minmax(0, 1fr));">
            ${benches.join('')}
          </div>
        </div>`;
      })
      .join('');
    openPrintIframe(`${examName} - Visual Seating Chart`, pages, true);
  };

  const handlePrintAttendanceSheet = () => {
    if (allocatedHallList.length === 0) return toast.error('No allocations to print');
    const pages = allocatedHallList
      .map((hall) => {
        const list = allocations
          .filter((a) => a.hallId === hall.id)
          .sort(
            (a, b) =>
              a.benchNumber - b.benchNumber ||
              (SEAT_POS_ORDER[a.seatPosition] ?? 9) - (SEAT_POS_ORDER[b.seatPosition] ?? 9)
          );
        const duty = duties.find((d) => d.hallId === hall.id);
        const rows = list
          .map(
            (a, idx) => `
          <tr>
            <td class="center">${idx + 1}</td>
            <td class="center bold">${escapeHtml(a.seatLabel)}</td>
            <td class="center bold">${escapeHtml(a.student?.rollNo || '-')}</td>
            <td class="bold">${escapeHtml(a.student?.user?.name || '-')}</td>
            <td class="center">${escapeHtml(a.student?.class ? `${a.student.class.name}-${a.student.class.section}` : '-')}</td>
            <td style="width:110px"></td>
            <td style="width:115px"></td>
            <td class="center" style="width:46px">P / A</td>
          </tr>`
          )
          .join('');
        return `
        <div class="page">
          <div class="hdr">
            <h1>${escapeHtml(schoolName)}</h1>
            <p>${escapeHtml(examName)} — HALL ATTENDANCE &amp; SIGNATURE SHEET</p>
          </div>
          <div class="hall-banner" style="padding:7px 14px">
            <div class="title" style="font-size:18px">${escapeHtml(hall.name)}</div>
            <div class="meta">Candidates: ${list.length} &nbsp;|&nbsp; Date: ${escapeHtml(formatDateShort(duty?.examDate || selectedExam?.examDate))} &nbsp;|&nbsp; Subject: ____________</div>
          </div>
          <table>
            <thead>
              <tr>
                <th class="center" style="width:36px">S.No</th>
                <th class="center" style="width:76px">Seat</th>
                <th class="center" style="width:86px">Roll No.</th>
                <th>Full Student Name</th>
                <th class="center" style="width:80px">Class</th>
                <th class="center">Booklet No.</th>
                <th class="center">Student Sign</th>
                <th class="center">P/A</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <div class="sig-row">
            <div class="sig-box">Invigilator Sign${duty?.teacher?.user?.name ? ` (${escapeHtml(duty.teacher.user.name)})` : ''}</div>
            <div class="sig-box">Present: _____ &nbsp; Absent: _____</div>
            <div class="sig-box">Principal / Exam Head</div>
          </div>
        </div>`;
      })
      .join('');
    openPrintIframe(`${examName} - Attendance Sheets`, pages, false);
  };

  const handleExportMasterExcel = async () => {
    if (allocations.length === 0) return toast.error('No allocations to export');
    const tid = toast.loading('Building Excel master sheet...');
    try {
      const XLSX = await import('xlsx');
      const summaryRows = [['Hall Name', 'Class & Section', 'From Roll No.', 'To Roll No.', 'Student Count']];
      summary.byHall.forEach((h) => {
        Object.entries(h.classes).forEach(([cls, info]) => {
          summaryRows.push([h.hallName, cls, info.rollMin, info.rollMax, String(info.count)]);
        });
      });

      const rosterRows = [['Hall Name', 'Floor/Block', 'Row', 'Bench', 'Seat Label', 'Roll No.', 'Student Name', 'Class & Section']];
      allocations.forEach((a) => {
        rosterRows.push([
          a.hall?.name || '',
          `${a.hall?.building || ''} ${a.hall?.floor || ''}`.trim(),
          String(a.rowNumber),
          String(a.benchNumber),
          a.seatLabel,
          a.student?.rollNo || '',
          a.student?.user?.name || '',
          a.student?.class ? `${a.student.class.name}-${a.student.class.section}` : '',
        ]);
      });

      const wb = XLSX.utils.book_new();
      const ws1 = XLSX.utils.aoa_to_sheet(summaryRows);
      ws1['!cols'] = [{ wch: 22 }, { wch: 18 }, { wch: 16 }, { wch: 16 }, { wch: 14 }];
      const ws2 = XLSX.utils.aoa_to_sheet(rosterRows);
      ws2['!cols'] = [{ wch: 20 }, { wch: 20 }, { wch: 6 }, { wch: 8 }, { wch: 14 }, { wch: 15 }, { wch: 30 }, { wch: 16 }];
      XLSX.utils.book_append_sheet(wb, ws1, 'Hall Summary');
      XLSX.utils.book_append_sheet(wb, ws2, 'Full Seating Roster');
      const safeName = examName.replace(/[^a-zA-Z0-9_-]+/g, '_');
      XLSX.writeFile(wb, `${safeName}_Hall_Allocation.xlsx`);
      toast.success('Excel exported successfully!', { id: tid });
    } catch (err: any) {
      toast.error(err?.message || 'Excel export failed', { id: tid });
    }
  };

  // ── Render Sub-Tabs ──
  const tabs: Array<{ key: SubTab; label: string; icon: React.ElementType; adminOnly?: boolean }> = [
    { key: 'halls', label: 'Hall Master', icon: Building2, adminOnly: true },
    { key: 'allocate', label: 'Seating Allocation', icon: LayoutGrid },
    { key: 'duties', label: 'Invigilator Duties', icon: UserCheck },
    { key: 'reports', label: 'Print & Reports', icon: Printer },
  ];

  const visibleTabs = tabs.filter((t) => !t.adminOnly || isAdmin);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top Control Strip */}
      <div className="bg-white rounded-[20px] border border-[#DDD7F3] shadow-[0_6px_22px_-10px_rgba(14,38,102,0.12)] p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {visibleTabs.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setSubTab(t.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#0E2666] to-[#1D3E91] text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-indigo-50 hover:text-[#0E2666] border border-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={selectedExamId}
            onChange={(e) => setSelectedExamId(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-extrabold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-[#0E2666] min-w-[220px] cursor-pointer"
          >
            <option value="">-- Select Exam --</option>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {formatExamOptionLabel(ex.name)}
              </option>
            ))}
          </select>

          {selectedExamId && (
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-[#0E2666] text-[11px] font-black">
                {summary.totalAllocated} Seated
              </span>
              <span className="px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-black">
                {allocatedHallList.length} Halls
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ══ TAB 1: HALL MASTER ══ */}
      {subTab === 'halls' && isAdmin && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-[20px] border border-[#DDD7F3] p-4">
            <div>
              <h2 className="text-sm sm:text-base font-black text-[#0E2666]">Master Exam Halls &amp; Rooms</h2>
              <p className="text-xs font-semibold text-slate-500">
                Configure room layouts once and reuse across all examinations. Total capacity:{' '}
                <span className="text-[#0E2666] font-black">
                  {halls.reduce((s, h) => s + (h.isActive ? h.capacity : 0), 0)} seats
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleImportFromClasses}
                className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-black flex items-center gap-1.5 cursor-pointer transition"
              >
                <Sparkles className="w-3.5 h-3.5" /> Import from Classes
              </button>
              <button
                type="button"
                onClick={openCreateHall}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0E2666] to-[#1D3E91] text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer hover:opacity-95 transition"
              >
                <Plus className="w-4 h-4" /> Add Exam Hall
              </button>
            </div>
          </div>

          {loadingMaster ? (
            <div className="bg-white rounded-2xl p-12 text-center text-sm font-bold text-slate-400 animate-pulse">
              Loading exam halls...
            </div>
          ) : halls.length === 0 ? (
            <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center space-y-3">
              <Building2 className="w-12 h-12 text-indigo-300 mx-auto" />
              <h3 className="text-base font-black text-slate-800">No Exam Halls Created Yet</h3>
              <p className="text-xs font-semibold text-slate-500 max-w-md mx-auto">
                Click "Import from Classes" to auto-create rooms from your existing classes, or add a custom hall with exact row and bench layout.
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleImportFromClasses}
                  className="px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-black cursor-pointer"
                >
                  Import from Classes
                </button>
                <button
                  type="button"
                  onClick={openCreateHall}
                  className="px-4 py-2 rounded-xl bg-[#0E2666] text-white text-xs font-black cursor-pointer"
                >
                  Add First Hall
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {halls.map((hall) => (
                <div
                  key={hall.id}
                  className="bg-white rounded-[20px] border border-[#DDD7F3] shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col"
                >
                  <div className="h-1.5 bg-gradient-to-r from-[#0E2666] via-[#2563EB] to-[#D4A017]" />
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-black text-[#0E2666]">{hall.name}</h3>
                        <p className="text-[11px] font-bold text-slate-500 mt-0.5">
                          {[hall.building, hall.floor, hall.code].filter(Boolean).join(' • ') || 'Standard Room'}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-indigo-50 border border-indigo-200 text-[#0E2666] text-xs font-black shrink-0">
                        {hall.capacity} Seats
                      </span>
                    </div>

                    {/* Mini Visual Layout Preview */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                      <div className="text-[9px] font-black uppercase tracking-wider text-slate-400 text-center mb-1.5">
                        {hall.rows} Rows × {hall.benchesPerRow} Benches × {hall.studentsPerBench}/Bench
                      </div>
                      <div
                        className="grid gap-1"
                        style={{ gridTemplateColumns: `repeat(${Math.min(6, hall.benchesPerRow)}, minmax(0, 1fr))` }}
                      >
                        {Array.from({ length: Math.min(4, hall.rows) * Math.min(6, hall.benchesPerRow) }).map((_, i) => (
                          <div key={i} className="h-3 rounded bg-[#0E2666]/15 border border-[#0E2666]/25 flex items-center justify-center gap-0.5 px-0.5">
                            {Array.from({ length: hall.studentsPerBench }).map((__, s) => (
                              <span key={s} className="w-1.5 h-1.5 rounded-full bg-[#0E2666]/70" />
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                          hall.isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {hall.isActive ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditHall(hall)}
                          className="p-1.5 rounded-lg bg-indigo-50 text-[#0E2666] hover:bg-indigo-100 cursor-pointer"
                          title="Edit Hall"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteHall(hall)}
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                          title="Delete Hall"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══ TAB 2: AUTO-ALLOCATE & INTERACTIVE SEATING CHART ══ */}
      {subTab === 'allocate' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Setup Panel (Admin Only) */}
          {isAdmin && (
            <div className="xl:col-span-4 bg-white rounded-[22px] border border-[#DDD7F3] shadow-sm p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#0E2666] flex items-center gap-2">
                  <Shuffle className="w-4 h-4 text-amber-500" /> Smart Auto-Allocate
                </h3>
                {allocations.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllocations}
                    className="text-[11px] font-black text-rose-600 hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Select Classes */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                    1. Select Classes ({selectedClassIds.length})
                  </span>
                  <div className="flex gap-2 text-[10px] font-black">
                    <button
                      type="button"
                      onClick={() => setSelectedClassIds(classes.map((c) => c.id))}
                      className="text-indigo-600 hover:underline cursor-pointer"
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedClassIds([])}
                      className="text-slate-400 hover:underline cursor-pointer"
                    >
                      None
                    </button>
                  </div>
                </div>
                <div className="max-h-36 overflow-y-auto grid grid-cols-2 gap-1.5 p-2 bg-slate-50 rounded-xl border border-slate-200">
                  {classes.map((c) => {
                    const checked = selectedClassIds.includes(c.id);
                    const cnt = Number(c._count?.students ?? c.studentCount ?? 0) || 0;
                    return (
                      <label
                        key={c.id}
                        className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer border transition ${
                          checked ? 'bg-[#0E2666] text-white border-[#0E2666]' : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() =>
                            setSelectedClassIds((prev) =>
                              checked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                            )
                          }
                        />
                        <span className="truncate flex-1">{c.name}-{c.section}</span>
                        {cnt > 0 && <span className={`text-[9px] font-black ${checked ? 'text-amber-300' : 'text-slate-400'}`}>{cnt}</span>}
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Select Halls */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                    2. Select Halls ({selectedHallIds.length})
                  </span>
                  <div className="flex gap-2 text-[10px] font-black">
                    <button
                      type="button"
                      onClick={() => setSelectedHallIds(halls.filter((h) => h.isActive).map((h) => h.id))}
                      className="text-indigo-600 hover:underline cursor-pointer"
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubTab('halls')}
                      className="text-amber-600 hover:underline cursor-pointer"
                    >
                      + Manage
                    </button>
                  </div>
                </div>
                {halls.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => setSubTab('halls')}
                    className="w-full p-3 rounded-xl border border-dashed border-amber-300 bg-amber-50 text-amber-800 text-xs font-black cursor-pointer"
                  >
                    No halls found — Click to Add or Import from Classes
                  </button>
                ) : (
                  <div className="max-h-36 overflow-y-auto grid grid-cols-1 gap-1.5 p-2 bg-slate-50 rounded-xl border border-slate-200">
                    {halls.filter((h) => h.isActive).map((h) => {
                      const checked = selectedHallIds.includes(h.id);
                      return (
                        <label
                          key={h.id}
                          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer border transition ${
                            checked ? 'bg-indigo-50 text-[#0E2666] border-[#0E2666]' : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedHallIds((prev) =>
                                  checked ? prev.filter((id) => id !== h.id) : [...prev, h.id]
                                )
                              }
                              className="accent-[#0E2666]"
                            />
                            <span className="truncate">{h.name}</span>
                          </div>
                          <span className="text-[10px] font-black text-slate-500 shrink-0">{h.capacity} seats</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Strategy */}
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 block mb-1.5">
                  3. Seating Strategy
                </span>
                <div className="space-y-1.5">
                  {STRATEGY_OPTIONS.map((opt) => {
                    const active = strategy === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setStrategy(opt.key)}
                        className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                          active ? 'bg-[#0E2666]/5 border-[#0E2666] ring-1 ring-[#0E2666]/20' : 'bg-white border-slate-200 hover:border-indigo-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-[#0E2666]">{opt.label}</span>
                          {opt.badge && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                              {opt.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-semibold text-slate-500 mt-0.5 leading-snug">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Capacity Bar */}
              <div
                className={`p-3 rounded-xl border text-xs font-bold ${
                  selectedSeatsCount === 0
                    ? 'bg-slate-50 border-slate-200 text-slate-500'
                    : capacityBuffer >= 0
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Students: <strong>{selectedStudentsCount}</strong></span>
                  <span>Seats: <strong>{selectedSeatsCount}</strong></span>
                </div>
                {selectedSeatsCount > 0 && selectedStudentsCount > 0 && (
                  <div className="mt-1 text-[11px] font-black flex items-center gap-1">
                    {capacityBuffer >= 0 ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Ready (+{capacityBuffer} spare seats)
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" /> Short by {Math.abs(capacityBuffer)} seats — add more halls
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={allocating}
                  onClick={() => runAllocation(true)}
                  className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black cursor-pointer disabled:opacity-50 transition"
                >
                  Preview Plan
                </button>
                <button
                  type="button"
                  disabled={allocating}
                  onClick={() => runAllocation(false)}
                  className="px-3 py-2.5 rounded-xl bg-gradient-to-r from-[#0E2666] to-[#1D3E91] text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-50 hover:opacity-95 transition"
                >
                  {allocating ? 'Working...' : 'Generate & Save'}
                </button>
              </div>

              {dryRunResult && (
                <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-1.5 text-[11px]">
                  <div className="font-black text-[#0E2666]">Dry-Run Preview ({dryRunResult.assignedCount}/{dryRunResult.totalStudents})</div>
                  {(dryRunResult.summary?.byHall || []).map((h: any) => (
                    <div key={h.hallId} className="flex justify-between text-slate-700 font-semibold">
                      <span>{h.hallName}</span>
                      <span className="font-black">{h.count} seats</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Right Interactive Seating Chart */}
          <div className={`${isAdmin ? 'xl:col-span-8' : 'xl:col-span-12'} bg-white rounded-[22px] border border-[#DDD7F3] shadow-sm p-4 sm:p-5 space-y-4`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-[#0E2666]">Interactive Visual Bench Grid</h3>
                <p className="text-[11px] font-semibold text-slate-500">
                  {isAdmin
                    ? 'Click any two students to swap seats instantly (even across halls).'
                    : 'View allotted seats by examination hall.'}
                </p>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={seatSearch}
                  onChange={(e) => setSeatSearch(e.target.value)}
                  placeholder="Find student or roll no..."
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#0E2666] w-56"
                />
              </div>
            </div>

            {swapPick && (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-amber-50 border-2 border-amber-400 text-amber-900 text-xs font-black">
                <div className="flex items-center gap-2">
                  <ArrowLeftRight className="w-4 h-4" />
                  <span>
                    Swapping <u>{swapPick.student?.user?.name}</u> ({swapPick.seatLabel}) — click a 2nd student seat!
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSwapPick(null)}
                  className="px-2 py-0.5 rounded bg-white border border-amber-300 text-[10px] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            {seatSearch.trim() && (
              <div className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-1.5">
                Found <strong>{matchingSearchCount}</strong> matching student(s) across all halls.
              </div>
            )}

            {loadingExamData ? (
              <div className="p-12 text-center text-sm font-bold text-slate-400 animate-pulse">
                Loading seating chart...
              </div>
            ) : allocations.length === 0 ? (
              <div className="p-12 text-center border-2 border-dashed border-slate-200 rounded-2xl space-y-2">
                <LayoutGrid className="w-10 h-10 text-slate-300 mx-auto" />
                <h4 className="text-sm font-black text-slate-700">No Seating Plan Generated Yet</h4>
                <p className="text-xs font-semibold text-slate-500">
                  {isAdmin
                    ? 'Select classes & halls on the left and click "Generate & Save" to build your visual seating chart.'
                    : 'Seating allocation has not been published for this exam yet.'}
                </p>
              </div>
            ) : (
              <>
                {/* Hall Tabs */}
                <div className="flex flex-wrap gap-2">
                  {allocatedHallList.map((h) => {
                    const cnt = allocations.filter((a) => a.hallId === h.id).length;
                    const active = currentHallObj?.id === h.id;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => setActiveHallId(h.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                          active
                            ? 'bg-[#0E2666] text-white border-[#0E2666] shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50'
                        }`}
                      >
                        {h.name} <span className={active ? 'text-amber-300' : 'text-slate-400'}>({cnt}/{h.capacity})</span>
                      </button>
                    );
                  })}
                </div>

                {/* Class Legend */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {Array.from(classColorMap.entries()).map(([lbl, pal]) => (
                    <span
                      key={lbl}
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-black border ${pal.bg} ${pal.border} ${pal.text}`}
                    >
                      <span className={`w-2 h-2 rounded-full ${pal.dot}`} />
                      {lbl}
                    </span>
                  ))}
                </div>

                {/* Visual Board + Bench Grid */}
                {currentHallObj && (
                  <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-3 sm:p-4 overflow-x-auto">
                    <div className="text-center bg-[#0E2666] text-amber-200 text-[10px] font-black tracking-[0.2em] uppercase py-1.5 rounded-lg mb-4">
                      ▲ Blackboard / Invigilator Desk — {currentHallObj.name} ▲
                    </div>
                    <div
                      className="grid gap-3 min-w-[600px]"
                      style={{ gridTemplateColumns: `repeat(${currentHallObj.benchesPerRow}, minmax(0, 1fr))` }}
                    >
                      {Array.from({ length: currentHallObj.rows }).map((_, rIdx) => {
                        const r = rIdx + 1;
                        return Array.from({ length: currentHallObj.benchesPerRow }).map((__, cIdx) => {
                          const c = cIdx + 1;
                          const benchNo = rIdx * currentHallObj.benchesPerRow + c;
                          const positions = getSeatPositions(currentHallObj.studentsPerBench);
                          return (
                            <div
                              key={`${r}-${c}`}
                              className="bg-white rounded-xl border-2 border-[#0E2666]/20 overflow-hidden shadow-2xs"
                            >
                              <div className="bg-[#0E2666]/5 border-b border-[#0E2666]/10 px-2 py-1 text-[9px] font-black text-[#0E2666] flex justify-between">
                                <span>ROW {r}</span>
                                <span>BENCH {benchNo}</span>
                              </div>
                              <div className="flex divide-x divide-slate-200">
                                {positions.map((pos) => {
                                  const a = currentHallSeatLookup.get(`${r}-${c}-${pos}`);
                                  if (!a) {
                                    return (
                                      <div
                                        key={pos}
                                        className="flex-1 p-2 min-h-[68px] flex flex-col items-center justify-center text-[9px] font-bold text-slate-300 bg-slate-50/50"
                                      >
                                        <span>EMPTY</span>
                                        <span className="text-[8px]">{pos}</span>
                                      </div>
                                    );
                                  }
                                  const clsLabel = a.student?.class
                                    ? `${a.student.class.name}-${a.student.class.section}`
                                    : 'Unassigned';
                                  const pal = classColorMap.get(clsLabel) || CLASS_PALETTE[0];
                                  const isSelected = swapPick?.id === a.id;
                                  const q = seatSearch.trim().toLowerCase();
                                  const isHit =
                                    Boolean(q) &&
                                    ((a.student?.user?.name || '').toLowerCase().includes(q) ||
                                      (a.student?.rollNo || '').toLowerCase().includes(q));
                                  return (
                                    <button
                                      key={pos}
                                      type="button"
                                      onClick={() => handleSeatClick(a)}
                                      className={`flex-1 p-2 min-h-[68px] text-left transition relative cursor-pointer ${pal.bg} ${
                                        isSelected
                                          ? 'ring-2 ring-inset ring-amber-500 bg-amber-100'
                                          : isHit
                                            ? 'ring-2 ring-inset ring-rose-500 animate-pulse'
                                            : 'hover:brightness-95'
                                      }`}
                                      title={`${a.student?.user?.name} (${a.student?.rollNo}) — ${clsLabel} • ${a.seatLabel}`}
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        <span className={`text-[10px] font-black ${pal.text}`}>{a.student?.rollNo}</span>
                                        <span className="text-[8px] font-black text-slate-500">{pos[0]}</span>
                                      </div>
                                      <div className="text-[10px] font-bold text-slate-900 leading-tight mt-0.5 line-clamp-2">
                                        {a.student?.user?.name || '-'}
                                      </div>
                                      <div className="text-[9px] font-black mt-0.5 opacity-75">{clsLabel}</div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        });
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ══ TAB 3: INVIGILATOR DUTIES ══ */}
      {subTab === 'duties' && (
        <div className="space-y-4">
          {isAdmin ? (
            <>
              <div className="bg-white rounded-[22px] border border-[#DDD7F3] shadow-sm p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-[#0E2666] flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" /> Assign Invigilators &amp; Clash Protection
                    </h3>
                    <p className="text-xs font-semibold text-slate-500">
                      Automatically prevents double-booking any teacher on the same date and session.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={assigningDuty || !selectedExamId}
                    onClick={handleAutoAssignDuties}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Smart Auto-Assign
                  </button>
                </div>

                <form onSubmit={handleAssignDuty} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Exam Date</label>
                    <input
                      type="date"
                      value={dutyDate}
                      onChange={(e) => setDutyDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Session</label>
                    <select
                      value={dutySession}
                      onChange={(e) => {
                        const next = e.target.value as 'FN' | 'AN' | 'FULL';
                        setDutySession(next);
                        if (next === 'FN') {
                          setDutyStartTime('09:30 AM');
                          setDutyEndTime('12:30 PM');
                        } else if (next === 'AN') {
                          setDutyStartTime('02:00 PM');
                          setDutyEndTime('05:00 PM');
                        } else {
                          setDutyStartTime('09:30 AM');
                          setDutyEndTime('04:30 PM');
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                    >
                      <option value="FN">Forenoon (FN)</option>
                      <option value="AN">Afternoon (AN)</option>
                      <option value="FULL">Full Day</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Exam Hall</label>
                    <select
                      value={dutyHallId}
                      onChange={(e) => setDutyHallId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                    >
                      <option value="">-- Hall --</option>
                      {(allocatedHallList.length > 0 ? allocatedHallList : halls).map((h) => (
                        <option key={h.id} value={h.id}>{h.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Teacher</label>
                    <select
                      value={dutyTeacherId}
                      onChange={(e) => setDutyTeacherId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                    >
                      <option value="">-- Teacher --</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.user?.name || t.name || 'Teacher'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Role</label>
                    <select
                      value={dutyRole}
                      onChange={(e) => setDutyRole(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                    >
                      <option value="INVIGILATOR">Invigilator</option>
                      <option value="CHIEF">Chief Supt.</option>
                      <option value="RELIEVER">Reliever</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={assigningDuty}
                    className="px-4 py-2 rounded-xl bg-[#0E2666] text-white text-xs font-black cursor-pointer disabled:opacity-50"
                  >
                    + Assign
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={avoidOwnCT}
                      onChange={(e) => setAvoidOwnCT(e.target.checked)}
                      className="accent-[#0E2666]"
                    />
                    Avoid assigning a class teacher to their own class hall during Auto-Assign
                  </label>
                  <div className="flex items-center gap-2 text-[11px] font-bold text-slate-600">
                    <span>Timing:</span>
                    <input
                      type="text"
                      value={dutyStartTime}
                      onChange={(e) => setDutyStartTime(e.target.value)}
                      placeholder="09:30 AM"
                      className="w-24 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-bold"
                    />
                    <span>–</span>
                    <input
                      type="text"
                      value={dutyEndTime}
                      onChange={(e) => setDutyEndTime(e.target.value)}
                      placeholder="12:30 PM"
                      className="w-24 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-[22px] border border-[#DDD7F3] shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left whitespace-nowrap">
                    <thead className="bg-slate-100 uppercase tracking-wider text-[10px]" style={{ color: '#475569' }}>
                      <tr>
                        <th className="px-4 py-3 font-black" style={{ color: '#475569' }}>Date</th>
                        <th className="px-4 py-3 font-black" style={{ color: '#475569' }}>Session</th>
                        <th className="px-4 py-3 font-black" style={{ color: '#475569' }}>Hall</th>
                        <th className="px-4 py-3 font-black" style={{ color: '#475569' }}>Invigilator</th>
                        <th className="px-4 py-3 font-black" style={{ color: '#475569' }}>Phone</th>
                        <th className="px-4 py-3 font-black" style={{ color: '#475569' }}>Role</th>
                        <th className="px-4 py-3 font-black text-right" style={{ color: '#475569' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {duties.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-bold">
                            No invigilator duties assigned yet. Click "Smart Auto-Assign" or add one above.
                          </td>
                        </tr>
                      ) : (
                        duties.map((d) => (
                          <tr key={d.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-bold text-slate-700">{formatDateShort(d.examDate)}</td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-0.5 rounded bg-indigo-50 text-[#0E2666] font-black text-[10px]">
                                {d.session}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-black text-[#0E2666]">{d.hall?.name || '-'}</td>
                            <td className="px-4 py-3 font-bold text-slate-800">{d.teacher?.user?.name || '-'}</td>
                            <td className="px-4 py-3 font-semibold text-slate-600">
                              {d.teacher?.user?.phone ? (
                                <a href={`tel:${d.teacher.user.phone}`} className="inline-flex items-center gap-1 text-indigo-700 hover:underline">
                                  <Phone className="w-3 h-3" /> {d.teacher.user.phone}
                                </a>
                              ) : '-'}
                            </td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-black text-[10px]">
                                {d.role}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteDuty(d.id)}
                                className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-[22px] border border-[#DDD7F3] shadow-sm p-5 space-y-3">
              <h3 className="text-sm font-black text-[#0E2666]">My Invigilation Duties</h3>
              {myDuties.length === 0 ? (
                <p className="text-xs font-semibold text-slate-500">No invigilation duties assigned to you yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {myDuties.map((d) => (
                    <div key={d.id} className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-1">
                      <div className="text-xs font-black text-[#0E2666]">{d.exam?.name}</div>
                      <div className="text-sm font-black text-amber-700">{d.hall?.name}</div>
                      <div className="text-[11px] font-bold text-slate-600">
                        {formatDateShort(d.examDate)} • {d.session} ({d.role})
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ══ TAB 4: PRINT & REPORTS CENTER ══ */}
      {subTab === 'reports' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={handlePrintDoorNotice}
            className="text-left bg-white rounded-[22px] border border-[#DDD7F3] hover:border-[#0E2666] p-5 shadow-sm hover:shadow-md transition flex items-start gap-4 cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0E2666] to-[#1D3E91] text-white flex items-center justify-center shrink-0">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-[#0E2666]">Hall Door Paste Notice (A4)</h4>
              <p className="text-xs font-semibold text-slate-500 mt-1">
                One crisp A4 notice per hall with class-wise roll number ranges, total count &amp; invigilator name.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={handlePrintSeatingChart}
            className="text-left bg-white rounded-[22px] border border-[#DDD7F3] hover:border-amber-500 p-5 shadow-sm hover:shadow-md transition flex items-start gap-4 cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0">
              <LayoutGrid className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-[#0E2666]">Visual Seating Layout (A4 Landscape)</h4>
              <p className="text-xs font-semibold text-slate-500 mt-1">
                Bench-by-bench diagram color-coded by class for invigilators and exam coordinators.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={handlePrintAttendanceSheet}
            className="text-left bg-white rounded-[22px] border border-[#DDD7F3] hover:border-emerald-500 p-5 shadow-sm hover:shadow-md transition flex items-start gap-4 cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-[#0E2666]">Hall Attendance &amp; Signature Sheet (A4)</h4>
              <p className="text-xs font-semibold text-slate-500 mt-1">
                Seat, Roll No., Full Name, Class, Answer Booklet No., Student Sign &amp; P/A columns.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleExportMasterExcel}
            className="text-left bg-white rounded-[22px] border border-[#DDD7F3] hover:border-indigo-500 p-5 shadow-sm hover:shadow-md transition flex items-start gap-4 cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-[#0E2666]">Master Consolidated Sheet (Excel)</h4>
              <p className="text-xs font-semibold text-slate-500 mt-1">
                2-sheet workbook: Class × Hall roll ranges summary + complete student seating roster.
              </p>
            </div>
          </button>
        </div>
      )}

      {/* ── Hall Create / Edit Modal ── */}
      {showHallForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-indigo-100 w-full max-w-lg overflow-hidden">
            <div className="bg-gradient-to-r from-[#0E2666] to-[#1D3E91] px-5 py-4 flex items-center justify-between text-white">
              <h3 className="text-sm font-black">
                {editingHall ? `Edit ${editingHall.name}` : 'Add New Exam Hall'}
              </h3>
              <button type="button" onClick={() => setShowHallForm(false)} className="p-1 rounded-lg hover:bg-white/20 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveHall} className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Hall Name *</label>
                  <input
                    required
                    value={hallForm.name}
                    onChange={(e) => setHallForm({ ...hallForm, name: e.target.value })}
                    placeholder="e.g. Room 101"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Code</label>
                  <input
                    value={hallForm.code}
                    onChange={(e) => setHallForm({ ...hallForm, code: e.target.value })}
                    placeholder="R101"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Building / Block</label>
                  <input
                    value={hallForm.building}
                    onChange={(e) => setHallForm({ ...hallForm, building: e.target.value })}
                    placeholder="Main Block"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Floor</label>
                  <input
                    value={hallForm.floor}
                    onChange={(e) => setHallForm({ ...hallForm, floor: e.target.value })}
                    placeholder="Ground Floor"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Rows</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={hallForm.rows}
                    onChange={(e) => setHallForm({ ...hallForm, rows: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Benches / Row</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={hallForm.benchesPerRow}
                    onChange={(e) => setHallForm({ ...hallForm, benchesPerRow: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Students / Bench</label>
                  <select
                    value={hallForm.studentsPerBench}
                    onChange={(e) => setHallForm({ ...hallForm, studentsPerBench: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black"
                  >
                    <option value={1}>1 Student</option>
                    <option value={2}>2 Students</option>
                    <option value={3}>3 Students</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Notes (Optional)</label>
                  <input
                    value={hallForm.notes}
                    onChange={(e) => setHallForm({ ...hallForm, notes: e.target.value })}
                    placeholder="e.g. Near science lab, AC hall"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-black text-[#0E2666] pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hallForm.isActive}
                    onChange={(e) => setHallForm({ ...hallForm, isActive: e.target.checked })}
                    className="w-4 h-4 accent-[#0E2666]"
                  />
                  Active Hall
                </label>
              </div>

              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between text-xs font-black text-[#0E2666]">
                <span>Total Seating Capacity</span>
                <span className="text-base">{hallForm.rows * hallForm.benchesPerRow * hallForm.studentsPerBench} Seats</span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowHallForm(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-black cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingHall}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#0E2666] to-[#1D3E91] text-white text-xs font-black cursor-pointer disabled:opacity-50"
                >
                  {savingHall ? 'Saving...' : editingHall ? 'Update Hall' : 'Create Hall'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
