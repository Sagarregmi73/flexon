import { z } from 'zod';

export const createProductSchema = z.object({
    name: z.string().min(3, 'Product name must be at least 3 characters'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    price: z.number().positive('Price must be positive'),
    stockQuantity: z.number().int().min(0, 'Stock cannot be negative'),
    category: z.string().min(2, 'Category is required'),
    images: z.array(z.string().url()).optional(),
    metadata: z.record(z.any()).optional(), // For MongoDB flexible data
});

export const updateProductSchema = z.object({
    name: z.string().min(3).optional(),
    description: z.string().min(10).optional(),
    price: z.number().positive().optional(),
    stockQuantity: z.number().int().min(0).optional(),
    category: z.string().min(2).optional(),
    images: z.array(z.string().url()).optional(),
    isActive: z.boolean().optional(),
    metadata: z.record(z.any()).optional(),
});

export const productQuerySchema = z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
    limit: z.string().regex(/^\d+$/).transform(Number).optional().default('12'),
    category: z.string().optional(),
    minPrice: z.string().regex(/^\d+(\.\d+)?$/).transform(Number).optional(),
    maxPrice: z.string().regex(/^\d+(\.\d+)?$/).transform(Number).optional(),
    search: z.string().optional(),
    sellerId: z.string().uuid().optional(),
    sortBy: z.enum(['price', 'created_at', 'name']).optional().default('created_at'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
