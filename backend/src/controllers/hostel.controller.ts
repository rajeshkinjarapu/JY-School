import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';

// ============ HOSTEL SETUP ============

// Create Hostel
export const createHostel = async (req: Request, res: Response) => {
  const { name, type, capacity, totalFloors, wardenId, address, contactNumber } = req.body;

  const hostel = await prisma.hostel.create({
    data: {
      name,
      type,
      capacity,
      totalFloors: totalFloors || 1,
      wardenId,
      address,
      contactNumber,
    },
    include: {
      warden: {
        include: {
          user: true,
        },
      },
    },
  });

  res.json({ success: true, data: hostel });
};

// Get All Hostels
export const getAllHostels = async (req: Request, res: Response) => {
  const hostels = await prisma.hostel.findMany({
    where: { isActive: true },
    include: {
      warden: {
        include: {
          user: true,
        },
      },
      _count: {
        select: {
          rooms: true,
          allocations: { where: { status: 'ACTIVE' } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: hostels });
};

// Get Single Hostel
export const getHostelById = async (req: Request, res: Response) => {
  const { id } = req.params;

  const hostel = await prisma.hostel.findUnique({
    where: { id },
    include: {
      warden: {
        include: {
          user: true,
        },
      },
      rooms: {
        orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
      },
      _count: {
        select: {
          allocations: { where: { status: 'ACTIVE' } },
        },
      },
    },
  });

  if (!hostel) {
    return res.status(404).json({ success: false, message: 'Hostel not found' });
  }

  res.json({ success: true, data: hostel });
};

// Update Hostel
export const updateHostel = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, type, capacity, totalFloors, wardenId, address, contactNumber, isActive } = req.body;

  const hostel = await prisma.hostel.update({
    where: { id },
    data: {
      name,
      type,
      capacity,
      totalFloors,
      wardenId,
      address,
      contactNumber,
      isActive,
    },
    include: {
      warden: {
        include: {
          user: true,
        },
      },
    },
  });

  res.json({ success: true, data: hostel });
};

// ============ ROOM MANAGEMENT ============

// Add Room
export const addRoom = async (req: Request, res: Response) => {
  const { hostelId, roomNumber, floor, roomType, capacity, hasAttachedBathroom, hasBalcony, area, rentPerBed, amenities } = req.body;

  const room = await prisma.hostelRoom.create({
    data: {
      hostelId,
      roomNumber,
      floor,
      roomType,
      capacity,
      hasAttachedBathroom: hasAttachedBathroom || false,
      hasBalcony: hasBalcony || false,
      area,
      rentPerBed,
      amenities: amenities ? JSON.stringify(amenities) : null,
    },
  });

  // Create beds for this room
  const beds = [];
  for (let i = 1; i <= capacity; i++) {
    beds.push({
      roomId: room.id,
      bedNumber: `B${i}`,
    });
  }

  await prisma.hostelBed.createMany({
    data: beds,
  });

  // Update hostel total rooms count
  await prisma.hostel.update({
    where: { id: hostelId },
    data: {
      totalRooms: {
        increment: 1,
      },
    },
  });

  res.json({ success: true, data: room });
};

// Get Rooms by Hostel
export const getRoomsByHostel = async (req: Request, res: Response) => {
  const { hostelId } = req.params;

  const rooms = await prisma.hostelRoom.findMany({
    where: { hostelId },
    include: {
      beds: {
        include: {
          student: {
            include: {
              user: true,
            },
          },
        },
      },
    },
    orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
  });

  res.json({ success: true, data: rooms });
};

// Update Room
export const updateRoom = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { roomNumber, floor, roomType, capacity, hasAttachedBathroom, hasBalcony, area, rentPerBed, status, amenities } = req.body;

  const room = await prisma.hostelRoom.update({
    where: { id },
    data: {
      roomNumber,
      floor,
      roomType,
      capacity,
      hasAttachedBathroom,
      hasBalcony,
      area,
      rentPerBed,
      status,
      amenities: amenities ? JSON.stringify(amenities) : undefined,
    },
  });

  res.json({ success: true, data: room });
};

// Get Room Details with Beds
export const getRoomDetails = async (req: Request, res: Response) => {
  const { id } = req.params;

  const room = await prisma.hostelRoom.findUnique({
    where: { id },
    include: {
      hostel: true,
      beds: {
        include: {
          student: {
            include: {
              user: true,
              class: true,
            },
          },
        },
      },
    },
  });

  if (!room) {
    return res.status(404).json({ success: false, message: 'Room not found' });
  }

  res.json({ success: true, data: room });
};
