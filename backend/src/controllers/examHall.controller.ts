import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { ensureExamHallTables } from '../utils/ensureExamHallTables';

type SeatPosition = 'LEFT' | 'CENTER' | 'RIGHT';

interface SeatSlot {
  hallId: string;
  hallName: string;
  rowNumber: number;
  columnNumber: number;
  benchNumber: number;
  seatPosition: SeatPosition;
  seatLabel: string;
}

const getSeatPositionsForBench = (
  studentsPerBench: number,
  alternateSkip: boolean
): SeatPosition[] => {
  const spb = Math.max(1, Math.min(3, Number(studentsPerBench) || 2));
  if (spb === 1) return ['CENTER'];
  if (spb === 2) return alternateSkip ? ['LEFT'] : ['LEFT', 'RIGHT'];
  return alternateSkip ? ['LEFT', 'RIGHT'] : ['LEFT', 'CENTER', 'RIGHT'];
};

const posShort = (pos: SeatPosition): string =>
  pos === 'LEFT' ? 'L' : pos === 'RIGHT' ? 'R' : 'C';

const buildHallSlots = (hall: any, alternateSkip: boolean): SeatSlot[] => {
  const rows = Math.max(1, Math.min(30, Number(hall.rows) || 5));
  const cols = Math.max(1, Math.min(20, Number(hall.benchesPerRow) || 3));
  const positions = getSeatPositionsForBench(hall.studentsPerBench, alternateSkip);
  const slots: SeatSlot[] = [];
  let benchNo = 0;

  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      benchNo += 1;
      for (const pos of positions) {
        const label =
          positions.length === 1
            ? `R${r}-B${benchNo}`
            : `R${r}-B${benchNo}-${posShort(pos)}`;
        slots.push({
          hallId: hall.id,
          hallName: hall.name,
          rowNumber: r,
          columnNumber: c,
          benchNumber: benchNo,
          seatPosition: pos,
          seatLabel: label,
        });
      }
    }
  }
  return slots;
};

const naturalSort = (a: string, b: string) =>
  String(a || '').localeCompare(String(b || ''), undefined, {
    numeric: true,
    sensitivity: 'base',
  });

const sortRollNo = naturalSort;

const SEAT_POS_ORDER: Record<string, number> = { LEFT: 0, CENTER: 1, RIGHT: 2 };

const normalizeDateOnly = (raw: string): Date => {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) {
    throw new Error('Invalid exam date');
  }
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

const sessionsOverlap = (a: string, b: string): boolean => {
  const sa = String(a || 'FN').toUpperCase();
  const sb = String(b || 'FN').toUpperCase();
  if (sa === 'FULL' || sb === 'FULL') return true;
  return sa === sb;
};

const shuffle = <T,>(arr: T[]): T[] => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// ─────────────────────────────────────────────────────────────────────────────
// 1. MASTER EXAM HALLS CRUD
// ─────────────────────────────────────────────────────────────────────────────

export const listExamHalls = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const includeInactive = req.query.includeInactive === 'true';
  const halls = await prisma.examHall.findMany({
    where: includeInactive ? undefined : { isActive: true },
  });
  halls.sort((a, b) => naturalSort(a.name, b.name));
  return res.json({ success: true, data: halls });
};

export const createExamHall = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const name = String(req.body?.name || '').trim();
  if (!name) {
    return res.status(400).json({ success: false, message: 'Hall name is required.' });
  }
  const rows = Math.max(1, Math.min(30, parseInt(req.body?.rows, 10) || 5));
  const benchesPerRow = Math.max(1, Math.min(20, parseInt(req.body?.benchesPerRow, 10) || 3));
  const studentsPerBench = Math.max(1, Math.min(3, parseInt(req.body?.studentsPerBench, 10) || 2));
  const capacity = rows * benchesPerRow * studentsPerBench;

  try {
    const hall = await prisma.examHall.create({
      data: {
        name,
        code: req.body?.code ? String(req.body.code).trim() : null,
        building: req.body?.building ? String(req.body.building).trim() : null,
        floor: req.body?.floor ? String(req.body.floor).trim() : null,
        rows,
        benchesPerRow,
        studentsPerBench,
        capacity,
        isActive: req.body?.isActive !== false,
        notes: req.body?.notes ? String(req.body.notes).trim() : null,
      },
    });
    return res.status(201).json({ success: true, data: hall });
  } catch (err: any) {
    if (err?.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: `A hall named "${name}" already exists.`,
      });
    }
    throw err;
  }
};

export const updateExamHall = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const { id } = req.params;
  const existing = await prisma.examHall.findUnique({ where: { id } });
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Exam hall not found.' });
  }

  const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
  if (!name) {
    return res.status(400).json({ success: false, message: 'Hall name cannot be empty.' });
  }
  const rows = req.body?.rows !== undefined ? Math.max(1, Math.min(30, parseInt(req.body.rows, 10) || existing.rows)) : existing.rows;
  const benchesPerRow = req.body?.benchesPerRow !== undefined ? Math.max(1, Math.min(20, parseInt(req.body.benchesPerRow, 10) || existing.benchesPerRow)) : existing.benchesPerRow;
  const studentsPerBench = req.body?.studentsPerBench !== undefined ? Math.max(1, Math.min(3, parseInt(req.body.studentsPerBench, 10) || existing.studentsPerBench)) : existing.studentsPerBench;
  const capacity = rows * benchesPerRow * studentsPerBench;

  // Prevent shrinking a hall below coordinates that already hold seated students
  const affectedAllocs = await prisma.examSeatingAllocation.findMany({
    where: { hallId: id },
    select: { id: true, rowNumber: true, columnNumber: true, seatPosition: true },
  });
  const validPositions = new Set(getSeatPositionsForBench(studentsPerBench, false));
  const outOfBounds = affectedAllocs.filter(
    (a) =>
      a.rowNumber > rows ||
      a.columnNumber > benchesPerRow ||
      !validPositions.has(a.seatPosition as SeatPosition)
  );
  if (outOfBounds.length > 0) {
    return res.status(409).json({
      success: false,
      message: `Cannot shrink this hall: ${outOfBounds.length} seated student(s) would fall outside the new layout (${rows}×${benchesPerRow}×${studentsPerBench}). Clear or re-allocate those exams first.`,
    });
  }

  try {
    const updated = await prisma.examHall.update({
      where: { id },
      data: {
        name,
        code: req.body?.code !== undefined ? (String(req.body.code).trim() || null) : existing.code,
        building: req.body?.building !== undefined ? (String(req.body.building).trim() || null) : existing.building,
        floor: req.body?.floor !== undefined ? (String(req.body.floor).trim() || null) : existing.floor,
        rows,
        benchesPerRow,
        studentsPerBench,
        capacity,
        isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : existing.isActive,
        notes: req.body?.notes !== undefined ? (String(req.body.notes).trim() || null) : existing.notes,
      },
    });
    return res.json({ success: true, data: updated });
  } catch (err: any) {
    if (err?.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: `A hall named "${name}" already exists.`,
      });
    }
    throw err;
  }
};

export const deleteExamHall = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const { id } = req.params;
  const existing = await prisma.examHall.findUnique({ where: { id } });
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Exam hall not found.' });
  }
  await prisma.examHall.delete({ where: { id } });
  return res.json({ success: true, message: 'Exam hall deleted.' });
};

export const importHallsFromClasses = async (_req: Request, res: Response) => {
  await ensureExamHallTables();
  const classes = await prisma.class.findMany({
    orderBy: [{ name: 'asc' }, { section: 'asc' }],
    include: { _count: { select: { students: true } } },
  });
  const existing = await prisma.examHall.findMany({ select: { name: true } });
  const existingNames = new Set(existing.map((h) => h.name.trim().toLowerCase()));

  let createdCount = 0;
  let skippedCount = 0;
  const created: any[] = [];

  for (const cls of classes) {
    const hallName = `Room ${cls.name}-${cls.section}`.trim();
    if (existingNames.has(hallName.toLowerCase())) {
      skippedCount += 1;
      continue;
    }
    const targetCap = Math.max(24, Number(cls.capacity) || Number(cls._count?.students) || 30);
    const studentsPerBench = 2;
    const benchesPerRow = 3;
    const rows = Math.max(4, Math.ceil(targetCap / (benchesPerRow * studentsPerBench)));
    const capacity = rows * benchesPerRow * studentsPerBench;

    const hall = await prisma.examHall.create({
      data: {
        name: hallName,
        code: `${cls.name}-${cls.section}`.replace(/\s+/g, '').slice(0, 10).toUpperCase(),
        building: 'Main Block',
        floor: 'Ground Floor',
        rows,
        benchesPerRow,
        studentsPerBench,
        capacity,
        isActive: true,
        notes: `Imported from class ${cls.name}-${cls.section}`,
      },
    });
    existingNames.add(hallName.toLowerCase());
    created.push(hall);
    createdCount += 1;
  }

  return res.json({
    success: true,
    data: { createdCount, skippedCount, halls: created },
    message:
      createdCount > 0
        ? `Imported ${createdCount} exam halls (${skippedCount} already existed).`
        : `All ${skippedCount} class rooms already exist in Hall Master.`,
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. SEATING ALLOCATION & AUTO-ALLOCATE ENGINE
// ─────────────────────────────────────────────────────────────────────────────

const summarizeAllocations = (allocations: any[]) => {
  const byHallMap = new Map<string, { hallId: string; hallName: string; count: number; classes: Record<string, { count: number; rollMin: string; rollMax: string }> }>();
  const byClassMap = new Map<string, number>();

  for (const a of allocations) {
    const hallId = a.hallId;
    const hallName = a.hall?.name || a.hallName || 'Hall';
    const classLabel = a.student?.class
      ? `${a.student.class.name}-${a.student.class.section}`
      : a.classLabel || 'Unassigned';
    const roll = String(a.student?.rollNo || a.rollNo || '');

    if (!byHallMap.has(hallId)) {
      byHallMap.set(hallId, { hallId, hallName, count: 0, classes: {} });
    }
    const h = byHallMap.get(hallId)!;
    h.count += 1;

    if (!h.classes[classLabel]) {
      h.classes[classLabel] = { count: 0, rollMin: roll, rollMax: roll };
    }
    const c = h.classes[classLabel];
    c.count += 1;
    if (roll && (!c.rollMin || sortRollNo(roll, c.rollMin) < 0)) c.rollMin = roll;
    if (roll && (!c.rollMax || sortRollNo(roll, c.rollMax) > 0)) c.rollMax = roll;

    byClassMap.set(classLabel, (byClassMap.get(classLabel) || 0) + 1);
  }

  return {
    totalAllocated: allocations.length,
    byHall: Array.from(byHallMap.values()).sort((a, b) => naturalSort(a.hallName, b.hallName)),
    byClass: Array.from(byClassMap.entries())
      .map(([classLabel, count]) => ({ classLabel, count }))
      .sort((a, b) => naturalSort(a.classLabel, b.classLabel)),
  };
};

export const getExamAllocations = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const { examId } = req.params;

  const [allocations, halls, duties] = await Promise.all([
    prisma.examSeatingAllocation.findMany({
      where: { examId },
      include: {
        hall: true,
        student: {
          include: {
            user: { select: { id: true, name: true, photoUrl: true, phone: true } },
            class: { select: { id: true, name: true, section: true, classTeacherId: true } },
          },
        },
      },
      orderBy: [{ hallId: 'asc' }, { rowNumber: 'asc' }, { columnNumber: 'asc' }, { seatPosition: 'asc' }],
    }),
    prisma.examHall.findMany({ where: { isActive: true }, orderBy: [{ name: 'asc' }] }),
    prisma.examInvigilatorDuty.findMany({
      where: { examId },
      include: {
        hall: true,
        teacher: {
          include: {
            user: { select: { id: true, name: true, phone: true, photoUrl: true } },
          },
        },
      },
      orderBy: [{ examDate: 'asc' }, { session: 'asc' }, { hall: { name: 'asc' } }],
    }),
  ]);

  allocations.sort((a, b) => {
    const hCmp = naturalSort(a.hall?.name || '', b.hall?.name || '');
    if (hCmp !== 0) return hCmp;
    if (a.rowNumber !== b.rowNumber) return a.rowNumber - b.rowNumber;
    if (a.columnNumber !== b.columnNumber) return a.columnNumber - b.columnNumber;
    return (SEAT_POS_ORDER[a.seatPosition] ?? 9) - (SEAT_POS_ORDER[b.seatPosition] ?? 9);
  });
  halls.sort((a, b) => naturalSort(a.name, b.name));

  const usedHallIds = new Set(allocations.map((a) => a.hallId));
  const usedCapacity = halls
    .filter((h) => usedHallIds.has(h.id))
    .reduce((sum, h) => sum + (Number(h.capacity) || 0), 0);

  return res.json({
    success: true,
    data: {
      allocations,
      halls,
      duties,
      summary: {
        ...summarizeAllocations(allocations),
        usedCapacity,
      },
    },
  });
};

export const getExamSeatsMap = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const { examId } = req.params;
  const rows = await prisma.examSeatingAllocation.findMany({
    where: { examId },
    include: {
      hall: { select: { id: true, name: true, code: true, building: true, floor: true } },
    },
  });

  const map: Record<string, any> = {};
  for (const r of rows) {
    map[r.studentId] = {
      allocationId: r.id,
      hallId: r.hallId,
      hallName: r.hall.name,
      hallCode: r.hall.code,
      building: r.hall.building,
      floor: r.hall.floor,
      rowNumber: r.rowNumber,
      columnNumber: r.columnNumber,
      benchNumber: r.benchNumber,
      seatPosition: r.seatPosition,
      seatLabel: r.seatLabel,
    };
  }
  return res.json({ success: true, data: map });
};

export const autoAllocateSeats = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const {
    examId,
    hallIds = [],
    classIds = [],
    strategy = 'INTERLEAVE_CLASSES',
    dryRun = false,
  } = req.body || {};

  if (!examId) {
    return res.status(400).json({ success: false, message: 'examId is required.' });
  }
  if (!Array.isArray(hallIds) || hallIds.length === 0) {
    return res.status(400).json({ success: false, message: 'Select at least one exam hall.' });
  }
  if (!Array.isArray(classIds) || classIds.length === 0) {
    return res.status(400).json({ success: false, message: 'Select at least one class.' });
  }

  const uniqueHallIds = Array.from(new Set(hallIds.map(String).filter(Boolean)));
  const uniqueClassIds = Array.from(new Set(classIds.map(String).filter(Boolean)));

  const exam = await prisma.exam.findUnique({ where: { id: examId }, select: { id: true, name: true } });
  if (!exam) {
    return res.status(404).json({ success: false, message: 'Exam not found.' });
  }

  const halls = await prisma.examHall.findMany({
    where: { id: { in: uniqueHallIds }, isActive: true },
  });
  if (halls.length === 0) {
    return res.status(400).json({ success: false, message: 'No active halls found.' });
  }

  // Keep user-selected hall ordering if provided
  const hallOrder = new Map<string, number>();
  uniqueHallIds.forEach((id: string, idx: number) => hallOrder.set(id, idx));
  halls.sort((a, b) => (hallOrder.get(a.id) ?? 999) - (hallOrder.get(b.id) ?? 999));

  const students = await prisma.student.findMany({
    where: { classId: { in: uniqueClassIds } },
    include: {
      user: { select: { id: true, name: true, photoUrl: true } },
      class: { select: { id: true, name: true, section: true } },
    },
  });

  if (students.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No students found in the selected classes. Please check class selection.',
    });
  }

  // Sort deterministically by class name/section then numeric rollNo
  students.sort((a, b) => {
    const ca = `${a.class?.name || ''}-${a.class?.section || ''}`;
    const cb = `${b.class?.name || ''}-${b.class?.section || ''}`;
    const cmp = ca.localeCompare(cb, undefined, { numeric: true });
    if (cmp !== 0) return cmp;
    return sortRollNo(a.rollNo, b.rollNo);
  });

  const alternateSkip = strategy === 'ALTERNATE_SEAT_SKIP';
  const allSlots: SeatSlot[] = [];
  for (const h of halls) {
    allSlots.push(...buildHallSlots(h, alternateSkip));
  }

  const totalStudents = students.length;
  const totalSeats = allSlots.length;
  const shortage = Math.max(0, totalStudents - totalSeats);

  // Arrange students according to selected strategy
  let orderedStudents: any[] = [];
  if (strategy === 'INTERLEAVE_CLASSES') {
    const buckets = new Map<string, any[]>();
    for (const s of students) {
      const key = s.classId || 'UNKNOWN';
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key)!.push(s);
    }

    // Track ALL classes already placed on each bench so 2- and 3-seater benches maximize mixing
    const bucketKeys = Array.from(buckets.keys());
    const keyOrder = new Map<string, number>();
    bucketKeys.forEach((k, idx) => keyOrder.set(k, idx));
    const benchClasses = new Map<string, Set<string>>();
    let roundIdx = 0;

    for (let i = 0; i < Math.min(totalStudents, totalSeats); i++) {
      const slot = allSlots[i];
      const benchKey = `${slot.hallId}:${slot.benchNumber}`;
      const usedOnBench = benchClasses.get(benchKey) || new Set<string>();

      const nonEmpty = bucketKeys.filter((k) => (buckets.get(k)?.length || 0) > 0);
      if (nonEmpty.length === 0) break;

      // Pick largest remaining bucket not yet present on this bench when possible
      const candidates = nonEmpty.filter((k) => !usedOnBench.has(k));
      const pool = candidates.length > 0 ? candidates : nonEmpty;
      const totalKeys = Math.max(1, bucketKeys.length);
      pool.sort((a, b) => {
        const diff = (buckets.get(b)?.length || 0) - (buckets.get(a)?.length || 0);
        if (diff !== 0) return diff;
        const rotA = ((keyOrder.get(a) ?? 0) - roundIdx % totalKeys + totalKeys) % totalKeys;
        const rotB = ((keyOrder.get(b) ?? 0) - roundIdx % totalKeys + totalKeys) % totalKeys;
        return rotA - rotB;
      });
      const chosenKey = pool[0];
      const st = buckets.get(chosenKey)!.shift()!;
      orderedStudents.push(st);
      usedOnBench.add(chosenKey);
      benchClasses.set(benchKey, usedOnBench);
      roundIdx += 1;
    }
  } else if (strategy === 'MIXED_RANDOM') {
    orderedStudents = shuffle(students);
  } else {
    orderedStudents = [...students];
  }

  const assignedCount = Math.min(orderedStudents.length, allSlots.length);
  const assignments = [];
  for (let i = 0; i < assignedCount; i++) {
    const student = orderedStudents[i];
    const slot = allSlots[i];
    assignments.push({
      examId,
      hallId: slot.hallId,
      studentId: student.id,
      rowNumber: slot.rowNumber,
      columnNumber: slot.columnNumber,
      benchNumber: slot.benchNumber,
      seatPosition: slot.seatPosition,
      seatLabel: slot.seatLabel,
      // metadata for dryRun preview only
      _hallName: slot.hallName,
      _classLabel: student.class ? `${student.class.name}-${student.class.section}` : 'Unassigned',
      _rollNo: student.rollNo,
    });
  }

  if (dryRun) {
    const summary = summarizeAllocations(
      assignments.map((a) => ({
        hallId: a.hallId,
        hallName: a._hallName,
        classLabel: a._classLabel,
        rollNo: a._rollNo,
      }))
    );
    return res.json({
      success: true,
      data: {
        dryRun: true,
        strategy,
        totalStudents,
        totalSeats,
        shortage,
        assignedCount,
        unassignedCount: Math.max(0, totalStudents - assignedCount),
        summary,
      },
    });
  }

  if (shortage > 0) {
    return res.status(400).json({
      success: false,
      message: `Not enough seats! ${totalStudents} students selected, but only ${totalSeats} seats available (${shortage} short). Please select more halls.`,
      data: { totalStudents, totalSeats, shortage },
    });
  }

  const dbRows = assignments.map((a) => ({
    examId: a.examId,
    hallId: a.hallId,
    studentId: a.studentId,
    rowNumber: a.rowNumber,
    columnNumber: a.columnNumber,
    benchNumber: a.benchNumber,
    seatPosition: a.seatPosition,
    seatLabel: a.seatLabel,
  }));

  await prisma.$transaction([
    prisma.examSeatingAllocation.deleteMany({ where: { examId } }),
    prisma.examSeatingAllocation.createMany({ data: dbRows }),
  ]);

  return res.json({
    success: true,
    message: `Successfully allocated ${dbRows.length} students across ${halls.length} exam halls!`,
    data: {
      totalStudents,
      totalSeats,
      assignedCount: dbRows.length,
      strategy,
    },
  });
};

export const swapSeats = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const { examId, allocationIdA, allocationIdB } = req.body || {};
  if (!examId || !allocationIdA || !allocationIdB || allocationIdA === allocationIdB) {
    return res.status(400).json({ success: false, message: 'Two distinct allocations are required to swap.' });
  }

  const [a, b] = await Promise.all([
    prisma.examSeatingAllocation.findFirst({ where: { id: allocationIdA, examId } }),
    prisma.examSeatingAllocation.findFirst({ where: { id: allocationIdB, examId } }),
  ]);
  if (!a || !b) {
    return res.status(404).json({ success: false, message: 'One or both seat allocations not found.' });
  }

  // Use a unique temporary sentinel on row -1 to avoid unique-index collision even under concurrent swaps
  const tmpPos = `TMP_${a.id.slice(0, 8)}`;
  await prisma.$transaction([
    prisma.examSeatingAllocation.update({
      where: { id: a.id },
      data: {
        hallId: b.hallId,
        rowNumber: -1,
        columnNumber: -1,
        benchNumber: -1,
        seatPosition: tmpPos,
        seatLabel: 'TMP',
      },
    }),
    prisma.examSeatingAllocation.update({
      where: { id: b.id },
      data: {
        hallId: a.hallId,
        rowNumber: a.rowNumber,
        columnNumber: a.columnNumber,
        benchNumber: a.benchNumber,
        seatPosition: a.seatPosition,
        seatLabel: a.seatLabel,
      },
    }),
    prisma.examSeatingAllocation.update({
      where: { id: a.id },
      data: {
        hallId: b.hallId,
        rowNumber: b.rowNumber,
        columnNumber: b.columnNumber,
        benchNumber: b.benchNumber,
        seatPosition: b.seatPosition,
        seatLabel: b.seatLabel,
      },
    }),
  ]);

  return res.json({ success: true, message: 'Seats swapped successfully.' });
};

export const moveSeat = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const { examId, allocationId, hallId, rowNumber, columnNumber, benchNumber, seatPosition } = req.body || {};
  if (!examId || !allocationId || !hallId || !rowNumber || !columnNumber || !seatPosition) {
    return res.status(400).json({ success: false, message: 'Missing required target seat details.' });
  }

  const existing = await prisma.examSeatingAllocation.findFirst({ where: { id: allocationId, examId } });
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Allocation not found.' });
  }

  const occupied = await prisma.examSeatingAllocation.findFirst({
    where: {
      examId,
      hallId,
      rowNumber: Number(rowNumber),
      columnNumber: Number(columnNumber),
      seatPosition: String(seatPosition),
    },
  });
  if (occupied && occupied.id !== existing.id) {
    return res.status(409).json({
      success: false,
      message: 'Target seat is already occupied. Use Swap Seats instead.',
    });
  }

  const bNo = Number(benchNumber) || Number(rowNumber);
  const pos = String(seatPosition) as SeatPosition;
  const seatLabel = pos === 'CENTER' ? `R${rowNumber}-B${bNo}` : `R${rowNumber}-B${bNo}-${posShort(pos)}`;

  const updated = await prisma.examSeatingAllocation.update({
    where: { id: existing.id },
    data: {
      hallId,
      rowNumber: Number(rowNumber),
      columnNumber: Number(columnNumber),
      benchNumber: bNo,
      seatPosition: pos,
      seatLabel,
    },
  });

  return res.json({ success: true, data: updated, message: 'Student moved to new seat.' });
};

export const clearExamAllocations = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const { examId } = req.params;
  const result = await prisma.examSeatingAllocation.deleteMany({ where: { examId } });
  return res.json({
    success: true,
    message: `Cleared ${result.count} seat allocations.`,
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. INVIGILATOR DUTIES
// ─────────────────────────────────────────────────────────────────────────────

export const listExamDuties = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const { examId } = req.params;
  const duties = await prisma.examInvigilatorDuty.findMany({
    where: { examId },
    include: {
      hall: true,
      teacher: {
        include: {
          user: { select: { id: true, name: true, phone: true, photoUrl: true } },
        },
      },
    },
    orderBy: [{ examDate: 'asc' }, { session: 'asc' }, { hall: { name: 'asc' } }],
  });
  return res.json({ success: true, data: duties });
};

export const assignExamDuty = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const { examId, hallId, teacherId, examDate, session = 'FN', startTime, endTime, role = 'INVIGILATOR', notes } = req.body || {};

  if (!examId || !hallId || !teacherId || !examDate) {
    return res.status(400).json({
      success: false,
      message: 'examId, hallId, teacherId, and examDate are required.',
    });
  }

  let dateObj: Date;
  try {
    dateObj = normalizeDateOnly(examDate);
  } catch {
    return res.status(400).json({ success: false, message: 'Invalid examDate.' });
  }

  const normalizedSession = String(session || 'FN').toUpperCase();

  // Verify foreign keys exist so errors return clean 404 instead of 500
  const [examExists, hallExists, teacherExists] = await Promise.all([
    prisma.exam.findUnique({ where: { id: examId }, select: { id: true } }),
    prisma.examHall.findUnique({ where: { id: hallId }, select: { id: true } }),
    prisma.teacher.findUnique({ where: { id: teacherId }, select: { id: true } }),
  ]);
  if (!examExists) return res.status(404).json({ success: false, message: 'Selected exam not found.' });
  if (!hallExists) return res.status(404).json({ success: false, message: 'Selected exam hall not found.' });
  if (!teacherExists) return res.status(404).json({ success: false, message: 'Selected teacher not found.' });

  // Check teacher double-booking across all halls on the same date & overlapping session
  const sameDayDuties = await prisma.examInvigilatorDuty.findMany({
    where: {
      teacherId,
      examDate: dateObj,
    },
    include: { hall: { select: { name: true } } },
  });
  const conflict = sameDayDuties.find((d) => sessionsOverlap(d.session, normalizedSession));
  if (conflict) {
    return res.status(409).json({
      success: false,
      message: `This teacher is already assigned to ${conflict.hall.name} (${conflict.session}) on this date.`,
    });
  }

  const duty = await prisma.examInvigilatorDuty.create({
    data: {
      examId,
      hallId,
      teacherId,
      examDate: dateObj,
      session: normalizedSession,
      startTime: startTime ? String(startTime).trim() : null,
      endTime: endTime ? String(endTime).trim() : null,
      role: String(role || 'INVIGILATOR').toUpperCase(),
      notes: notes ? String(notes).trim() : null,
    },
    include: {
      hall: true,
      teacher: {
        include: {
          user: { select: { id: true, name: true, phone: true, photoUrl: true } },
        },
      },
    },
  });

  return res.status(201).json({ success: true, data: duty });
};

export const autoAssignDuties = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const {
    examId,
    examDate,
    session = 'FN',
    startTime = '09:30 AM',
    endTime = '12:30 PM',
    avoidOwnClassTeacher = true,
    hallIds = [],
  } = req.body || {};

  if (!examId || !examDate) {
    return res.status(400).json({ success: false, message: 'examId and examDate are required.' });
  }

  let dateObj: Date;
  try {
    dateObj = normalizeDateOnly(examDate);
  } catch {
    return res.status(400).json({ success: false, message: 'Invalid examDate.' });
  }

  const normalizedSession = String(session || 'FN').toUpperCase();

  // Determine target halls: explicit hallIds, or halls already allocated for this exam
  let targetHallIds: string[] = Array.isArray(hallIds) && hallIds.length > 0 ? hallIds : [];
  const allocations = await prisma.examSeatingAllocation.findMany({
    where: { examId },
    include: { student: { include: { class: { select: { classTeacherId: true } } } } },
  });

  if (targetHallIds.length === 0) {
    targetHallIds = Array.from(new Set(allocations.map((a) => a.hallId)));
  }
  if (targetHallIds.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No allocated halls found for this exam. Allocate seats or select halls first.',
    });
  }

  // Build map of hallId -> classTeacherIds inside that hall
  const hallClassTeachers = new Map<string, Set<string>>();
  for (const a of allocations) {
    const ctId = a.student?.class?.classTeacherId;
    if (!ctId) continue;
    if (!hallClassTeachers.has(a.hallId)) hallClassTeachers.set(a.hallId, new Set());
    hallClassTeachers.get(a.hallId)!.add(ctId);
  }

  // Existing duties on this date (to prevent double booking) and in this exam (for fair rotation)
  const [sameDayDuties, examAllDuties, teachers] = await Promise.all([
    prisma.examInvigilatorDuty.findMany({ where: { examDate: dateObj } }),
    prisma.examInvigilatorDuty.findMany({ where: { examId } }),
    prisma.teacher.findMany({
      include: { user: { select: { name: true, isActive: true } } },
      orderBy: [{ employeeId: 'asc' }],
    }),
  ]);

  const activeTeachers = teachers.filter((t) => t.user?.isActive !== false);
  const busyTeacherIds = new Set(
    sameDayDuties
      .filter((d) => sessionsOverlap(d.session, normalizedSession))
      .map((d) => d.teacherId)
  );
  const alreadyCoveredHallIds = new Set(
    sameDayDuties
      .filter((d) => d.examId === examId && sessionsOverlap(d.session, normalizedSession))
      .map((d) => d.hallId)
  );

  // Load-balance: teachers with fewest duties in this exam go first
  const dutyCount = new Map<string, number>();
  for (const d of examAllDuties) {
    dutyCount.set(d.teacherId, (dutyCount.get(d.teacherId) || 0) + 1);
  }

  const created: any[] = [];
  const skippedHalls: string[] = [];

  for (const hallId of targetHallIds) {
    if (alreadyCoveredHallIds.has(hallId)) {
      skippedHalls.push(hallId);
      continue;
    }
    const ctSet = hallClassTeachers.get(hallId) || new Set<string>();
    const available = activeTeachers
      .filter((t) => !busyTeacherIds.has(t.id))
      .sort((a, b) => (dutyCount.get(a.id) || 0) - (dutyCount.get(b.id) || 0));

    if (available.length === 0) {
      skippedHalls.push(hallId);
      continue;
    }

    let pick = available[0];
    if (avoidOwnClassTeacher) {
      const nonCt = available.find((t) => !ctSet.has(t.id));
      if (nonCt) pick = nonCt;
    }

    const duty = await prisma.examInvigilatorDuty.create({
      data: {
        examId,
        hallId,
        teacherId: pick.id,
        examDate: dateObj,
        session: normalizedSession,
        startTime: startTime ? String(startTime).trim() : null,
        endTime: endTime ? String(endTime).trim() : null,
        role: 'INVIGILATOR',
      },
      include: {
        hall: true,
        teacher: { include: { user: { select: { id: true, name: true, phone: true } } } },
      },
    });
    created.push(duty);
    busyTeacherIds.add(pick.id);
    dutyCount.set(pick.id, (dutyCount.get(pick.id) || 0) + 1);
  }

  return res.json({
    success: true,
    data: { assignedCount: created.length, skippedCount: skippedHalls.length, duties: created },
    message:
      created.length > 0
        ? `Auto-assigned ${created.length} invigilators (${skippedHalls.length} skipped — already covered or no free teacher).`
        : 'No new duties assigned. All halls are already covered or no free teachers are available.',
  });
};

export const deleteExamDuty = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const { id } = req.params;
  const existing = await prisma.examInvigilatorDuty.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Invigilator duty not found.' });
  }
  await prisma.examInvigilatorDuty.delete({ where: { id } });
  return res.json({ success: true, message: 'Invigilator duty removed.' });
};

export const getMyInvigilatorDuties = async (req: Request, res: Response) => {
  await ensureExamHallTables();
  const userId = (req as any).user?.id || (req as any).user?.userId;
  if (!userId) {
    return res.status(401).json({ success: false, message: 'Unauthorized.' });
  }
  const teacher = await prisma.teacher.findUnique({ where: { userId } });
  if (!teacher) {
    return res.json({ success: true, data: [] });
  }
  const duties = await prisma.examInvigilatorDuty.findMany({
    where: { teacherId: teacher.id },
    include: {
      exam: { select: { id: true, name: true, term: true, examDate: true } },
      hall: true,
    },
    orderBy: [{ examDate: 'asc' }, { session: 'asc' }],
  });
  return res.json({ success: true, data: duties });
};
