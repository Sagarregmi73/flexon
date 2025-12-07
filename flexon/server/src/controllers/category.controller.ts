import { Request, Response, NextFunction } from 'express';
import categoryRepository from '../repositories/CategoryRepository';
import { AppError } from '../middleware/error';
import logger from '../utils/logger';
import { z } from 'zod';

const createCategorySchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    description: z.string().optional(),
    image_url: z.string().url().optional().or(z.literal('')),
});

const updateCategorySchema = z.object({
    name: z.string().min(2).optional(),
    description: z.string().optional(),
    image_url: z.string().url().optional().or(z.literal('')),
});

/**
 * Get all categories
 */
export const getAllCategories = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const categories = await categoryRepository.getAll(true);

        res.status(200).json({
            status: 'success',
            data: { categories },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get category by ID
 */
export const getCategoryById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const category = await categoryRepository.getById(id);

        if (!category) {
            const error = new Error('Category not found') as AppError;
            error.statusCode = 404;
            throw error;
        }

        res.status(200).json({
            status: 'success',
            data: { category },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Create category
 */
export const createCategory = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const validatedData = createCategorySchema.parse(req.body);

        const existing = await categoryRepository.getByName(validatedData.name);
        if (existing) {
            const error = new Error('Category with this name already exists') as AppError;
            error.statusCode = 400;
            throw error;
        }

        const category = await categoryRepository.create(validatedData);

        res.status(201).json({
            status: 'success',
            data: { category },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update category
 */
export const updateCategory = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const validatedData = updateCategorySchema.parse(req.body);

        const category = await categoryRepository.update(id, validatedData);

        if (!category) {
            const error = new Error('Category not found') as AppError;
            error.statusCode = 404;
            throw error;
        }

        logger.info(`Category updated: ${id}`);

        res.status(200).json({
            status: 'success',
            data: { category },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete category
 */
export const deleteCategory = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        const productCount = await categoryRepository.getProductCount(id);
        if (productCount > 0) {
            const error = new Error(`Cannot delete category with ${productCount} products`) as AppError;
            error.statusCode = 400;
            throw error;
        }

        const success = await categoryRepository.delete(id);

        if (!success) {
            const error = new Error('Category not found') as AppError;
            error.statusCode = 404;
            throw error;
        }

        logger.info(`Category deleted: ${id}`);

        res.status(200).json({
            status: 'success',
            message: 'Category deleted successfully',
        });
    } catch (error) {
        next(error);
    }
};
