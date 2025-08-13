import { CacheService } from "../src/services/cache-service";

describe("CacheService", () => {
  let cacheService: CacheService;
  const testTimeout = 1000; // 1 second for testing

  beforeEach(() => {
    cacheService = new CacheService(testTimeout);
  });

  describe("set and get", () => {
    it("should store and retrieve data", () => {
      const key = "test-key";
      const data = "test-data";

      cacheService.set(key, data);
      const result = cacheService.get(key);

      expect(result).toBe(data);
    });

    it("should return null for non-existent key", () => {
      const result = cacheService.get("non-existent");
      expect(result).toBeNull();
    });

    it("should return null for expired data", async () => {
      const key = "expired-key";
      const data = "expired-data";

      cacheService.set(key, data);

      // Wait for cache to expire
      await new Promise((resolve) => setTimeout(resolve, testTimeout + 100));

      const result = cacheService.get(key);
      expect(result).toBeNull();
    });
  });

  describe("has", () => {
    it("should return true for existing valid data", () => {
      const key = "test-key";
      cacheService.set(key, "test-data");

      expect(cacheService.has(key)).toBe(true);
    });

    it("should return false for non-existent key", () => {
      expect(cacheService.has("non-existent")).toBe(false);
    });

    it("should return false for expired data", async () => {
      const key = "expired-key";
      cacheService.set(key, "test-data");

      await new Promise((resolve) => setTimeout(resolve, testTimeout + 100));

      expect(cacheService.has(key)).toBe(false);
    });
  });

  describe("delete", () => {
    it("should delete existing data", () => {
      const key = "test-key";
      cacheService.set(key, "test-data");

      expect(cacheService.delete(key)).toBe(true);
      expect(cacheService.get(key)).toBeNull();
    });

    it("should return false for non-existent key", () => {
      expect(cacheService.delete("non-existent")).toBe(false);
    });
  });

  describe("clear", () => {
    it("should clear all data", () => {
      cacheService.set("key1", "data1");
      cacheService.set("key2", "data2");

      expect(cacheService.size()).toBe(2);

      cacheService.clear();

      expect(cacheService.size()).toBe(0);
      expect(cacheService.get("key1")).toBeNull();
      expect(cacheService.get("key2")).toBeNull();
    });
  });

  describe("size", () => {
    it("should return correct size", () => {
      expect(cacheService.size()).toBe(0);

      cacheService.set("key1", "data1");
      expect(cacheService.size()).toBe(1);

      cacheService.set("key2", "data2");
      expect(cacheService.size()).toBe(2);
    });
  });

  describe("cleanup", () => {
    it("should remove expired entries", async () => {
      cacheService.set("valid-key", "valid-data");
      cacheService.set("expired-key", "expired-data");

      // Wait for one entry to expire
      await new Promise((resolve) => setTimeout(resolve, testTimeout + 100));

      const cleaned = cacheService.cleanup();

      expect(cleaned).toBe(2);
      expect(cacheService.size()).toBe(0);
      expect(cacheService.get("valid-key")).toBeNull();
      expect(cacheService.get("expired-key")).toBeNull();
    });

    it("should return 0 when no expired entries", () => {
      cacheService.set("key1", "data1");
      cacheService.set("key2", "data2");

      const cleaned = cacheService.cleanup();

      expect(cleaned).toBe(0);
      expect(cacheService.size()).toBe(2);
    });
  });

  describe("getStats", () => {
    it("should return correct statistics", () => {
      const now = Date.now();

      cacheService.set("key1", "data1");
      cacheService.set("key2", "data2");

      const stats = cacheService.getStats();

      expect(stats.size).toBe(2);
      expect(stats.timeout).toBe(testTimeout);
      expect(stats.oldestEntry).toBeGreaterThanOrEqual(now);
      expect(stats.newestEntry).toBeGreaterThanOrEqual(now);
      expect(stats.oldestEntry).toBeLessThanOrEqual(stats.newestEntry!);
    });

    it("should return undefined for oldest/newest when cache is empty", () => {
      const stats = cacheService.getStats();

      expect(stats.size).toBe(0);
      expect(stats.timeout).toBe(testTimeout);
      expect(stats.oldestEntry).toBeUndefined();
      expect(stats.newestEntry).toBeUndefined();
    });
  });
});
