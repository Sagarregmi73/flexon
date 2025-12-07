import { Seller, CreateSellerInput } from '../SellerRepository';

/**
 * Seller Repository Interface
 */
export interface ISellerRepository {
    create(input: CreateSellerInput): Promise<Seller>;
    findById(id: string): Promise<Seller | null>;
    findByUserId(userId: string): Promise<Seller | null>;
    updateApprovalStatus(id: string, isApproved: boolean): Promise<Seller | null>;
    isApproved(sellerId: string): Promise<boolean>;
    update(id: string, updates: Partial<CreateSellerInput>): Promise<Seller | null>;
}
