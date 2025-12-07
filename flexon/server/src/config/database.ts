import mongoose from 'mongoose';
import { Pool } from 'pg';
import dotenv from 'dotenv';
import logger from '../utils/logger';

dotenv.config();

// PostgreSQL Pool
export const pgPool = new Pool({
    connectionString: process.env.POSTGRES_URI,
});

// Test PostgreSQL connection on pool error
pgPool.on('error', (err: Error) => {
    logger.error('Unexpected PostgreSQL pool error:', err);
});

// MongoDB Connection (Optional)
export const connectMongo = async () => {
    try {
        if (!process.env.MONGO_URI) {
            logger.warn('⚠️  MongoDB URI not configured. Skipping MongoDB connection.');
            return;
        }
        await mongoose.connect(process.env.MONGO_URI as string);
        logger.info('✅ MongoDB Connected');
    } catch (error) {
        logger.warn('⚠️  MongoDB Connection Failed:', error);
        logger.warn('Continuing without MongoDB...');
        // Don't exit - MongoDB is optional
    }
};

// MongoDB event listeners (optional)
mongoose.connection.on('disconnected', () => {
    logger.debug('MongoDB disconnected');
});

mongoose.connection.on('error', (err: Error) => {
    logger.debug('MongoDB connection error:', err);
});

export const connectDB = async () => {
    await connectMongo();
    try {
        const result = await pgPool.query('SELECT NOW()');
        logger.info(`✅ PostgreSQL Connected at ${result.rows[0].now}`);
    } catch (error) {
        logger.error('❌ PostgreSQL Connection Error:', error);
        process.exit(1);
    }
};
