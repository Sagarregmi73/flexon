import { pgPool } from '../config/database';
import { hashPassword } from '../utils/password';
import logger from '../utils/logger';

/**
 * Seed admin user in the database
 */
export const seedAdminUser = async () => {
    try {
        logger.info('Seeding admin user...');

        const adminEmail = 'admin@flexon.com';
        const adminPassword = 'Admin@12345';

        // Check if admin already exists
        const existingAdmin = await pgPool.query(
            'SELECT id FROM users WHERE email = $1',
            [adminEmail]
        );

        if (existingAdmin.rows.length > 0) {
            logger.info('✅ Admin user already exists');
            return;
        }

        // Hash password
        const hashedPassword = await hashPassword(adminPassword);

        // Create admin user
        const result = await pgPool.query(
            `INSERT INTO users (email, password_hash, first_name, last_name, role, is_verified, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id, email, first_name, last_name, role`,
            [adminEmail, hashedPassword, 'Admin', 'User', 'admin', true, true]
        );

        logger.info('✅ Admin user created successfully');
        logger.info(`   Email: ${adminEmail}`);
        logger.info(`   Password: ${adminPassword}`);
        logger.info(`   ID: ${result.rows[0].id}`);

    } catch (error) {
        logger.error('❌ Failed to seed admin user:', error);
        throw error;
    }
};

// Run seeding if this file is executed directly
if (require.main === module) {
    seedAdminUser()
        .then(() => {
            logger.info('Admin seeding complete');
            process.exit(0);
        })
        .catch((error) => {
            logger.error('Admin seeding failed:', error);
            process.exit(1);
        });
}
