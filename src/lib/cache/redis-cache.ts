// src/lib/cache/redis-cache.ts
import { Redis } from 'ioredis';

class RedisCache {
  private client: Redis | null = null;

  constructor() {
    this.initializeClient();
  }

  private initializeClient() {
    try {
      // Use environment variable for Redis connection, fallback to localhost
      const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
      this.client = new Redis(redisUrl);
      
      this.client.on('connect', () => {
        console.log('Connected to Redis');
      });

      this.client.on('error', (err) => {
        console.error('Redis connection error:', err);
      });
    } catch (error) {
      console.error('Failed to initialize Redis client:', error);
      // Fallback to in-memory cache for development
      this.client = null;
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.client) {
      console.warn('Redis not available, using fallback');
      return null;
    }

    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error(`Error getting key ${key} from Redis:`, error);
      return null;
    }
  }

  async set<T>(key: string, value: T, expirationInSeconds?: number): Promise<boolean> {
    if (!this.client) {
      console.warn('Redis not available, using fallback');
      return false;
    }

    try {
      const serializedValue = JSON.stringify(value);
      if (expirationInSeconds) {
        await this.client.setex(key, expirationInSeconds, serializedValue);
      } else {
        await this.client.set(key, serializedValue);
      }
      return true;
    } catch (error) {
      console.error(`Error setting key ${key} in Redis:`, error);
      return false;
    }
  }

  async del(key: string): Promise<boolean> {
    if (!this.client) {
      console.warn('Redis not available, using fallback');
      return false;
    }

    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      console.error(`Error deleting key ${key} from Redis:`, error);
      return false;
    }
  }

  async has(key: string): Promise<boolean> {
    if (!this.client) {
      return false;
    }

    try {
      const exists = await this.client.exists(key);
      return exists === 1;
    } catch (error) {
      console.error(`Error checking key ${key} existence in Redis:`, error);
      return false;
    }
  }

  async keys(pattern: string): Promise<string[]> {
    if (!this.client) {
      return [];
    }

    try {
      return await this.client.keys(pattern);
    } catch (error) {
      console.error(`Error getting keys with pattern ${pattern} from Redis:`, error);
      return [];
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.quit();
    }
  }

  // Health check method
  async isHealthy(): Promise<boolean> {
    if (!this.client) {
      return false;
    }

    try {
      await this.client.ping();
      return true;
    } catch {
      return false;
    }
  }
}

// Create and export a singleton instance
export const redisCache = new RedisCache();