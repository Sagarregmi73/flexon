import { createClient } from 'redis';
import logger from '../utils/logger';
import dotenv from 'dotenv';

dotenv.config();

const redisClient = createClient({
    url: process.env.REDIS_URI || 'redis://localhost:6379',
});

redisClient.on('error', (err) => {
    logger.error('❌ Redis Client Error:', err);
});

redisClient.on('connect', () => {
    logger.info('✅ Redis Client Connected');
});

redisClient.on('ready', () => {
    logger.info('✅ Redis Client Ready');
});

export const connectRedis = async () => {
    try {
        await redisClient.connect();
    } catch (error) {
        logger.error('❌ Redis Connection Error:', error);
        // Don't exit process - Redis is not critical for basic functionality
    }
};

export default redisClient;
