import { Redis } from 'ioredis';
import { CACHE_CONFIG } from './config';

interface CacheEntry<T> {
    value: T;
    expiry: number;
}

export interface CacheInterface {
    get<T>(key: string): Promise<T | null>;
    set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;
    delete(key: string): Promise<void>;
    clear(): Promise<void>;
}

class RedisCache implements CacheInterface {
    private redis: Redis;
    private static instance: RedisCache;

    private constructor() {
        this.redis = new Redis(process.env.REDIS_URL!);

        this.redis.on('error', (err) => {
            console.error('Redis Client Error:', err);
        });

        this.redis.on('connect', () => {
            console.log('Redis Client Connected');
        });
    }

    public static getInstance(): RedisCache {
        if (!RedisCache.instance) {
            RedisCache.instance = new RedisCache();
        }
        return RedisCache.instance;
    }

    async get<T>(key: string): Promise<T | null> {
        try {
            const data = await this.redis.get(key);
            if (!data) return null;
            return JSON.parse(data) as T;
        } catch (error) {
            console.error('Redis Get Error:', error);
            return null;
        }
    }

    async set<T>(key: string, value: T, ttlSeconds: number = CACHE_CONFIG.PLAN_TTL_MS / 1000): Promise<void> {
        try {
            await this.redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
        } catch (error) {
            console.error('Redis Set Error:', error);
        }
    }

    async delete(key: string): Promise<void> {
        await this.redis.del(key);
    }

    async clear(): Promise<void> {
        await this.redis.flushdb();
    }
}

class InMemoryCache implements CacheInterface {
    private cache: Map<string, CacheEntry<any>>;
    private static instance: InMemoryCache;

    private constructor() {
        this.cache = new Map();
    }

    public static getInstance(): InMemoryCache {
        if (!InMemoryCache.instance) {
            InMemoryCache.instance = new InMemoryCache();
        }
        return InMemoryCache.instance;
    }

    async get<T>(key: string): Promise<T | null> {
        const entry = this.cache.get(key);

        if (!entry) {
            return null;
        }

        if (Date.now() > entry.expiry) {
            this.cache.delete(key);
            return null;
        }

        return entry.value as T;
    }

    async set<T>(key: string, value: T, ttlSeconds: number = CACHE_CONFIG.PLAN_TTL_MS / 1000): Promise<void> {
        const expiry = Date.now() + (ttlSeconds * 1000);
        this.cache.set(key, { value, expiry });

        // Basic cleanup if cache gets too big (prevent memory leaks)
        if (this.cache.size > 1000) {
            const firstKey = this.cache.keys().next().value;
            if (firstKey) this.cache.delete(firstKey);
        }
    }

    async delete(key: string): Promise<void> {
        this.cache.delete(key);
    }

    async clear(): Promise<void> {
        this.cache.clear();
    }
}

// Factory to decide which cache to use
const getCacheInstance = (): CacheInterface => {
    if (process.env.REDIS_URL) {
        console.log('Initializing Redis Cache');
        return RedisCache.getInstance();
    }
    console.log('Initializing In-Memory Cache (Fallback)');
    return InMemoryCache.getInstance();
};

export const serverCache = getCacheInstance();
