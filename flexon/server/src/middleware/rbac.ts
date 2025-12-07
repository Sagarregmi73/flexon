import { Request, Response, NextFunction } from 'express';
import permissionRepository from '../repositories/PermissionRepository';
import { AppError } from './error';

/**
 * Middleware to check if user has required permission(s)
 * All permissions must be satisfied
 */
export const requirePermission = (...permissions: Array<{ resource: string; action: string }>) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            if (!req.user) {
                const error: AppError = new Error('Authentication required');
                error.statusCode = 401;
                error.isOperational = true;
                throw error;
            }

            // Check each required permission
            for (const permission of permissions) {
                const hasPermission = await permissionRepository.userHasPermission(
                    req.user.userId,
                    permission.resource,
                    permission.action
                );

                if (!hasPermission) {
                    const error: AppError = new Error('Insufficient permissions');
                    error.statusCode = 403;
                    error.isOperational = true;
                    throw error;
                }
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};

/**
 * Middleware to check if user has any of the required permissions
 * At least one permission must be satisfied
 */
export const requireAnyPermission = (...permissions: Array<{ resource: string; action: string }>) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            if (!req.user) {
                const error: AppError = new Error('Authentication required');
                error.statusCode = 401;
                error.isOperational = true;
                throw error;
            }

            // Check if user has any of the permissions
            let hasAnyPermission = false;
            for (const permission of permissions) {
                const hasPermission = await permissionRepository.userHasPermission(
                    req.user.userId,
                    permission.resource,
                    permission.action
                );

                if (hasPermission) {
                    hasAnyPermission = true;
                    break;
                }
            }

            if (!hasAnyPermission) {
                const error: AppError = new Error('Insufficient permissions');
                error.statusCode = 403;
                error.isOperational = true;
                throw error;
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};

/**
 * Middleware to check if user has one of the required roles
 */
export const requireRole = (...roles: string[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            if (!req.user) {
                const error: AppError = new Error('Authentication required');
                error.statusCode = 401;
                error.isOperational = true;
                throw error;
            }

            if (!roles.includes(req.user.role)) {
                const error: AppError = new Error('Insufficient permissions');
                error.statusCode = 403;
                error.isOperational = true;
                throw error;
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};

/**
 * Helper to check permission within a controller
 */
export const checkPermission = async (userId: string, resource: string, action: string): Promise<boolean> => {
    return await permissionRepository.userHasPermission(userId, resource, action);
};
