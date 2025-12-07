import dotenv from 'dotenv';
import logger from '../utils/logger';
import { IUserRepository } from './interfaces/IUserRepository';
import { IProductRepository } from './interfaces/IProductRepository';
import { ISellerRepository } from './interfaces/ISellerRepository';
import { IOrderRepository } from './interfaces/IOrderRepository';
import { ICartRepository } from './interfaces/ICartRepository';

// Import PostgreSQL implementations
import { UserRepository } from './UserRepository';
import { ProductRepository } from './ProductRepository';
import { SellerRepository } from './SellerRepository';
import { OrderRepository } from './OrderRepository';
import { CartRepository } from './CartRepository';

dotenv.config();

/**
 * Repository Factory
 * Creates and returns the appropriate repository implementation based on DB_TYPE environment variable
 * Follows the Factory Pattern and Dependency Inversion Principle
 */
class RepositoryFactory {
    private static instance: RepositoryFactory;
    private dbType: string;

    // Singleton instances of repositories
    private userRepository?: IUserRepository;
    private productRepository?: IProductRepository;
    private sellerRepository?: ISellerRepository;
    private orderRepository?: IOrderRepository;
    private cartRepository?: ICartRepository;

    private constructor() {
        this.dbType = process.env.DB_TYPE || 'postgres';
        logger.info(`Repository Factory initialized with DB_TYPE: ${this.dbType}`);
    }

    /**
     * Get singleton instance of RepositoryFactory
     */
    public static getInstance(): RepositoryFactory {
        if (!RepositoryFactory.instance) {
            RepositoryFactory.instance = new RepositoryFactory();
        }
        return RepositoryFactory.instance;
    }

    /**
     * Get User Repository
     */
    public getUserRepository(): IUserRepository {
        if (!this.userRepository) {
            if (this.dbType === 'mongodb') {
                // TODO: Implement MongoDB version
                // this.userRepository = new MongoUserRepository();
                logger.warn('MongoDB not yet implemented, falling back to PostgreSQL');
                this.userRepository = new UserRepository();
            } else {
                this.userRepository = new UserRepository();
            }
        }
        return this.userRepository;
    }

    /**
     * Get Product Repository
     */
    public getProductRepository(): IProductRepository {
        if (!this.productRepository) {
            if (this.dbType === 'mongodb') {
                logger.warn('MongoDB not yet implemented, falling back to PostgreSQL');
                this.productRepository = new ProductRepository();
            } else {
                this.productRepository = new ProductRepository();
            }
        }
        return this.productRepository;
    }

    /**
     * Get Seller Repository
     */
    public getSellerRepository(): ISellerRepository {
        if (!this.sellerRepository) {
            if (this.dbType === 'mongodb') {
                logger.warn('MongoDB not yet implemented, falling back to PostgreSQL');
                this.sellerRepository = new SellerRepository();
            } else {
                this.sellerRepository = new SellerRepository();
            }
        }
        return this.sellerRepository;
    }

    /**
     * Get Order Repository
     */
    public getOrderRepository(): IOrderRepository {
        if (!this.orderRepository) {
            if (this.dbType === 'mongodb') {
                logger.warn('MongoDB not yet implemented, falling back to PostgreSQL');
                this.orderRepository = new OrderRepository();
            } else {
                this.orderRepository = new OrderRepository();
            }
        }
        return this.orderRepository;
    }

    /**
     * Get Cart Repository
     */
    public getCartRepository(): ICartRepository {
        if (!this.cartRepository) {
            if (this.dbType === 'mongodb') {
                logger.warn('MongoDB not yet implemented, falling back to PostgreSQL');
                this.cartRepository = new CartRepository();
            } else {
                this.cartRepository = new CartRepository();
            }
        }
        return this.cartRepository;
    }

    /**
     * Get current database type
     */
    public getDbType(): string {
        return this.dbType;
    }
}

// Export singleton instance
export const repositoryFactory = RepositoryFactory.getInstance();
