import { Router } from 'express';
import { createOrder, getMyOrders, getOrder, updateOrderStatus, getSellerOrders } from '../controllers/order.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Customer routes
router.post('/', authenticate, createOrder);
router.get('/my-orders', authenticate, getMyOrders);
router.get('/:id', authenticate, getOrder);

// Seller routes
router.get('/seller/orders', authenticate, authorize('seller', 'admin'), getSellerOrders);

// Admin/Seller routes
router.put('/:id/status', authenticate, authorize('seller', 'admin'), updateOrderStatus);

export default router;
