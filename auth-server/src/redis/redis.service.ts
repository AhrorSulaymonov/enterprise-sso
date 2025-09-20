import { Injectable, Inject, Logger } from '@nestjs/common';
import Redis from 'ioredis';

interface PermissionData {
  userId: string;
  username: string;
  permissions: Record<string, Record<string, string[]>>; // { erp: { student: ['get', 'create'] } }
  roles?: Array<{
    system: string;
    name: string;
  }>; 
}

@Injectable()
export class RedisService {
  private readonly logger = new Logger(RedisService.name);

  constructor(@Inject('REDIS_CLIENT') private readonly redis: Redis) {}

  // Full permissions caching
  async setUserPermissions(
    sessionId: string,
    data: PermissionData,
    ttl: number = 1800, // 30 minutes
  ): Promise<void> {
    const key = `session:${sessionId}:permissions`;
    await this.redis.setex(key, ttl, JSON.stringify(data));
    this.logger.debug(`Cached full permissions for session ${sessionId}`);
  }

  async getUserPermissions(sessionId: string): Promise<PermissionData | null> {
    const key = `session:${sessionId}:permissions`;
    const data = await this.redis.get(key);
    return data ? JSON.parse(data) : null;
  }

  // Service-specific permissions (for optimization)
  async setServicePermissions(
    sessionId: string,
    service: string,
    permissions: Record<string, string[]>,
    ttl: number = 1800,
  ): Promise<void> {
    const key = `session:${sessionId}:service:${service}`;
    await this.redis.setex(key, ttl, JSON.stringify(permissions));
    this.logger.debug(`Cached ${service} permissions for session ${sessionId}`);
  }

  async getServicePermissions(
    sessionId: string,
    service: string,
  ): Promise<Record<string, string[]> | null> {
    const key = `session:${sessionId}:service:${service}`;
    const data = await this.redis.get(key);
    return data ? JSON.parse(data) : null;
  }

  // Session invalidation
  async invalidateSession(sessionId: string): Promise<void> {
    const pattern = `session:${sessionId}:*`;
    const keys = await this.redis.keys(pattern);

    if (keys.length > 0) {
      await this.redis.del(...keys);
      this.logger.debug(`Invalidated all cache for session ${sessionId}`);
    }
  }

  // Invalidate all user sessions (when role changes)
  async invalidateUserSessions(userId: string): Promise<void> {
    const pattern = `session:*:permissions`;
    const keys = await this.redis.keys(pattern);

    for (const key of keys) {
      const data = await this.redis.get(key);
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed.userId === userId) {
          const sessionId = key.split(':')[1];
          await this.invalidateSession(sessionId);
        }
      }
    }

    this.logger.debug(`Invalidated all sessions for user ${userId}`);
  }
}
