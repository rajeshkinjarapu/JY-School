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
import {
  getVendors,
  createVendor,
  updateVendor,
  deleteVendor,
  getPurchaseOrders,
  createPurchaseOrder,
  updatePurchaseOrderStatus,
  deletePurchaseOrder,
  getSchoolExpenses,
  createSchoolExpense,
  deleteSchoolExpense,
  getDepartmentAnalytics,
} from '../controllers/inventoryPhase2.controller';
import {
  getAssets,
  lookupAssetByTag,
  createAsset,
  updateAsset,
  deleteAsset,
  addAssetLog,
  getDistributions,
  createDistribution,
  updateDistributionPayment,
  deleteDistribution,
} from '../controllers/inventoryPhase3.controller';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();
router.use(authenticate);

// ── Phase 1: Core Stock & Issue/Return ──
router.get('/summary', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT', 'TEACHER'), getInventorySummary);
router.get('/items', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT', 'TEACHER'), getInventoryItems);
router.post('/items', authorize('SUPER_ADMIN', 'ADMIN'), createInventoryItem);
router.put('/items/:id', authorize('SUPER_ADMIN', 'ADMIN'), updateInventoryItem);
router.delete('/items/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteInventoryItem);

router.get('/transactions', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT'), getInventoryTransactions);
router.post('/stock-in', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), recordStockIn);
router.post('/issue', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'TEACHER'), issueInventoryItem);
router.put('/transactions/:id/return', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE'), updateIssuedTransactionStatus);

// ── Phase 2: Vendors / Suppliers ──
router.get('/vendors', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT'), getVendors);
router.post('/vendors', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), createVendor);
router.put('/vendors/:id', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), updateVendor);
router.delete('/vendors/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteVendor);

// ── Phase 2: Purchase Orders ──
router.get('/purchase-orders', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT'), getPurchaseOrders);
router.post('/purchase-orders', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), createPurchaseOrder);
router.put('/purchase-orders/:id/status', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), updatePurchaseOrderStatus);
router.delete('/purchase-orders/:id', authorize('SUPER_ADMIN', 'ADMIN'), deletePurchaseOrder);

// ── Phase 2: School Expenses (Finance Sync) & Analytics ──
router.get('/expenses', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), getSchoolExpenses);
router.post('/expenses', authorize('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'), createSchoolExpense);
router.delete('/expenses/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteSchoolExpense);
router.get('/analytics/departments', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT'), getDepartmentAnalytics);

// ── Phase 3: Fixed Assets & QR Tracking ──
router.get('/assets', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT', 'TEACHER'), getAssets);
router.get('/assets/lookup/:tag', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT', 'TEACHER', 'SECURITY'), lookupAssetByTag);
router.post('/assets', authorize('SUPER_ADMIN', 'ADMIN'), createAsset);
router.put('/assets/:id', authorize('SUPER_ADMIN', 'ADMIN'), updateAsset);
router.delete('/assets/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteAsset);
router.post('/assets/:id/logs', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'TEACHER'), addAssetLog);

// ── Phase 3: Uniform & Books Student Distribution ──
router.get('/distributions', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT'), getDistributions);
router.post('/distributions', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT'), createDistribution);
router.put('/distributions/:id/payment', authorize('SUPER_ADMIN', 'ADMIN', 'FRONT_OFFICE', 'ACCOUNTANT'), updateDistributionPayment);
router.delete('/distributions/:id', authorize('SUPER_ADMIN', 'ADMIN'), deleteDistribution);

export default router;
