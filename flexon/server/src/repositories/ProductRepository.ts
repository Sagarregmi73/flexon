import { BaseRepository } from './BaseRepository';
import { IProductRepository } from './interfaces/IProductRepository';

export interface Product {
    id: string;
    seller_id: string;
    name: string;
    description: string;
    price: number;
    stock_quantity: number;
    category: string;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
}

export interface CreateProductInput {
    sellerId: string;
    name: string;
    description: string;
    price: number;
    stockQuantity: number;
    category: string;
}

export interface UpdateProductInput {
    name?: string;
    description?: string;
    price?: number;
    stockQuantity?: number;
    category?: string;
    categoryId?: string;
    isActive?: boolean;
}

export interface ProductFilters {
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    search?: string;
    sellerId?: string;
    isActive?: boolean;
}

export interface PaginatedProducts {
    products: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export class ProductRepository extends BaseRepository implements IProductRepository {
    /**
     * Create a new product
     */
    async create(input: CreateProductInput): Promise<Product> {
        const query = `
            INSERT INTO products (seller_id, name, description, price, stock_quantity, category)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `;

        const result = await this.queryOne<Product>(query, [
            input.sellerId,
            input.name,
            input.description,
            input.price,
            input.stockQuantity,
            input.category,
        ]);

        if (!result) {
            throw new Error('Failed to create product');
        }

        return result;
    }

    /**
     * Find product by ID
     */
    async findById(id: string): Promise<Product | null> {
        const query = 'SELECT * FROM products WHERE id = $1';
        return await this.queryOne<Product>(query, [id]);
    }

    /**
     * Find active product by ID (for public viewing)
     */
    async findActiveById(id: string): Promise<Product | null> {
        const query = 'SELECT * FROM products WHERE id = $1 AND is_active = true';
        return await this.queryOne<Product>(query, [id]);
    }

    /**
     * Update product
     */
    async update(id: string, updates: UpdateProductInput): Promise<Product | null> {
        const fields: string[] = [];
        const values: any[] = [];
        let paramCount = 1;

        const fieldMap: Record<string, string> = {
            name: 'name',
            description: 'description',
            price: 'price',
            stockQuantity: 'stock_quantity',
            category: 'category',
            isActive: 'is_active',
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
            UPDATE products 
            SET ${fields.join(', ')}
            WHERE id = $${paramCount}
            RETURNING *
        `;

        return await this.queryOne<Product>(query, values);
    }

    /**
     * Delete product (soft delete by setting is_active = false)
     */
    async delete(id: string): Promise<boolean> {
        const query = 'UPDATE products SET is_active = false WHERE id = $1';
        const result = await this.query(query, [id]);
        return result.rowCount !== null && result.rowCount > 0;
    }

    /**
     * Hard delete product
     */
    async hardDelete(id: string): Promise<boolean> {
        const query = 'DELETE FROM products WHERE id = $1';
        const result = await this.query(query, [id]);
        return result.rowCount !== null && result.rowCount > 0;
    }

    /**
     * Find products with filters and pagination
     */
    async findWithFilters(
        filters: ProductFilters,
        page: number = 1,
        limit: number = 12,
        sortBy: string = 'created_at',
        sortOrder: 'asc' | 'desc' = 'desc'
    ): Promise<PaginatedProducts> {
        const conditions: string[] = [];
        const values: any[] = [];
        let paramCount = 1;

        // Default to active products unless explicitly filtering by isActive
        if (filters.isActive !== undefined) {
            conditions.push(`is_active = $${paramCount}`);
            values.push(filters.isActive);
            paramCount++;
        } else {
            conditions.push('is_active = true');
        }

        if (filters.category) {
            conditions.push(`category = $${paramCount}`);
            values.push(filters.category);
            paramCount++;
        }

        if (filters.minPrice !== undefined) {
            conditions.push(`price >= $${paramCount}`);
            values.push(filters.minPrice);
            paramCount++;
        }

        if (filters.maxPrice !== undefined) {
            conditions.push(`price <= $${paramCount}`);
            values.push(filters.maxPrice);
            paramCount++;
        }

        if (filters.sellerId) {
            conditions.push(`seller_id = $${paramCount}`);
            values.push(filters.sellerId);
            paramCount++;
        }

        if (filters.search) {
            conditions.push(`(name ILIKE $${paramCount} OR description ILIKE $${paramCount})`);
            values.push(`%${filters.search}%`);
            paramCount++;
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        // Count total
        const countQuery = `SELECT COUNT(*) as count FROM products ${whereClause}`;
        const countResult = await this.queryOne<{ count: string }>(countQuery, values);
        const total = parseInt(countResult?.count || '0');

        // Get products
        const offset = (page - 1) * limit;
        const allowedSortFields = ['price', 'created_at', 'name'];
        const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
        const safeSortOrder = sortOrder === 'asc' ? 'ASC' : 'DESC';

        const productsQuery = `
            SELECT * FROM products 
            ${whereClause}
            ORDER BY ${safeSortBy} ${safeSortOrder}
            LIMIT $${paramCount} OFFSET $${paramCount + 1}
        `;

        const products = await this.queryMany<Product>(productsQuery, [...values, limit, offset]);

        return {
            products,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }

    /**
     * Get products by seller
     */
    async findBySeller(sellerId: string, page: number = 1, limit: number = 12): Promise<PaginatedProducts> {
        return await this.findWithFilters({ sellerId }, page, limit);
    }

    /**
     * Update stock quantity
     */
    async updateStock(id: string, quantity: number): Promise<Product | null> {
        const query = `
            UPDATE products 
            SET stock_quantity = stock_quantity + $1
            WHERE id = $2
            RETURNING *
        `;
        return await this.queryOne<Product>(query, [quantity, id]);
    }

    /**
     * Check if product belongs to seller
     */
    async isOwnedBySeller(productId: string, sellerId: string): Promise<boolean> {
        const query = 'SELECT id FROM products WHERE id = $1 AND seller_id = $2';
        const result = await this.queryOne(query, [productId, sellerId]);
        return result !== null;
    }

    /**
     * Get all categories
     */
    async getCategories(): Promise<string[]> {
        const query = 'SELECT DISTINCT category FROM products WHERE is_active = true ORDER BY category';
        const results = await this.queryMany<{ category: string }>(query);
        return results.map(r => r.category);
    }
}

export default new ProductRepository();
