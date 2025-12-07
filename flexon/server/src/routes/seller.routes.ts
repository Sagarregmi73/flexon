import { Router } from 'express';
import {
    createSellerProfile,
    getMySellerProfile,
    approveSeller,
    getDashboardStats,
    getMyOrders,
    getOrderCustomerDetails,
    submitSellerApplication
} from '../controllers/seller.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Public route - seller application (no authentication required)
router.post('/apply', submitSellerApplication);

// Protected routes
router.post('/register', authenticate, createSellerProfile);
router.get('/profile', authenticate, authorize('seller', 'admin'), getMySellerProfile);

// Seller dashboard routes
router.get('/dashboard', authenticate, authorize('seller'), getDashboardStats);
router.get('/orders', authenticate, authorize('seller'), getMyOrders);
router.get('/orders/:orderId/customer', authenticate, authorize('seller'), getOrderCustomerDetails);

// Admin only
router.put('/:id/approve', authenticate, authorize('admin'), approveSeller);

export default router;
