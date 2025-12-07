import { BaseRepository } from './BaseRepository';
import { ICartRepository } from './interfaces/ICartRepository';

export interface CartItem {
    id: string;
    user_id: string;
    product_id: string;
    quantity: number;
    created_at: Date;
    updated_at: Date;
}

export interface CartItemWithProduct extends CartItem {
    product_name: string;
    product_price: number;
    product_stock: number;
    product_image?: string;
}

export class CartRepository extends BaseRepository implements ICartRepository {
    /**
     * Add item to cart
     */
    async addItem(userId: string, productId: string, quantity: number): Promise<CartItem> {
        // Check if item already exists in cart
        const existing = await this.queryOne<CartItem>(
            'SELECT * FROM cart_items WHERE user_id = $1 AND product_id = $2',
            [userId, productId]
        );

        if (existing) {
            // Update quantity
            const query = `
                UPDATE cart_items 
                SET quantity = quantity + $1
                WHERE user_id = $2 AND product_id = $3
                RETURNING *
            `;
            const result = await this.queryOne<CartItem>(query, [quantity, userId, productId]);
            if (!result) throw new Error('Failed to update cart');
            return result;
        } else {
            // Insert new item
            const query = `
                INSERT INTO cart_items (user_id, product_id, quantity)
                VALUES ($1, $2, $3)
                RETURNING *
            `;
            const result = await this.queryOne<CartItem>(query, [userId, productId, quantity]);
            if (!result) throw new Error('Failed to add to cart');
            return result;
        }
    }

    /**
     * Get user's cart with product details
     */
    async getCartItems(userId: string): Promise<CartItemWithProduct[]> {
        const query = `
            SELECT 
                ci.*,
                p.name as product_name,
                p.price as product_price,
                p.stock_quantity as product_stock
            FROM cart_items ci
            JOIN products p ON ci.product_id = p.id
            WHERE ci.user_id = $1 AND p.is_active = true
            ORDER BY ci.created_at DESC
        `;
        return await this.queryMany<CartItemWithProduct>(query, [userId]);
    }

    /**
     * Update cart item quantity
     */
    async updateQuantity(userId: string, productId: string, quantity: number): Promise<CartItem | null> {
        if (quantity <= 0) {
            return await this.removeItem(userId, productId);
        }

        const query = `
            UPDATE cart_items 
            SET quantity = $1
            WHERE user_id = $2 AND product_id = $3
            RETURNING *
        `;
        return await this.queryOne<CartItem>(query, [quantity, userId, productId]);
    }

    /**
     * Remove item from cart
     */
    async removeItem(userId: string, productId: string): Promise<CartItem | null> {
        const query = `
            DELETE FROM cart_items 
            WHERE user_id = $1 AND product_id = $2
            RETURNING *
        `;
        return await this.queryOne<CartItem>(query, [userId, productId]);
    }

    /**
     * Clear user's cart
     */
    async clearCart(userId: string): Promise<void> {
        await this.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);
    }

    /**
     * Get cart total
     */
    async getCartTotal(userId: string): Promise<number> {
        const query = `
            SELECT COALESCE(SUM(ci.quantity * p.price), 0) as total
            FROM cart_items ci
            JOIN products p ON ci.product_id = p.id
            WHERE ci.user_id = $1 AND p.is_active = true
        `;
        const result = await this.queryOne<{ total: string }>(query, [userId]);
        return parseFloat(result?.total || '0');
    }
}

export default new CartRepository();
