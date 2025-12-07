import { Request, Response, NextFunction } from 'express';
import roleRepository from '../repositories/RoleRepository';
import permissionRepository from '../repositories/PermissionRepository';
import userRepository from '../repositories/UserRepository';
import { User } from '../repositories/UserRepository';
import sellerRepository from '../repositories/SellerRepository';
import sellerApplicationRepository from '../repositories/SellerApplicationRepository';
import { AppError } from '../middleware/error';
import logger from '../utils/logger';
import crypto from 'crypto';

// ... (all existing functions remain the same) ...

/**
 * Get all seller applications
 */
export const getSellerApplications = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const status = req.query.status as string | undefined;
        const applications = await sellerApplicationRepository.getAll(status);

        logger.info(`Retrieved seller applications. Status filter: ${status || 'all'}`);

        res.status(200).json({
            status: 'success',
            data: { applications },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Approve seller application and create user account
 */
export const approveSellerApplication = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        if (!req.user) {
            const error: AppError = new Error('Not authenticated');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        // Get application
        const application = await sellerApplicationRepository.getById(id);
        if (!application) {
            const error: AppError = new Error('Application not found');
            error.statusCode = 404;
            error.isOperational = true;
            throw error;
        }

        if (application.status === 'approved') {
            const error: AppError = new Error('Application already approved');
            error.statusCode = 400;
            error.isOperational = true;
            throw error;
        }

        // Check if email already exists
        const existingUser = await userRepository.findByEmail(application.email);
        if (existingUser) {
            const error: AppError = new Error('User with this email already exists');
            error.statusCode = 400;
            error.isOperational = true;
            throw error;
        }

        // Generate random password
        const generatedPassword = crypto.randomBytes(12).toString('base64').slice(0, 16);

        // Create user account with seller role
        const user = await userRepository.create({
            email: application.email,
            password: generatedPassword,
            firstName: application.first_name,
            lastName: application.last_name,
            role: 'seller',
        });

        // Create seller profile
        const seller = await sellerRepository.create({
            userId: user.id,
            businessName: application.business_name,
            businessDescription: application.business_description,
            businessAddress: application.business_address,
            taxId: application.tax_id,
            bankAccountNumber: application.bank_account_number,
        });

        // Approve seller immediately (since admin is creating)
        await sellerRepository.updateApprovalStatus(seller.id, true);

        // Update application status
        await sellerApplicationRepository.updateStatus(id, 'approved', req.user.userId);

        logger.info(`Seller application approved: ${application.email}. User ID: ${user.id}, Seller ID: ${seller.id}`);

        // TODO: Send email with credentials
        // For now, return credentials in response (in production, send via email)
        res.status(200).json({
            status: 'success',
            message: 'Seller application approved and account created successfully',
            data: {
                user: {
                    id: user.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                },
                seller,
                credentials: {
                    email: user.email,
                    password: generatedPassword,
                    message: 'IMPORTANT: Send these credentials to the seller via email. This is the only time the password will be shown.',
                },
            },
        });
    } catch (error) {
        next(error);
    }
};
