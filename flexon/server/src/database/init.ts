import { pgPool } from '../config/database';
import fs from 'fs';
import path from 'path';
import logger from '../utils/logger';

/**
 * Initialize database schema
 */
export const initializeDatabase = async () => {
    try {
        logger.info('Initializing database schema...');

        // Read schema files
        const schemaPath = path.join(__dirname, 'schema.sql');
        const rbacSchemaPath = path.join(__dirname, 'schema_rbac.sql');
        const sellerAppSchemaPath = path.join(__dirname, 'schema_seller_applications.sql');

        const schema = fs.readFileSync(schemaPath, 'utf-8');
        const rbacSchema = fs.readFileSync(rbacSchemaPath, 'utf-8');
        const sellerAppSchema = fs.readFileSync(sellerAppSchemaPath, 'utf-8');

        // Execute main schema
        try {
            await pgPool.query(schema);
            logger.info('✅ Main schema executed successfully');
        } catch (error: any) {
            if (error.message && error.message.includes('already exists')) {
                logger.warn('⚠️  Some main schema objects already exist, continuing...');
            } else {
                throw error;
            }
        }

        // Execute RBAC schema
        try {
            await pgPool.query(rbacSchema);
            logger.info('✅ RBAC schema executed successfully');
        } catch (error: any) {
            if (error.message && error.message.includes('already exists')) {
                logger.warn('⚠️  Some RBAC schema objects already exist, continuing...');
            } else {
                throw error;
            }
        }

        // Execute seller applications schema
        try {
            await pgPool.query(sellerAppSchema);
            logger.info('✅ Seller applications schema executed successfully');
        } catch (error: any) {
            if (error.message && error.message.includes('already exists')) {
                logger.warn('⚠️  Seller applications schema already exists');
            } else {
                throw error;
            }
        }

        logger.info('✅ Database initialization completed successfully');
    } catch (error) {
        logger.error('❌ Failed to initialize database schema:', error);
        throw error;
    }
};

// Run initialization if this file is executed directly
if (require.main === module) {
    initializeDatabase()
        .then(() => {
            logger.info('Database initialization complete');
            process.exit(0);
        })
        .catch((error) => {
            logger.error('Database initialization failed:', error);
            process.exit(1);
        });
}
