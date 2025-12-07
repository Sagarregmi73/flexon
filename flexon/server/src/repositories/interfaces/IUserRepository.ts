import { User, CreateUserInput } from '../UserRepository';

/**
 * User Repository Interface
 * This interface defines the contract that all User repository implementations must follow
 */
export interface IUserRepository {
    /**
     * Create a new user
     */
    create(input: CreateUserInput): Promise<User>;

    /**
     * Find user by email
     */
    findByEmail(email: string): Promise<User | null>;

    /**
     * Find user by ID
     */
    findById(id: string): Promise<User | null>;

    /**
     * Update user profile
     */
    update(id: string, updates: Partial<User>): Promise<User | null>;

    /**
     * Store refresh token
     */
    storeRefreshToken(userId: string, token: string, expiresAt: Date): Promise<void>;

    /**
     * Find refresh token
     */
    findRefreshToken(token: string): Promise<{ user_id: string } | null>;

    /**
     * Delete refresh token
     */
    deleteRefreshToken(token: string): Promise<void>;

    /**
     * Delete all user's refresh tokens (logout from all devices)
     */
    deleteAllUserRefreshTokens(userId: string): Promise<void>;
}
