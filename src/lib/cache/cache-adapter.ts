/**
 * Cache Adapter Interface
 *
 * Abstract interface for cache implementations.
 * Supports Redis, Memory, and localStorage backends.
 */

export interface CacheAdapter<T = unknown> {
  /**
   * Store a value in the cache
   * @param key - Cache key
   * @param value - Value to cache
   * @param ttl - Time to live in milliseconds (optional)
   */
  set(key: string, value: T, ttl?: number): Promise<void>;

  /**
   * Retrieve a value from the cache
   * @param key - Cache key
   * @returns The cached value or null if not found/expired
   */
  get(key: string): Promise<T | null>;

  /**
   * Delete a value from the cache
   * @param key - Cache key
   */
  delete(key: string): Promise<void>;

  /**
   * Clear all values with a specific prefix
   * @param prefix - Key prefix to clear
   */
  clear(prefix?: string): Promise<void>;

  /**
   * Check if the cache is connected/available
   */
  ping(): Promise<boolean>;

  /**
   * Get cache statistics
   */
  getStats?(): Promise<CacheStats>;
}

export interface CacheStats {
  hits: number;
  misses: number;
  keys: number;
  memoryUsage?: number;
}

export interface CacheConfig {
  prefix: string;
  defaultTTL?: number;
  enableStats?: boolean;
}
