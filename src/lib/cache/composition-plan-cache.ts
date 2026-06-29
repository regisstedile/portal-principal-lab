// src/lib/cache/composition-plan-cache.ts
import { CompositionPlan } from '@/hooks/use-music-generator';
import { CacheManager } from './cache-manager';

export class CompositionPlanCache {
  private static instance: CompositionPlanCache;

  private constructor() {
    // Private constructor for singleton
  }

  static getInstance(): CompositionPlanCache {
    if (!CompositionPlanCache.instance) {
      CompositionPlanCache.instance = new CompositionPlanCache();
    }
    return CompositionPlanCache.instance;
  }

  async get(key: string): Promise<CompositionPlan | null> {
    return await CacheManager.get<CompositionPlan>(`composition-plan:${key}`);
  }

  async set(key: string, value: CompositionPlan, expirationInSeconds: number = 3600): Promise<boolean> {
    return await CacheManager.set<CompositionPlan>(`composition-plan:${key}`, value, expirationInSeconds);
  }

  async has(key: string): Promise<boolean> {
    return await CacheManager.has(`composition-plan:${key}`);
  }

  async delete(key: string): Promise<boolean> {
    return await CacheManager.del(`composition-plan:${key}`);
  }

  async clear(): Promise<boolean> {
    // Clear all composition plan cache entries
    const keys = await CacheManager.keys('composition-plan:*');
    const results = await Promise.all(keys.map(key => CacheManager.del(key)));
    return results.every(result => result);
  }

  async size(): Promise<number> {
    const keys = await CacheManager.keys('composition-plan:*');
    return keys.length;
  }
}

// Create and export singleton instance
export const compositionPlanCache = CompositionPlanCache.getInstance();