import { Request, Response, NextFunction } from 'express';
import userRepository from '../repositories/UserRepository';
import { comparePassword } from '../utils/password';
import { generateTokens, verifyRefreshToken } from '../utils/jwt';
import { registerSchema, loginSchema } from '../validators/auth.validator';
import { AppError } from '../middleware/error';
import logger from '../utils/logger';

/**
 * Register a new user
 */
export const register = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // Validate input
        const validatedData = registerSchema.parse(req.body);

        // Check if user already exists
        const existingUser = await userRepository.findByEmail(validatedData.email);
        if (existingUser) {
            const error: AppError = new Error('Email already registered');
            error.statusCode = 400;
            error.isOperational = true;
            throw error;
        }

        // Create user
        const user = await userRepository.create({
            email: validatedData.email,
            password: validatedData.password,
            firstName: validatedData.firstName,
            lastName: validatedData.lastName,
            role: validatedData.role,
        });

        // Generate tokens
        const tokens = generateTokens({
            userId: user.id,
            email: user.email,
            role: user.role,
        });

        // Store refresh token (expires in 7 days)
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        await userRepository.storeRefreshToken(user.id, tokens.refreshToken, expiresAt);

        // Remove password from response
        const { password_hash, ...userWithoutPassword } = user;

        logger.info(`New user registered: ${user.email}`);

        res.status(201).json({
            status: 'success',
            data: {
                user: userWithoutPassword,
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Login user
 */
export const login = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // Validate input
        const validatedData = loginSchema.parse(req.body);

        // Find user
        const user = await userRepository.findByEmail(validatedData.email);
        if (!user) {
            const error: AppError = new Error('Invalid credentials');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        // Check if user is active
        if (!user.is_active) {
            const error: AppError = new Error('Account is deactivated');
            error.statusCode = 403;
            error.isOperational = true;
            throw error;
        }

        // Verify password
        const isValidPassword = await comparePassword(validatedData.password, user.password_hash);
        if (!isValidPassword) {
            const error: AppError = new Error('Invalid credentials');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        // Generate tokens
        const tokens = generateTokens({
            userId: user.id,
            email: user.email,
            role: user.role,
        });

        // Store refresh token
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        await userRepository.storeRefreshToken(user.id, tokens.refreshToken, expiresAt);

        // Remove password from response
        const { password_hash, ...userWithoutPassword } = user;

        logger.info(`User logged in: ${user.email}`);

        res.status(200).json({
            status: 'success',
            data: {
                user: userWithoutPassword,
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Refresh access token
 */
export const refreshToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { refreshToken: token } = req.body;

        if (!token) {
            const error: AppError = new Error('Refresh token required');
            error.statusCode = 400;
            error.isOperational = true;
            throw error;
        }

        // Verify refresh token
        const payload = verifyRefreshToken(token);
        if (!payload) {
            const error: AppError = new Error('Invalid refresh token');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        // Check if token exists in database
        const storedToken = await userRepository.findRefreshToken(token);
        if (!storedToken) {
            const error: AppError = new Error('Refresh token not found or expired');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        // Get user
        const user = await userRepository.findById(payload.userId);
        if (!user || !user.is_active) {
            const error: AppError = new Error('User not found or inactive');
            error.statusCode = 403;
            error.isOperational = true;
            throw error;
        }

        // Generate new tokens
        const tokens = generateTokens({
            userId: user.id,
            email: user.email,
            role: user.role,
        });

        // Delete old refresh token and store new one
        await userRepository.deleteRefreshToken(token);
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        await userRepository.storeRefreshToken(user.id, tokens.refreshToken, expiresAt);

        res.status(200).json({
            status: 'success',
            data: {
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Logout user
 */
export const logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { refreshToken: token } = req.body;

        if (token) {
            await userRepository.deleteRefreshToken(token);
        }

        logger.info(`User logged out`);

        res.status(200).json({
            status: 'success',
            message: 'Logged out successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get current user profile
 */
export const getProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            const error: AppError = new Error('Not authenticated');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        const user = await userRepository.findById(req.user.userId);
        if (!user) {
            const error: AppError = new Error('User not found');
            error.statusCode = 404;
            error.isOperational = true;
            throw error;
        }

        // Remove password from response
        const { password_hash, ...userWithoutPassword } = user;

        res.status(200).json({
            status: 'success',
            data: {
                user: userWithoutPassword,
            },
        });
    } catch (error) {
        next(error);
    }
};
