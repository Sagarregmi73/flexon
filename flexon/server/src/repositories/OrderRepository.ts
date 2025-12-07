import { BaseRepository } from './BaseRepository';
import { IOrderRepository } from './interfaces/IOrderRepository';

export interface Order {
    id: string;
    user_id: string;
    total_amount: number;
    status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned';
    shipping_address: string;
    payment_method?: string;
    payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
    created_at: Date;
    updated_at: Date;
}

export interface OrderItem {
    id: string;
    order_id: string;
    product_id: string;
    seller_id: string;
    quantity: number;
    price: number;
    created_at: Date;
}

export interface OrderWithItems extends Order {
    items: OrderItem[];
}

export interface CreateOrderInput {
    userId: string;
    shippingAddress: string;
    paymentMethod: string;
}

export class OrderRepository extends BaseRepository implements IOrderRepository {
    /**
     * Create new order from cart
     */
    async createOrder(input: CreateOrderInput): Promise<Order> {
        const client = await this.beginTransaction();

        try {
            // Get cart items with product details
            const cartItems = await client.query(`
                SELECT ci.*, p.price, p.seller_id
                FROM cart_items ci
                JOIN products p ON ci.product_id = p.id
                WHERE ci.user_id = $1 AND p.is_active = true
            `, [input.userId]);

            if (cartItems.rows.length === 0) {
                throw new Error('Cart is empty');
            }

            // Calculate total
            const total = cartItems.rows.reduce((sum: number, item: any) => {
                return sum + (item.price * item.quantity);
            }, 0);

            // Create order
            const orderResult = await client.query(`
                INSERT INTO orders (user_id, total_amount, shipping_address, payment_method)
                VALUES ($1, $2, $3, $4)
                RETURNING *
            `, [input.userId, total, input.shippingAddress, input.paymentMethod]);

            const order = orderResult.rows[0];

            // Create order items
            for (const item of cartItems.rows) {
                await client.query(`
                    INSERT INTO order_items (order_id, product_id, seller_id, quantity, price)
                    VALUES ($1, $2, $3, $4, $5)
                `, [order.id, item.product_id, item.seller_id, item.quantity, item.price]);

                // Decrease stock
                await client.query(`
                    UPDATE products 
                    SET stock_quantity = stock_quantity - $1
                    WHERE id = $2
                `, [item.quantity, item.product_id]);
            }

            // Clear cart
            await client.query('DELETE FROM cart_items WHERE user_id = $1', [input.userId]);

            await this.commitTransaction(client);
            return order;
        } catch (error) {
            await this.rollbackTransaction(client);
            throw error;
        }
    }

    /**
     * Get order by ID with items
     */
    async findById(id: string): Promise<OrderWithItems | null> {
        const order = await this.queryOne<Order>('SELECT * FROM orders WHERE id = $1', [id]);

        if (!order) return null;

        const items = await this.queryMany<OrderItem>(
            'SELECT * FROM order_items WHERE order_id = $1',
            [id]
        );

        return { ...order, items };
    }

    /**
     * Get user's orders
     */
    async findByUserId(userId: string, page: number = 1, limit: number = 10): Promise<{
        orders: Order[];
        total: number;
    }> {
        const offset = (page - 1) * limit;

        const countResult = await this.queryOne<{ count: string }>(
            'SELECT COUNT(*) as count FROM orders WHERE user_id = $1',
            [userId]
        );
        const total = parseInt(countResult?.count || '0');

        const orders = await this.queryMany<Order>(
            `SELECT * FROM orders 
             WHERE user_id = $1 
             ORDER BY created_at DESC 
             LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );

        return { orders, total };
    }

    /**
     * Update order status
     */
    async updateStatus(id: string, status: Order['status']): Promise<Order | null> {
        const query = `
            UPDATE orders 
            SET status = $1
            WHERE id = $2
            RETURNING *
        `;
        return await this.queryOne<Order>(query, [status, id]);
    }

    /**
     * Update payment status
     */
    async updatePaymentStatus(id: string, paymentStatus: Order['payment_status']): Promise<Order | null> {
        const query = `
            UPDATE orders 
            SET payment_status = $1
            WHERE id = $2
            RETURNING *
        `;
        return await this.queryOne<Order>(query, [paymentStatus, id]);
    }

    /**
     * Get seller's orders (items they need to fulfill)
     */
    async findBySellerId(sellerId: string, page: number = 1, limit: number = 10): Promise<{
        orders: any[];
        total: number;
    }> {
        const offset = (page - 1) * limit;

        const countResult = await this.queryOne<{ count: string }>(
            `SELECT COUNT(DISTINCT o.id) as count 
             FROM orders o
             JOIN order_items oi ON o.id = oi.order_id
             WHERE oi.seller_id = $1`,
            [sellerId]
        );
        const total = parseInt(countResult?.count || '0');

        const orders = await this.queryMany(
            `SELECT DISTINCT o.*, 
                    (SELECT json_agg(oi.*) 
                     FROM order_items oi 
                     WHERE oi.order_id = o.id AND oi.seller_id = $1) as seller_items
             FROM orders o
             JOIN order_items oi ON o.id = oi.order_id
             WHERE oi.seller_id = $1
             ORDER BY o.created_at DESC 
             LIMIT $2 OFFSET $3`,
            [sellerId, limit, offset]
        );

        return { orders, total };
    }
}

export default new OrderRepository();
