// src/lib/cache/cache-manager.ts
import { redisCache } from './redis-cache';

// Fallback in-memory cache for development/staging
class InMemoryCache {
  private store: Map<string, { value: any; expiry: number | null }> = new Map();

  async get<T>(key: string): Promise<T | null> {
    const item = this.store.get(key);
    if (!item) return null;

    if (item.expiry && item.expiry < Date.now()) {
      this.store.delete(key);
      return null;
    }

    return item.value as T;
  }

  async set<T>(key: string, value: T, expirationInSeconds?: number): Promise<boolean> {
    const expiry = expirationInSeconds ? Date.now() + expirationInSeconds * 1000 : null;
    this.store.set(key, { value, expiry });
    return true;
  }

  async del(key: string): Promise<boolean> {
    return this.store.delete(key);
  }

  async has(key: string): Promise<boolean> {
    const item = this.store.get(key);
    if (!item) return false;

    if (item.expiry && item.expiry < Date.now()) {
      this.store.delete(key);
      return false;
    }

    return true;
  }

  async keys(pattern: string): Promise<string[]> {
    const regex = new RegExp(`^${pattern.replace(/\*/g, '.*')}$`);
    const keys: string[] = [];
    
    for (const [key] of this.store.entries()) {
      if (regex.test(key)) {
        keys.push(key);
      }
    }
    
    return keys;
  }
}

const inMemoryCache = new InMemoryCache();

// Cache manager with Redis fallback
export class CacheManager {
  static async get<T>(key: string): Promise<T | null> {
    // Try Redis first
    let value = await redisCache.get<T>(key);
    
    // If Redis fails or is unavailable, try in-memory cache
    if (value === null) {
      value = await inMemoryCache.get<T>(key);
    }
    
    return value;
  }

  static async set<T>(key: string, value: T, expirationInSeconds?: number): Promise<boolean> {
    // Set in both Redis and in-memory cache
    const redisResult = await redisCache.set<T>(key, value, expirationInSeconds);
    const memoryResult = await inMemoryCache.set<T>(key, value, expirationInSeconds);
    
    return redisResult || memoryResult; // Return true if at least one succeeded
  }

  static async del(key: string): Promise<boolean> {
    // Delete from both Redis and in-memory cache
    const redisResult = await redisCache.del(key);
    const memoryResult = await inMemoryCache.del(key);
    
    return redisResult || memoryResult; // Return true if at least one succeeded
  }

  static async has(key: string): Promise<boolean> {
    // Check Redis first, then fallback to in-memory
    const redisHas = await redisCache.has(key);
    if (redisHas) return true;
    
    return await inMemoryCache.has(key);
  }

  static async keys(pattern: string): Promise<string[]> {
    // Get from both Redis and in-memory cache, deduplicate
    const redisKeys = await redisCache.keys(pattern);
    const memoryKeys = await inMemoryCache.keys(pattern);
    
    // Combine and deduplicate
    const allKeys = [...new Set([...redisKeys, ...memoryKeys])];
    return allKeys;
  }

  static async isHealthy(): Promise<boolean> {
    // Check if Redis is healthy
    return await redisCache.isHealthy();
  }
}

// Export convenience functions
export const cacheGet = async <T>(key: string): Promise<T | null> => {
  return CacheManager.get<T>(key);
};

export const cacheSet = async <T>(key: string, value: T, expirationInSeconds?: number): Promise<boolean> => {
  return CacheManager.set<T>(key, value, expirationInSeconds);
};

export const cacheDel = async (key: string): Promise<boolean> => {
  return CacheManager.del(key);
};