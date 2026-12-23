import { Router } from 'express';
import {
  getInventorySummary,
  getInventoryItems,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  getInventoryTransactions,
  recordStockIn,
  issueInventoryItem,
  updateIssuedTransactionStatus,
} from '../controllers/inventory.controller';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();
router.use(authenticate);

router.get('/summary', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT'), getInventorySummary);
router.get('/items', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT'), getInventoryItems);
router.post('/items', authorize('SUPER_ADMIN', 'ADMIN'), createInventoryItem);
router.put('/items/:id', authorize('SUPER_ADMIN', 'ADMIN'), updateInventoryItem);
router.delete('/items/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteInventoryItem);

router.get('/transactions', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT'), getInventoryTransactions);
router.post('/stock-in', authorize('SUPER_ADMIN', 'ADMIN'), recordStockIn);
router.post('/issue', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE'), issueInventoryItem);
router.put('/transactions/:id/return', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE'), updateIssuedTransactionStatus);

export default router;
