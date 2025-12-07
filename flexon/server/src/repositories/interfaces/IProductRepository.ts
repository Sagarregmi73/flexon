import { Product, CreateProductInput, UpdateProductInput, ProductFilters, PaginatedProducts } from '../ProductRepository';

/**
 * Product Repository Interface
 */
export interface IProductRepository {
    create(input: CreateProductInput): Promise<Product>;
    findById(id: string): Promise<Product | null>;
    findActiveById(id: string): Promise<Product | null>;
    update(id: string, updates: UpdateProductInput): Promise<Product | null>;
    delete(id: string): Promise<boolean>;
    hardDelete(id: string): Promise<boolean>;
    findWithFilters(
        filters: ProductFilters,
        page?: number,
        limit?: number,
        sortBy?: string,
        sortOrder?: 'asc' | 'desc'
    ): Promise<PaginatedProducts>;
    findBySeller(sellerId: string, page?: number, limit?: number): Promise<PaginatedProducts>;
    updateStock(id: string, quantity: number): Promise<Product | null>;
    isOwnedBySeller(productId: string, sellerId: string): Promise<boolean>;
    getCategories(): Promise<string[]>;
}
