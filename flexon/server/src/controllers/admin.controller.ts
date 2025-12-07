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

/**
 * Get all roles
 */
export const getAllRoles = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const roles = await roleRepository.getAllRoles();

        res.status(200).json({
            status: 'success',
            data: { roles },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get all permissions
 */
export const getAllPermissions = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const permissions = await permissionRepository.getAllPermissions();

        res.status(200).json({
            status: 'success',
            data: { permissions },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Create a new custom role
 */
export const createRole = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { name, description, permissionIds } = req.body;

        // Validate required fields
        if (!name) {
            const error: AppError = new Error('Role name is required');
            error.statusCode = 400;
            error.isOperational = true;
            throw error;
        }

        // Check if role already exists
        const existing = await roleRepository.getRoleByName(name);
        if (existing) {
            const error: AppError = new Error('Role already exists');
            error.statusCode = 400;
            error.isOperational = true;
            throw error;
        }

        const role = await roleRepository.createRole({ name, description, permissionIds });

        logger.info(`Admin ${req.user?.email} created role: ${name}`);

        res.status(201).json({
            status: 'success',
            data: { role },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update role
 */
export const updateRole = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;

        const role = await roleRepository.updateRole(id, { name, description });

        if (!role) {
            const error: AppError = new Error('Role not found or is a system role');
            error.statusCode = 404;
            error.isOperational = true;
            throw error;
        }

        res.status(200).json({
            status: 'success',
            data: { role },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete role
 */
export const deleteRole = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        const success = await roleRepository.deleteRole(id);

        if (!success) {
            const error: AppError = new Error('Role not found or is a system role');
            error.statusCode = 404;
            error.isOperational = true;
            throw error;
        }

        res.status(200).json({
            status: 'success',
            message: 'Role deleted successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Assign permissions to role
 */
export const assignPermissionsToRole = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const { permissionIds } = req.body;

        if (!Array.isArray(permissionIds)) {
            const error: AppError = new Error('permissionIds must be an array');
            error.statusCode = 400;
            error.isOperational = true;
            throw error;
        }

        await roleRepository.assignPermissions(id, permissionIds);

        res.status(200).json({
            status: 'success',
            message: 'Permissions assigned successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get all users
 */
export const getAllUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const users = await userRepository.getAllUsers();

        // Remove password hashes
        const sanitizedUsers = users.map((user: User) => {
            const { password_hash, ...rest } = user;
            return rest;
        });

        res.status(200).json({
            status: 'success',
            data: { users: sanitizedUsers },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update user role
 */
export const updateUserRole = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { userId } = req.params;
        const { role } = req.body;

        if (!role) {
            const error: AppError = new Error('Role is required');
            error.statusCode = 400;
            error.isOperational = true;
            throw error;
        }

        const user = await userRepository.updateUserRole(userId, role);

        if (!user) {
            const error: AppError = new Error('User not found');
            error.statusCode = 404;
            error.isOperational = true;
            throw error;
        }

        const { password_hash, ...sanitizedUser } = user;

        logger.info(`Admin ${req.user?.email} updated user ${userId} role to ${role}`);

        res.status(200).json({
            status: 'success',
            data: { user: sanitizedUser },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Deactivate user
 */
export const deactivateUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { userId } = req.params;

        const user = await userRepository.deactivateUser(userId);

        if (!user) {
            const error: AppError = new Error('User not found');
            error.statusCode = 404;
            error.isOperational = true;
            throw error;
        }

        logger.info(`Admin ${req.user?.email} deactivated user ${userId}`);

        res.status(200).json({
            status: 'success',
            message: 'User deactivated successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get all sellers with approval status
 */
export const getAllSellers = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const sellers = await sellerRepository.getAllSellers();

        res.status(200).json({
            status: 'success',
            data: { sellers },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Remove seller account
 */
export const removeSeller = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { sellerId } = req.params;

        const success = await sellerRepository.deleteSeller(sellerId);

        if (!success) {
            const error: AppError = new Error('Seller not found');
            error.statusCode = 404;
            error.isOperational = true;
            throw error;
        }

        logger.info(`Admin ${req.user?.email} removed seller ${sellerId}`);

        res.status(200).json({
            status: 'success',
            message: 'Seller removed successfully',
        });
    } catch (error) {
        next(error);
    }
};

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
