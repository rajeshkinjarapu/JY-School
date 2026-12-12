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
import {
  requestGatePass,
  getAllGatePasses,
  getGatePassById,
  approveGatePassByWarden,
  approveGatePassByParent,
  rejectGatePass,
  markExit,
  markEntry,
  getActiveGatePasses,
  getStudentGatePassHistory,
  cancelGatePass,
} from '../controllers/hostelGatePass.controller';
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

// Gate Pass
router.get('/gate-passes', getAllGatePasses);
router.get('/gate-passes/active', getActiveGatePasses);
router.get('/gate-passes/:id', getGatePassById);
router.get('/gate-passes/student/:studentId/history', getStudentGatePassHistory);
router.post('/gate-passes', requestGatePass);
router.put('/gate-passes/:id/approve-warden', authorize('SUPER_ADMIN', 'ADMIN'), approveGatePassByWarden);
router.put('/gate-passes/:id/approve-parent', approveGatePassByParent);
router.put('/gate-passes/:id/reject', authorize('SUPER_ADMIN', 'ADMIN'), rejectGatePass);
router.put('/gate-passes/:id/exit', authorize('SUPER_ADMIN', 'ADMIN', 'SECURITY'), markExit);
router.put('/gate-passes/:id/entry', authorize('SUPER_ADMIN', 'ADMIN', 'SECURITY'), markEntry);
router.delete('/gate-passes/:id', cancelGatePass);

export default router;
