import { Order, OrderWithItems, OrderItem, CreateOrderInput } from '../OrderRepository';

/**
 * Order Repository Interface
 */
export interface IOrderRepository {
    createOrder(input: CreateOrderInput): Promise<Order>;
    findById(id: string): Promise<OrderWithItems | null>;
    findByUserId(userId: string, page?: number, limit?: number): Promise<{ orders: Order[]; total: number }>;
    updateStatus(id: string, status: Order['status']): Promise<Order | null>;
    updatePaymentStatus(id: string, paymentStatus: Order['payment_status']): Promise<Order | null>;
    findBySellerId(sellerId: string, page?: number, limit?: number): Promise<{ orders: any[]; total: number }>;
}
