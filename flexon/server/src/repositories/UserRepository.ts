import { BaseRepository } from './BaseRepository';
import { hashPassword } from '../utils/password';
import { IUserRepository } from './interfaces/IUserRepository';

export interface User {
    id: string;
    email: string;
    password_hash: string;
    first_name: string;
    last_name: string;
    phone?: string;
    avatar?: string;
    role: string;
    is_verified: boolean;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
}

export interface CreateUserInput {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role?: string;
}

export class UserRepository extends BaseRepository implements IUserRepository {
    /**
     * Create a new user
     */
    async create(input: CreateUserInput): Promise<User> {
        const passwordHash = await hashPassword(input.password);

        const query = `
            INSERT INTO users (email, password_hash, first_name, last_name, role)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
        `;

        const result = await this.queryOne<User>(query, [
            input.email,
            passwordHash,
            input.firstName,
            input.lastName,
            input.role || 'customer',
        ]);

        if (!result) {
            throw new Error('Failed to create user');
        }

        return result;
    }

    /**
     * Find user by email
     */
    async findByEmail(email: string): Promise<User | null> {
        const query = 'SELECT * FROM users WHERE email = $1';
        return await this.queryOne<User>(query, [email]);
    }

    /**
     * Find user by ID
     */
    async findById(id: string): Promise<User | null> {
        const query = 'SELECT * FROM users WHERE id = $1';
        return await this.queryOne<User>(query, [id]);
    }

    /**
     * Update user profile
     */
    async update(id: string, updates: Partial<User>): Promise<User | null> {
        const fields: string[] = [];
        const values: any[] = [];
        let paramCount = 1;

        Object.entries(updates).forEach(([key, value]) => {
            if (value !== undefined) {
                fields.push(`${key} = $${paramCount}`);
                values.push(value);
                paramCount++;
            }
        });

        if (fields.length === 0) {
            return await this.findById(id);
        }

        values.push(id);
        const query = `
            UPDATE users 
            SET ${fields.join(', ')}
            WHERE id = $${paramCount}
            RETURNING *
        `;

        return await this.queryOne<User>(query, values);
    }

    /**
     * Store refresh token
     */
    async storeRefreshToken(userId: string, token: string, expiresAt: Date): Promise<void> {
        const query = `
            INSERT INTO refresh_tokens (user_id, token, expires_at)
            VALUES ($1, $2, $3)
        `;
        await this.query(query, [userId, token, expiresAt]);
    }

    /**
     * Find refresh token
     */
    async findRefreshToken(token: string): Promise<{ user_id: string } | null> {
        const query = `
            SELECT user_id 
            FROM refresh_tokens 
            WHERE token = $1 AND expires_at > NOW()
        `;
        return await this.queryOne<{ user_id: string }>(query, [token]);
    }

    /**
     * Delete refresh token
     */
    async deleteRefreshToken(token: string): Promise<void> {
        const query = 'DELETE FROM refresh_tokens WHERE token = $1';
        await this.query(query, [token]);
    }

    /**
     * Delete all user's refresh tokens (logout from all devices)
     */
    async deleteAllUserRefreshTokens(userId: string): Promise<void> {
        const query = 'DELETE FROM refresh_tokens WHERE user_id = $1';
        await this.query(query, [userId]);
    }

    /**
     * Get all users (admin only)
     */
    async getAllUsers(): Promise<User[]> {
        const query = 'SELECT * FROM users ORDER BY created_at DESC';
        const result = await this.query<User>(query);
        return result.rows;
    }

    /**
     * Update user role (admin only)
     */
    async updateUserRole(userId: string, role: string): Promise<User | null> {
        const query = `
            UPDATE users 
            SET role = $1
            WHERE id = $2
            RETURNING *
        `;
        return await this.queryOne<User>(query, [role, userId]);
    }

    /**
     * Deactivate user (admin only)
     */
    async deactivateUser(userId: string): Promise<User | null> {
        const query = `
            UPDATE users 
            SET is_active = false
            WHERE id = $1
            RETURNING *
        `;
        return await this.queryOne<User>(query, [userId]);
    }
}

export default new UserRepository();
