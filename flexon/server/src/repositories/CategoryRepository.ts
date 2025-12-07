import { pgPool } from '../config/database';
import logger from '../utils/logger';

export interface Category {
    id: string;
    name: string;
    description: string | null;
    image_url: string | null;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
}

export interface CreateCategoryInput {
    name: string;
    description?: string;
    image_url?: string;
}

class CategoryRepository {
    /**
     * Get all categories
     */
    async getAll(activeOnly: boolean = true): Promise<Category[]> {
        const query = activeOnly
            ? 'SELECT * FROM categories WHERE is_active = true ORDER BY name'
            : 'SELECT * FROM categories ORDER BY name';

        const result = await pgPool.query(query);
        return result.rows;
    }

    /**
     * Get category by ID
     */
    async getById(id: string): Promise<Category | null> {
        const result = await pgPool.query(
            'SELECT * FROM categories WHERE id = $1',
            [id]
        );
        return result.rows[0] || null;
    }

    /**
     * Get category by name
     */
    async getByName(name: string): Promise<Category | null> {
        const result = await pgPool.query(
            'SELECT * FROM categories WHERE name = $1',
            [name]
        );
        return result.rows[0] || null;
    }

    /**
     * Create category
     */
    async create(data: CreateCategoryInput): Promise<Category> {
        const result = await pgPool.query(
            `INSERT INTO categories (name, description, image_url)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [data.name, data.description || null, data.image_url || null]
        );

        logger.info(`Category created: ${data.name}`);
        return result.rows[0];
    }

    /**
     * Update category
     */
    async update(id: string, data: Partial<CreateCategoryInput>): Promise<Category | null> {
        const result = await pgPool.query(
            `UPDATE categories 
             SET name = COALESCE($1, name),
                 description = COALESCE($2, description),
                 image_url = COALESCE($3, image_url)
             WHERE id = $4
             RETURNING *`,
            [data.name, data.description, data.image_url, id]
        );
        return result.rows[0] || null;
    }

    /**
     * Delete category (soft delete by marking inactive)
     */
    async delete(id: string): Promise<boolean> {
        const result = await pgPool.query(
            'UPDATE categories SET is_active = false WHERE id = $1',
            [id]
        );
        return result.rowCount ? result.rowCount > 0 : false;
    }

    /**
     * Hard delete category
     */
    async hardDelete(id: string): Promise<boolean> {
        const result = await pgPool.query(
            'DELETE FROM categories WHERE id = $1',
            [id]
        );
        return result.rowCount ? result.rowCount > 0 : false;
    }

    /**
     * Get products count by category
     */
    async getProductCount(categoryId: string): Promise<number> {
        const result = await pgPool.query(
            'SELECT COUNT(*) as count FROM products WHERE category_id = $1',
            [categoryId]
        );
        return parseInt(result.rows[0].count);
    }
}

export default new CategoryRepository();
