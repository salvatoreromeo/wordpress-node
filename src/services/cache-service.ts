import { CacheItem } from "../types";

export class CacheService {
  private cache: Map<string, CacheItem> = new Map();
  private timeout: number;

  constructor(timeout: number = 300000) {
    // 5 minutes default
    this.timeout = timeout;
  }

  get(key: string): string | null {
    const cached = this.cache.get(key);

    if (cached && Date.now() - cached.timestamp < this.timeout) {
      return cached.data;
    }

    // Remove expired cache entry
    if (cached) {
      this.cache.delete(key);
    }

    return null;
  }

  set(key: string, data: string): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    });
  }

  has(key: string): boolean {
    const cached = this.cache.get(key);
    return !!(cached && Date.now() - cached.timestamp < this.timeout);
  }

  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }

  // Clean up expired entries
  cleanup(): number {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, item] of this.cache.entries()) {
      if (now - item.timestamp >= this.timeout) {
        this.cache.delete(key);
        cleaned++;
      }
    }

    return cleaned;
  }

  // Get cache statistics
  getStats(): {
    size: number;
    timeout: number;
    oldestEntry?: number;
    newestEntry?: number;
  } {
    const entries = Array.from(this.cache.values());
    const timestamps = entries.map((entry) => entry.timestamp);

    return {
      size: this.cache.size,
      timeout: this.timeout,
      oldestEntry: timestamps.length > 0 ? Math.min(...timestamps) : undefined,
      newestEntry: timestamps.length > 0 ? Math.max(...timestamps) : undefined,
    };
  }
}
