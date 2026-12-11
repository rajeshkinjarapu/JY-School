import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';

// Allocate Student to Hostel
export const allocateStudent = async (req: Request, res: Response) => {
  const { studentId, hostelId, roomId, bedId, checkInDate, academicYear, monthlyRent, depositAmount } = req.body;
  const userId = (req as any).user?.id;

  // Check if bed is available
  const bed = await prisma.hostelBed.findUnique({
    where: { id: bedId },
    include: { room: true },
  });

  if (!bed) {
    return res.status(404).json({ success: false, message: 'Bed not found' });
  }

  if (bed.status !== 'VACANT') {
    return res.status(400).json({ success: false, message: 'Bed is not available' });
  }

  // Check if student already allocated
  const existing = await prisma.hostelAllocation.findFirst({
    where: {
      studentId,
      status: 'ACTIVE',
    },
  });

  if (existing) {
    return res.status(400).json({ success: false, message: 'Student already allocated to a hostel' });
  }

  // Create allocation + occupy bed + bump room occupancy atomically
  const newOccupancy = bed.room.currentOccupancy + 1;
  const allocation = await prisma.$transaction(async (tx) => {
    const created = await tx.hostelAllocation.create({
      data: {
        studentId,
        hostelId,
        roomId,
        bedId,
        checkInDate: new Date(checkInDate),
        academicYear,
        monthlyRent,
        depositAmount,
        createdBy: userId,
      },
      include: {
        student: {
          include: {
            user: true,
            class: true,
          },
        },
        hostel: true,
        room: true,
        bed: true,
      },
    });

    // Update bed status
    await tx.hostelBed.update({
      where: { id: bedId },
      data: {
        status: 'OCCUPIED',
        studentId,
        allocationDate: new Date(checkInDate),
      },
    });

    // Update room occupancy
    await tx.hostelRoom.update({
      where: { id: roomId },
      data: {
        currentOccupancy: {
          increment: 1,
        },
        status: newOccupancy >= bed.room.capacity ? 'FULL' : 'AVAILABLE',
      },
    });

    return created;
  });

  res.json({ success: true, data: allocation, message: 'Student allocated successfully' });
};

// Get All Allocations
export const getAllAllocations = async (req: Request, res: Response) => {
  const { hostelId, status } = req.query;

  const where: any = {};
  if (hostelId) where.hostelId = hostelId as string;
  if (status) where.status = status as string;

  const allocations = await prisma.hostelAllocation.findMany({
    where,
    include: {
      student: {
        include: {
          user: true,
          class: true,
        },
      },
      hostel: true,
      room: true,
      bed: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: allocations });
};

// Get Student Allocation
export const getStudentAllocation = async (req: Request, res: Response) => {
  const { studentId } = req.params;

  const allocation = await prisma.hostelAllocation.findFirst({
    where: {
      studentId,
      status: 'ACTIVE',
    },
    include: {
      hostel: true,
      room: {
        include: {
          beds: {
            where: {
              status: 'OCCUPIED',
            },
            include: {
              student: {
                include: {
                  user: true,
                },
              },
            },
          },
        },
      },
      bed: true,
    },
  });

  res.json({ success: true, data: allocation });
};

// Transfer Room
export const transferRoom = async (req: Request, res: Response) => {
  const { allocationId, newRoomId, newBedId, transferDate, reason } = req.body;

  const allocation = await prisma.hostelAllocation.findUnique({
    where: { id: allocationId },
    include: { room: true, bed: true },
  });

  if (!allocation) {
    return res.status(404).json({ success: false, message: 'Allocation not found' });
  }

  // Check new bed availability
  const newBed = await prisma.hostelBed.findUnique({
    where: { id: newBedId },
    include: { room: true },
  });

  if (!newBed || newBed.status !== 'VACANT') {
    return res.status(400).json({ success: false, message: 'New bed is not available' });
  }

  const oldRoomId = allocation.roomId;
  const oldBedId = allocation.bedId;
  const oldRoomNewOccupancy = Math.max(0, allocation.room.currentOccupancy - 1);
  const newRoomNewOccupancy = newBed.room.currentOccupancy + 1;

  // Move allocation between rooms atomically, keeping both rooms' status correct
  await prisma.$transaction(async (tx) => {
    await tx.hostelAllocation.update({
      where: { id: allocationId },
      data: {
        roomId: newRoomId,
        bedId: newBedId,
        remarks: `Transferred from Room ${allocation.room.roomNumber} to ${newBed.room.roomNumber}. Reason: ${reason}`,
      },
    });

    // Free old bed
    await tx.hostelBed.update({
      where: { id: oldBedId },
      data: {
        status: 'VACANT',
        studentId: null,
        allocationDate: null,
      },
    });

    // Occupy new bed
    await tx.hostelBed.update({
      where: { id: newBedId },
      data: {
        status: 'OCCUPIED',
        studentId: allocation.studentId,
        allocationDate: new Date(transferDate),
      },
    });

    // Update old room occupancy + status based on the new count
    await tx.hostelRoom.update({
      where: { id: oldRoomId },
      data: {
        currentOccupancy: {
          decrement: 1,
        },
        status: oldRoomNewOccupancy >= allocation.room.capacity ? 'FULL' : 'AVAILABLE',
      },
    });

    // Update new room occupancy + status based on the new count
    await tx.hostelRoom.update({
      where: { id: newRoomId },
      data: {
        currentOccupancy: {
          increment: 1,
        },
        status: newRoomNewOccupancy >= newBed.room.capacity ? 'FULL' : 'AVAILABLE',
      },
    });
  });

  res.json({ success: true, message: 'Room transferred successfully' });
};

// Check Out Student
export const checkOutStudent = async (req: Request, res: Response) => {
  const { allocationId, checkOutDate, depositRefunded } = req.body;

  const allocation = await prisma.hostelAllocation.findUnique({
    where: { id: allocationId },
    include: { room: true },
  });

  if (!allocation) {
    return res.status(404).json({ success: false, message: 'Allocation not found' });
  }

  const roomNewOccupancy = Math.max(0, (allocation.room?.currentOccupancy ?? 1) - 1);

  // Release allocation + bed + room occupancy atomically
  await prisma.$transaction(async (tx) => {
    // Update allocation
    await tx.hostelAllocation.update({
      where: { id: allocationId },
      data: {
        status: 'CHECKED_OUT',
        checkOutDate: new Date(checkOutDate),
        depositRefunded: depositRefunded || false,
      },
    });

    // Free bed
    await tx.hostelBed.update({
      where: { id: allocation.bedId },
      data: {
        status: 'VACANT',
        studentId: null,
        allocationDate: null,
      },
    });

    // Update room occupancy
    await tx.hostelRoom.update({
      where: { id: allocation.roomId },
      data: {
        currentOccupancy: {
          decrement: 1,
        },
        status: roomNewOccupancy >= (allocation.room?.capacity ?? 0) ? 'FULL' : 'AVAILABLE',
      },
    });
  });

  res.json({ success: true, message: 'Student checked out successfully' });
};
