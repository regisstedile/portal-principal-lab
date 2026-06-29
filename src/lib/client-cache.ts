import { CompositionPlan } from '@/hooks/use-music-generator';

interface CacheEntry<T> {
    data: T;
    timestamp: number;
    ttl: number;
}

class LocalStorageCache<T> {
    private prefix: string;

    constructor(prefix: string) {
        this.prefix = prefix;
    }

    set(key: string, data: T, ttl: number = 3600000): void {
        if (typeof window === 'undefined') return;

        try {
            const entry: CacheEntry<T> = {
                data,
                timestamp: Date.now(),
                ttl,
            };
            localStorage.setItem(`${this.prefix}:${key}`, JSON.stringify(entry));
        } catch (error) {
            console.warn('Failed to save to cache:', error);
        }
    }

    get(key: string): T | null {
        if (typeof window === 'undefined') return null;

        try {
            const item = localStorage.getItem(`${this.prefix}:${key}`);
            if (!item) return null;

            const entry: CacheEntry<T> = JSON.parse(item);

            // Check if expired
            if (Date.now() - entry.timestamp > entry.ttl) {
                this.delete(key);
                return null;
            }

            return entry.data;
        } catch (error) {
            console.warn('Failed to read from cache:', error);
            return null;
        }
    }

    delete(key: string): void {
        if (typeof window === 'undefined') return;
        localStorage.removeItem(`${this.prefix}:${key}`);
    }

    clear(): void {
        if (typeof window === 'undefined') return;

        Object.keys(localStorage)
            .filter((key) => key.startsWith(this.prefix))
            .forEach((key) => localStorage.removeItem(key));
    }
}

// Export a singleton instance for music plans
export const planCache = new LocalStorageCache<CompositionPlan>('music-plan');
