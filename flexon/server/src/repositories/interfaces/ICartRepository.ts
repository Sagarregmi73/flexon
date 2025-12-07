import { CartItem, CartItemWithProduct } from '../CartRepository';

/**
 * Cart Repository Interface
 */
export interface ICartRepository {
    addItem(userId: string, productId: string, quantity: number): Promise<CartItem>;
    getCartItems(userId: string): Promise<CartItemWithProduct[]>;
    updateQuantity(userId: string, productId: string, quantity: number): Promise<CartItem | null>;
    removeItem(userId: string, productId: string): Promise<CartItem | null>;
    clearCart(userId: string): Promise<void>;
    getCartTotal(userId: string): Promise<number>;
}
