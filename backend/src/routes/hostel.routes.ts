import { Router } from 'express';
import {
  createHostel,
  getAllHostels,
  getHostelById,
  updateHostel,
  addRoom,
  getRoomsByHostel,
  updateRoom,
  getRoomDetails,
} from '../controllers/hostel.controller';
import {
  allocateStudent,
  getAllAllocations,
  getStudentAllocation,
  transferRoom,
  checkOutStudent,
} from '../controllers/hostelAllocation.controller';
import {
  markAttendance,
  getAttendanceByDate,
  getStudentAttendance,
  updateAttendance,
  bulkMarkAttendance,
} from '../controllers/hostelAttendance.controller';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();
router.use(authenticate);

// Hostel setup
router.get('/hostels', getAllHostels);
router.post('/hostels', authorize('SUPER_ADMIN', 'ADMIN'), createHostel);
router.get('/hostels/:id', getHostelById);
router.put('/hostels/:id', authorize('SUPER_ADMIN', 'ADMIN'), updateHostel);

// Rooms & beds
router.post('/rooms', authorize('SUPER_ADMIN', 'ADMIN'), addRoom);
router.get('/rooms/:id', getRoomDetails);
router.put('/rooms/:id', authorize('SUPER_ADMIN', 'ADMIN'), updateRoom);
router.get('/hostels/:hostelId/rooms', getRoomsByHostel);

// Allocations
router.get('/allocations', getAllAllocations);
router.post('/allocations', authorize('SUPER_ADMIN', 'ADMIN'), allocateStudent);
router.post('/allocations/transfer', authorize('SUPER_ADMIN', 'ADMIN'), transferRoom);
router.post('/allocations/checkout', authorize('SUPER_ADMIN', 'ADMIN'), checkOutStudent);
router.get('/allocations/student/:studentId', getStudentAllocation);

// Attendance
router.get('/attendance/student/:studentId', getStudentAttendance);
router.get('/attendance/:date', getAttendanceByDate);
router.post('/attendance/mark', authorize('SUPER_ADMIN', 'ADMIN'), markAttendance);
router.post('/attendance/bulk', authorize('SUPER_ADMIN', 'ADMIN'), bulkMarkAttendance);
router.put('/attendance/:id', authorize('SUPER_ADMIN', 'ADMIN'), updateAttendance);

export default router;
