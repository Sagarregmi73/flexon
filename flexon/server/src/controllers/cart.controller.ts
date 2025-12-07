import { Request, Response, NextFunction } from 'express';
import cartRepository from '../repositories/CartRepository';
import productRepository from '../repositories/ProductRepository';
import { AppError } from '../middleware/error';
import logger from '../utils/logger';

/**
 * Get user's cart
 */
export const getCart = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            const error: AppError = new Error('Not authenticated');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        const items = await cartRepository.getCartItems(req.user.userId);
        const total = await cartRepository.getCartTotal(req.user.userId);

        res.status(200).json({
            status: 'success',
            data: {
                items,
                total,
                itemCount: items.length,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Add item to cart
 */
export const addToCart = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            const error: AppError = new Error('Not authenticated');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        const { productId, quantity = 1 } = req.body;

        if (!productId || quantity < 1) {
            const error: AppError = new Error('Invalid product ID or quantity');
            error.statusCode = 400;
            error.isOperational = true;
            throw error;
        }

        // Check if product exists and is active
        const product = await productRepository.findActiveById(productId);
        if (!product) {
            const error: AppError = new Error('Product not found or inactive');
            error.statusCode = 404;
            error.isOperational = true;
            throw error;
        }

        // Check if enough stock
        if (product.stock_quantity < quantity) {
            const error: AppError = new Error(`Only ${product.stock_quantity} items in stock`);
            error.statusCode = 400;
            error.isOperational = true;
            throw error;
        }

        const item = await cartRepository.addItem(req.user.userId, productId, quantity);
        const total = await cartRepository.getCartTotal(req.user.userId);

        logger.info(`Item added to cart: ${productId} by user ${req.user.userId}`);

        res.status(200).json({
            status: 'success',
            data: {
                item,
                total,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update cart item quantity
 */
export const updateCartItem = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            const error: AppError = new Error('Not authenticated');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        const { productId } = req.params;
        const { quantity } = req.body;

        if (quantity < 0) {
            const error: AppError = new Error('Invalid quantity');
            error.statusCode = 400;
            error.isOperational = true;
            throw error;
        }

        // Check stock if increasing quantity
        if (quantity > 0) {
            const product = await productRepository.findActiveById(productId);
            if (!product) {
                const error: AppError = new Error('Product not found');
                error.statusCode = 404;
                error.isOperational = true;
                throw error;
            }

            if (product.stock_quantity < quantity) {
                const error: AppError = new Error(`Only ${product.stock_quantity} items in stock`);
                error.statusCode = 400;
                error.isOperational = true;
                throw error;
            }
        }

        const item = await cartRepository.updateQuantity(req.user.userId, productId, quantity);
        const total = await cartRepository.getCartTotal(req.user.userId);

        res.status(200).json({
            status: 'success',
            data: {
                item,
                total,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Remove item from cart
 */
export const removeFromCart = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            const error: AppError = new Error('Not authenticated');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        const { productId } = req.params;

        await cartRepository.removeItem(req.user.userId, productId);
        const total = await cartRepository.getCartTotal(req.user.userId);

        res.status(200).json({
            status: 'success',
            message: 'Item removed from cart',
            data: { total },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Clear cart
 */
export const clearCart = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            const error: AppError = new Error('Not authenticated');
            error.statusCode = 401;
            error.isOperational = true;
            throw error;
        }

        await cartRepository.clearCart(req.user.userId);

        res.status(200).json({
            status: 'success',
            message: 'Cart cleared',
        });
    } catch (error) {
        next(error);
    }
};
