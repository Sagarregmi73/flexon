import { Pool } from 'pg';
import { BaseRepository } from './BaseRepository';

export interface SellerApplication {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    phone: string;
    business_name: string;
    business_description?: string;
    business_address?: string;
    tax_id?: string;
    bank_account_number?: string;
    status: 'pending' | 'approved' | 'rejected';
    reviewed_by?: string;
    reviewed_at?: Date;
    created_at: Date;
    updated_at: Date;
}

export interface CreateSellerApplicationInput {
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    businessName: string;
    businessDescription?: string;
    businessAddress?: string;
    taxId?: string;
    bankAccountNumber?: string;
}

/**
 * Repository for managing seller applications
 */
class SellerApplicationRepository extends BaseRepository {
    /**
     * Create a new seller application
     */
    async create(input: CreateSellerApplicationInput): Promise<SellerApplication> {
        const query = `
            INSERT INTO seller_applications (
                email, first_name, last_name, phone, business_name,
                business_description, business_address, tax_id, bank_account_number
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *
        `;

        const values = [
            input.email,
            input.firstName,
            input.lastName,
            input.phone,
            input.businessName,
            input.businessDescription || null,
            input.businessAddress || null,
            input.taxId || null,
            input.bankAccountNumber || null,
        ];

        return await this.queryOne<SellerApplication>(query, values) as SellerApplication;
    }

    /**
     * Get all seller applications
     */
    async getAll(status?: string): Promise<SellerApplication[]> {
        let query = 'SELECT * FROM seller_applications';
        const params: any[] = [];

        if (status) {
            query += ' WHERE status = $1';
            params.push(status);
        }

        query += ' ORDER BY created_at DESC';

        const result = await this.query<SellerApplication>(query, params);
        return result.rows;
    }

    /**
     * Get application by ID
     */
    async getById(id: string): Promise<SellerApplication | null> {
        const query = 'SELECT * FROM seller_applications WHERE id = $1';
        return await this.queryOne<SellerApplication>(query, [id]);
    }

    /**
     * Get application by email
     */
    async getByEmail(email: string): Promise<SellerApplication | null> {
        const query = 'SELECT * FROM seller_applications WHERE email = $1';
        return await this.queryOne<SellerApplication>(query, [email]);
    }

    /**
     * Update application status
     */
    async updateStatus(
        id: string,
        status: 'pending' | 'approved' | 'rejected',
        reviewedBy: string
    ): Promise<SellerApplication | null> {
        const query = `
            UPDATE seller_applications
            SET status = $1, reviewed_by = $2, reviewed_at = NOW(), updated_at = NOW()
            WHERE id = $3
            RETURNING *
        `;

        return await this.queryOne<SellerApplication>(query, [status, reviewedBy, id]);
    }

    /**
     * Delete application
     */
    async delete(id: string): Promise<boolean> {
        const query = 'DELETE FROM seller_applications WHERE id = $1';
        const result = await this.query(query, [id]);
        return result.rowCount ? result.rowCount > 0 : false;
    }
}

export default new SellerApplicationRepository();
