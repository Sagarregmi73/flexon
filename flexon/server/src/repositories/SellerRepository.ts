import { BaseRepository } from './BaseRepository';
import { ISellerRepository } from './interfaces/ISellerRepository';

export interface Seller {
    id: string;
    user_id: string;
    business_name: string;
    business_description?: string;
    business_address?: string;
    tax_id?: string;
    bank_account_number?: string;
    is_approved: boolean;
    rating: number;
    total_sales: number;
    created_at: Date;
    updated_at: Date;
}

export interface CreateSellerInput {
    userId: string;
    businessName: string;
    businessDescription?: string;
    businessAddress?: string;
    taxId?: string;
    bankAccountNumber?: string;
}

export class SellerRepository extends BaseRepository implements ISellerRepository {
    /**
     * Create a new seller profile
     */
    async create(input: CreateSellerInput): Promise<Seller> {
        const query = `
            INSERT INTO sellers (
                user_id, business_name, business_description, 
                business_address, tax_id, bank_account_number
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `;

        const result = await this.queryOne<Seller>(query, [
            input.userId,
            input.businessName,
            input.businessDescription || null,
            input.businessAddress || null,
            input.taxId || null,
            input.bankAccountNumber || null,
        ]);

        if (!result) {
            throw new Error('Failed to create seller profile');
        }

        return result;
    }

    /**
     * Find seller by ID
     */
    async findById(id: string): Promise<Seller | null> {
        const query = 'SELECT * FROM sellers WHERE id = $1';
        return await this.queryOne<Seller>(query, [id]);
    }

    /**
     * Find seller by user ID
     */
    async findByUserId(userId: string): Promise<Seller | null> {
        const query = 'SELECT * FROM sellers WHERE user_id = $1';
        return await this.queryOne<Seller>(query, [userId]);
    }

    /**
     * Update seller approval status
     */
    async updateApprovalStatus(id: string, isApproved: boolean): Promise<Seller | null> {
        const query = `
            UPDATE sellers 
            SET is_approved = $1
            WHERE id = $2
            RETURNING *
        `;
        return await this.queryOne<Seller>(query, [isApproved, id]);
    }

    /**
     * Check if seller is approved
     */
    async isApproved(sellerId: string): Promise<boolean> {
        const query = 'SELECT is_approved FROM sellers WHERE id = $1';
        const result = await this.queryOne<{ is_approved: boolean }>(query, [sellerId]);
        return result?.is_approved || false;
    }

    /**
     * Update seller profile
     */
    async update(id: string, updates: Partial<CreateSellerInput>): Promise<Seller | null> {
        const fields: string[] = [];
        const values: any[] = [];
        let paramCount = 1;

        const fieldMap: Record<string, string> = {
            businessName: 'business_name',
            businessDescription: 'business_description',
            businessAddress: 'business_address',
            taxId: 'tax_id',
            bankAccountNumber: 'bank_account_number',
        };

        Object.entries(updates).forEach(([key, value]) => {
            if (value !== undefined && fieldMap[key]) {
                fields.push(`${fieldMap[key]} = $${paramCount}`);
                values.push(value);
                paramCount++;
            }
        });

        if (fields.length === 0) {
            return await this.findById(id);
        }

        values.push(id);
        const query = `
            UPDATE sellers 
            SET ${fields.join(', ')}
            WHERE id = $${paramCount}
            RETURNING *
        `;

        return await this.queryOne<Seller>(query, values);
    }

    /**
     * Get all sellers (admin only)
     */
    async getAllSellers(): Promise<Seller[]> {
        const query = 'SELECT * FROM sellers ORDER BY created_at DESC';
        const result = await this.query<Seller>(query);
        return result.rows;
    }

    /**
     * Delete seller (admin only)
     */
    async deleteSeller(sellerId: string): Promise<boolean> {
        const query = 'DELETE FROM sellers WHERE id = $1';
        const result = await this.query(query, [sellerId]);
        return result.rowCount ? result.rowCount > 0 : false;
    }

    /**
     * Get seller dashboard stats
     */
    async getSellerStats(sellerId: string): Promise<any> {
        const query = `
            SELECT 
                COUNT(DISTINCT oi.order_id) as total_orders,
                COALESCE(SUM(oi.quantity * oi.price), 0) as total_revenue,
                COUNT(DISTINCT p.id) as total_products,
                s.rating,
                s.total_sales
            FROM sellers s
            LEFT JOIN products p ON p.seller_id = s.id
            LEFT JOIN order_items oi ON oi.seller_id = s.id
            WHERE s.id = $1
            GROUP BY s.id, s.rating, s.total_sales
        `;
        return await this.queryOne(query, [sellerId]);
    }

    /**
     * Get seller orders with filtering
     */
    async getSellerOrders(sellerId: string, status?: string): Promise<any[]> {
        let query = `
            SELECT DISTINCT
                o.id, o.status, o.total_amount, o.created_at, o.updated_at,
                o.shipping_address, o.payment_status
            FROM orders o
            JOIN order_items oi ON oi.order_id = o.id
            WHERE oi.seller_id = $1
        `;

        const params: any[] = [sellerId];

        if (status) {
            query += ' AND o.status = $2';
            params.push(status);
        }

        query += ' ORDER BY o.created_at DESC';

        const result = await this.query(query, params);
        return result.rows;
    }

    /**
     * Get customer details for a specific order
     */
    async getOrderCustomerDetails(sellerId: string, orderId: string): Promise<any> {
        const query = `
            SELECT 
                u.id, u.email, u.first_name, u.last_name, u.phone,
                o.shipping_address, o.created_at as order_date
            FROM users u
            JOIN orders o ON o.user_id = u.id
            JOIN order_items oi ON oi.order_id = o.id
            WHERE oi.seller_id = $1 AND o.id = $2
            LIMIT 1
        `;
        return await this.queryOne(query, [sellerId, orderId]);
    }
}

export default new SellerRepository();
