import { Request, Response, NextFunction } from 'express';
import sellerRepository from '../repositories/SellerRepository';
import sellerApplicationRepository from '../repositories/SellerApplicationRepository';
import { AppError } from '../middleware/error';
import logger from '../utils/logger';
import { z } from 'zod';

const sellerApplicationSchema = z.object({
    email: z.string().email('Invalid email address'),
    firstName: z.string().min(2, 'First name must be at least 2 characters'),
    lastName: z.string().min(2, 'Last name must be at least 2 characters'),
    phone: z.string().min(10, 'Phone must be at least 10 characters'),
    businessName: z.string().min(3, 'Business name must be at least 3 characters'),
    businessDescription: z.string().optional(),
    businessAddress: z.string().optional(),
    taxId: z.string().optional(),
    bankAccountNumber: z.string().optional(),
});

const createSellerSchema = z.object({
    businessName: z.string().min(3, 'Business name must be at least 3 characters'),
    businessDescription: z.string().optional(),
    businessAddress: z.string().optional(),
    taxId: z.string().optional(),
    bankAccountNumber: z.string().optional(),
});

/**
 * Submit seller application (Public - no authentication required)
 */
export const submitSellerApplication = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // Validate input
        const validatedData = sellerApplicationSchema.parse(req.body);

        // Check if email already has an application
        const existingApplication = await sellerApplicationRepository.getByEmail(validatedData.email);
        if (existingApplication) {
            if (existingApplication.status === 'pending') {
                const error: AppError = new Error('You already have a pending application');
                error.statusCode = 400;
                error.isOperational = true;
                throw error;
            } else if (existingApplication.status === 'approved') {
                const error: AppError = new Error('Your application has already been approved');
                error.statusCode = 400;
                error.isOperational = true;
                throw error;
            }
        }

        // Create seller application
        const application = await sellerApplicationRepository.create(validatedData);

        logger.info(`Seller application submitted: ${validatedData.email}`);

        res.status(201).json({
            status: 'success',
            message: 'Application submitted successfully. You will receive login credentials via email once approved.',
            data: { application },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Create seller profile (Authenticated users)
 */
export const createSellerProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            const error: AppError = new Error('Not authenticated');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        // Check if seller profile already exists
        const existing = await sellerRepository.findByUserId(req.user.userId);
        if (existing) {
            const error: AppError = new Error('Seller profile already exists');
            error.statusCode = 400;
            error.isOperational = true;
            throw error;
        }

        // Validate input
        const validatedData = createSellerSchema.parse(req.body);

        // Create seller profile
        const seller = await sellerRepository.create({
            userId: req.user.userId,
            ...validatedData,
        });

        logger.info(`Seller profile created for user: ${req.user.userId}`);

        res.status(201).json({
            status: 'success',
            message: 'Seller profile created. Awaiting admin approval.',
            data: { seller },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get seller profile (Seller only)
 */
export const getMySellerProfile = async (req: Request, res: Response, next: NextFunction) => {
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

        res.status(200).json({
            status: 'success',
            data: { seller },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Approve seller (Admin only)
 */
export const approveSeller = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        const seller = await sellerRepository.updateApprovalStatus(id, true);
        if (!seller) {
            const error: AppError = new Error('Seller not found');
            error.statusCode = 404;
            error.isOperational = true;
            throw error;
        }

        logger.info(`Seller approved: ${id}`);

        res.status(200).json({
            status: 'success',
            message: 'Seller approved successfully',
            data: { seller },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get seller dashboard stats
 */
export const getDashboardStats = async (req: Request, res: Response, next: NextFunction) => {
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

        const stats = await sellerRepository.getSellerStats(seller.id);

        res.status(200).json({
            status: 'success',
            data: { stats },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get seller orders
 */
export const getMyOrders = async (req: Request, res: Response, next: NextFunction) => {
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

        const status = req.query.status as string | undefined;
        const orders = await sellerRepository.getSellerOrders(seller.id, status);

        res.status(200).json({
            status: 'success',
            data: { orders },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get customer details for an order
 */
export const getOrderCustomerDetails = async (req: Request, res: Response, next: NextFunction) => {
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

        const { orderId } = req.params;
        const customerDetails = await sellerRepository.getOrderCustomerDetails(seller.id, orderId);

        if (!customerDetails) {
            const error: AppError = new Error('Order not found or does not belong to seller');
            error.statusCode = 404;
            error.isOperational = true;
            throw error;
        }

        res.status(200).json({
            status: 'success',
            data: { customer: customerDetails },
        });
    } catch (error) {
        next(error);
    }
};
