import { Injectable, Inject, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { LRUCache } from 'lru-cache';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);
  private localCache: LRUCache<string, any>;

  constructor(@Inject('REDIS_CLIENT') private readonly redis: Redis) {
    // Local in-memory cache (L1)
    this.localCache = new LRUCache({
      max: 500,
      ttl: 5 * 60 * 1000, // 5 minutes
    });
  }

  // Get ERP-specific permissions
  async getERPPermissions(
    sessionId: string,
  ): Promise<Record<string, string[]> | null> {
    const cacheKey = `erp:${sessionId}`;

    // L1: Check local cache
    const localData = this.localCache.get(cacheKey);
    if (localData) {
      this.logger.debug(`L1 cache hit for session ${sessionId}`);
      return localData;
    }

    // L2: Check Redis for service-specific permissions
    const serviceKey = `session:${sessionId}:service:erp`;
    const serviceData = await this.redis.get(serviceKey);

    if (serviceData) {
      this.logger.debug(`L2 service cache hit for session ${sessionId}`);
      const parsed = JSON.parse(serviceData);
      this.localCache.set(cacheKey, parsed);
      return parsed;
    }

    // L2: Check Redis for full permissions
    const fullKey = `session:${sessionId}:permissions`;
    const fullData = await this.redis.get(fullKey);

    if (fullData) {
      this.logger.debug(`L2 full cache hit for session ${sessionId}`);
      const parsed = JSON.parse(fullData);
      // Yangi struktura: permissions.erp
      const erpPermissions = parsed.permissions?.erp || {};

      // Cache ERP-specific permissions
      this.localCache.set(cacheKey, erpPermissions);
      await this.redis.setex(serviceKey, 1800, JSON.stringify(erpPermissions));

      return erpPermissions;
    }

    this.logger.debug(`Cache miss for session ${sessionId}`);
    return null;
  }

  // Set ERP permissions
  async setERPPermissions(
    sessionId: string,
    permissions: Record<string, string[]>,
    ttl: number = 1800,
  ): Promise<void> {
    const cacheKey = `erp:${sessionId}`;
    const redisKey = `session:${sessionId}:service:erp`;

    // Set in Redis
    await this.redis.setex(redisKey, ttl, JSON.stringify(permissions));

    // Set in local cache
    this.localCache.set(cacheKey, permissions);

    this.logger.debug(`Cached ERP permissions for session ${sessionId}`);
  }

  // Clear session cache
  async clearSessionCache(sessionId: string): Promise<void> {
    const cacheKey = `erp:${sessionId}`;
    this.localCache.delete(cacheKey);

    const redisKey = `session:${sessionId}:service:erp`;
    await this.redis.del(redisKey);

    this.logger.debug(`Cleared cache for session ${sessionId}`);
  }

  getCacheStats() {
    return {
      localCache: {
        size: this.localCache.size,
        maxSize: this.localCache.max,
      },
    };
  }
}
