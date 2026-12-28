import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import {
  listExamHalls,
  createExamHall,
  updateExamHall,
  deleteExamHall,
  importHallsFromClasses,
  getExamAllocations,
  getExamSeatsMap,
  autoAllocateSeats,
  swapSeats,
  moveSeat,
  clearExamAllocations,
  listExamDuties,
  assignExamDuty,
  autoAssignDuties,
  deleteExamDuty,
  getMyInvigilatorDuties,
} from '../controllers/examHall.controller';

const router = Router();
router.use(authenticate);

const adminOnly = authorize('SUPER_ADMIN', 'ADMIN');
const staffRead = authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER');

// Teacher self-service duties
router.get('/my-duties', staffRead, getMyInvigilatorDuties);

// Master Exam Halls
router.get('/', staffRead, listExamHalls);
router.post('/', adminOnly, createExamHall);
router.post('/import-from-classes', adminOnly, importHallsFromClasses);
router.put('/:id', adminOnly, updateExamHall);
router.delete('/:id', adminOnly, deleteExamHall);

// Exam Seating Allocations
router.get('/exam/:examId/allocations', staffRead, getExamAllocations);
router.get('/exam/:examId/seats-map', authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT'), getExamSeatsMap);
router.post('/auto-allocate', adminOnly, autoAllocateSeats);
router.post('/swap-seats', adminOnly, swapSeats);
router.post('/move-seat', adminOnly, moveSeat);
router.delete('/exam/:examId/allocations', adminOnly, clearExamAllocations);

// Invigilator Duties
router.get('/exam/:examId/duties', staffRead, listExamDuties);
router.post('/duties', adminOnly, assignExamDuty);
router.post('/duties/auto-assign', adminOnly, autoAssignDuties);
router.delete('/duties/:id', adminOnly, deleteExamDuty);

export default router;
