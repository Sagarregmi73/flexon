import { Request, Response, NextFunction } from 'express';
import productRepository from '../repositories/ProductRepository';
import { AppError } from '../middleware/error';
import logger from '../utils/logger';
import { z } from 'zod';

const createProductSchema = z.object({
    name: z.string().min(3, 'Name must be at least 3 characters'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    price: z.number().min(0, 'Price must be positive'),
    stockQuantity: z.number().int().min(0, 'Stock quantity must be non-negative'),
    category: z.string().min(1, 'Category is required'),
});

const updateProductSchema = z.object({
    name: z.string().min(3).optional(),
    description: z.string().min(10).optional(),
    price: z.number().min(0).optional(),
    stockQuantity: z.number().int().min(0).optional(),
    category: z.string().min(1).optional(),
    isActive: z.boolean().optional(),
});

/**
 * Create a new product
 */
export const createProduct = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user || !req.user.userId) {
            const error = new Error('User not authenticated') as AppError;
            error.statusCode = 401;
            throw error;
        }

        const validatedData = createProductSchema.parse(req.body);

        const product = await productRepository.create({
            sellerId: req.user.userId,
            ...validatedData,
        });

        logger.info(`Product created: ${product.id} by seller ${req.user.userId}`);

        res.status(201).json({
            status: 'success',
            data: { product },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get all products with filters
 */
export const getProducts = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 12;
        const filters = {
            category: req.query.category as string,
            minPrice: req.query.minPrice ? parseFloat(req.query.minPrice as string) : undefined,
            maxPrice: req.query.maxPrice ? parseFloat(req.query.maxPrice as string) : undefined,
            search: req.query.search as string,
            isActive: true, // Publicly only active products
        };

        const result = await productRepository.findWithFilters(filters, page, limit);

        res.status(200).json({
            status: 'success',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get single product
 */
export const getProduct = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const product = await productRepository.findActiveById(id);

        if (!product) {
            const error = new Error('Product not found') as AppError;
            error.statusCode = 404;
            throw error;
        }

        res.status(200).json({
            status: 'success',
            data: { product },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update product
 */
export const updateProduct = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user || !req.user.userId) {
            const error = new Error('User not authenticated') as AppError;
            error.statusCode = 401;
            throw error;
        }

        const { id } = req.params;

        // Check ownership
        const isOwner = await productRepository.isOwnedBySeller(id, req.user.userId);
        if (!isOwner) {
            if (req.user.role !== 'admin') {
                const error = new Error('Not authorized to update this product') as AppError;
                error.statusCode = 403;
                throw error;
            }
        }

        const validatedData = updateProductSchema.parse(req.body);

        const product = await productRepository.update(id, validatedData);

        if (!product) {
            const error = new Error('Product not found') as AppError;
            error.statusCode = 404;
            throw error;
        }

        logger.info(`Product updated: ${id}`);

        res.status(200).json({
            status: 'success',
            data: { product },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete product
 */
export const deleteProduct = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user || !req.user.userId) {
            const error = new Error('User not authenticated') as AppError;
            error.statusCode = 401;
            throw error;
        }

        const { id } = req.params;

        // Check ownership
        const isOwner = await productRepository.isOwnedBySeller(id, req.user.userId);
        if (!isOwner && req.user.role !== 'admin') {
            const error = new Error('Not authorized to delete this product') as AppError;
            error.statusCode = 403;
            throw error;
        }

        const success = await productRepository.delete(id);

        if (!success) {
            const error = new Error('Product not found') as AppError;
            error.statusCode = 404;
            throw error;
        }

        logger.info(`Product deleted: ${id}`);

        res.status(200).json({
            status: 'success',
            message: 'Product deleted successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get logged-in seller's products
 */
export const getMyProducts = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user || !req.user.userId) {
            const error = new Error('User not authenticated') as AppError;
            error.statusCode = 401;
            throw error;
        }

        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 12;

        const result = await productRepository.findBySeller(req.user.userId, page, limit);

        res.status(200).json({
            status: 'success',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get all categories
 */
export const getCategories = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const categories = await productRepository.getCategories();

        res.status(200).json({
            status: 'success',
            data: { categories },
        });
    } catch (error) {
        next(error);
    }
};
