import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { pgPool } from '../config/database';

/**
 * Base Repository Pattern
 * Provides abstraction over database operations
 */
export class BaseRepository {
    protected pool: Pool;

    constructor() {
        this.pool = pgPool;
    }

    /**
     * Execute a parameterized query
     */
    protected async query<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<QueryResult<T>> {
        return await this.pool.query<T>(text, params);
    }

    /**
     * Execute a query and return the first row
     */
    protected async queryOne<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<T | null> {
        const result = await this.pool.query<T>(text, params);
        return result.rows[0] || null;
    }

    /**
     * Execute a query and return all rows
     */
    protected async queryMany<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<T[]> {
        const result = await this.pool.query<T>(text, params);
        return result.rows;
    }

    /**
     * Begin a transaction
     */
    async beginTransaction(): Promise<PoolClient> {
        const client = await this.pool.connect();
        await client.query('BEGIN');
        return client;
    }

    /**
     * Commit a transaction
     */
    async commitTransaction(client: PoolClient): Promise<void> {
        await client.query('COMMIT');
        client.release();
    }

    /**
     * Rollback a transaction
     */
    async rollbackTransaction(client: PoolClient): Promise<void> {
        await client.query('ROLLBACK');
        client.release();
    }
}
