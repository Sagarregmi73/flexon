import { Request, Response, NextFunction } from 'express';
import orderRepository from '../repositories/OrderRepository';
import sellerRepository from '../repositories/SellerRepository';
import { AppError } from '../middleware/error';
import logger from '../utils/logger';
import { z } from 'zod';

const createOrderSchema = z.object({
    shippingAddress: z.string().min(10, 'Shipping address too short'),
    paymentMethod: z.string().min(2, 'Payment method required'),
});

/**
 * Create new order from cart
 */
export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            const error: AppError = new Error('Not authenticated');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        const validatedData = createOrderSchema.parse(req.body);

        const order = await orderRepository.createOrder({
            userId: req.user.userId,
            shippingAddress: validatedData.shippingAddress,
            paymentMethod: validatedData.paymentMethod,
        });

        logger.info(`Order created: ${order.id} by user ${req.user.userId}`);

        res.status(201).json({
            status: 'success',
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get user's orders
 */
export const getMyOrders = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            const error: AppError = new Error('Not authenticated');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;

        const result = await orderRepository.findByUserId(req.user.userId, page, limit);

        res.status(200).json({
            status: 'success',
            data: {
                orders: result.orders,
                total: result.total,
                page,
                totalPages: Math.ceil(result.total / limit),
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get order by ID
 */
export const getOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            const error: AppError = new Error('Not authenticated');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        const { id } = req.params;
        const order = await orderRepository.findById(id);

        if (!order) {
            const error: AppError = new Error('Order not found');
            error.statusCode = 404;
            error.isOperational = true;
            throw error;
        }

        // Check if user owns this order (or is admin)
        if (order.user_id !== req.user.userId && req.user.role !== 'admin') {
            const error: AppError = new Error('Access denied');
            error.statusCode = 403;
            error.isOperational = true;
            throw error;
        }

        res.status(200).json({
            status: 'success',
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update order status (Admin/Seller)
 */
export const updateOrderStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            const error: AppError = new Error('Not authenticated');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];
        if (!validStatuses.includes(status)) {
            const error: AppError = new Error('Invalid status');
            error.statusCode = 400;
            error.isOperational = true;
            throw error;
        }

        const order = await orderRepository.updateStatus(id, status);

        if (!order) {
            const error: AppError = new Error('Order not found');
            error.statusCode = 404;
            error.isOperational = true;
            throw error;
        }

        logger.info(`Order ${id} status updated to ${status}`);

        res.status(200).json({
            status: 'success',
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get seller's orders
 */
export const getSellerOrders = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            const error: AppError = new Error('Not authenticated');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        const seller = await sellerRepository.findByUserId(req.user.userId);
        if (!seller) {
            const error: AppError = new Error('Seller profile not found');
            error.statusCode = 404;
            error.isOperational = true;
            throw error;
        }

        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;

        const result = await orderRepository.findBySellerId(seller.id, page, limit);

        res.status(200).json({
            status: 'success',
            data: {
                orders: result.orders,
                total: result.total,
                page,
                totalPages: Math.ceil(result.total / limit),
            },
        });
    } catch (error) {
        next(error);
    }
};
