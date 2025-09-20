import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../entities/user.entity';
import { Session } from '../entities/session.entity';
import { System } from '../entities/system.entity';
import { RedisService } from '../redis/redis.service';
import { LoginDto } from './dto/login.dto';

export interface AccessibleSystem {
  code: string;
  name: string;
  url: string;
  icon: string;
  description: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Session)
    private sessionRepository: Repository<Session>,
    @InjectRepository(System)
    private systemRepository: Repository<System>,
    private jwtService: JwtService,
    private redisService: RedisService,
  ) {}

  async login(loginDto: LoginDto, ipAddress: string, userAgent?: string) {
    const { username, password } = loginDto;

    // Find user with roles and systems
    const user = await this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.roles', 'role')
      .leftJoinAndSelect('role.system', 'system')
      .where('(user.username = :username OR user.email = :username)', {
        username,
      })
      .andWhere('user.isActive = :isActive', { isActive: true })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user has any roles
    if (!user.roles || user.roles.length === 0) {
      this.logger.warn(`User ${user.username} has no roles assigned`);
      throw new UnauthorizedException('No roles assigned to user');
    }

    // Generate session ID
    const sessionId = uuidv4();

    // Aggregate permissions by system
    const aggregatedPermissions = this.aggregateUserPermissions(user.roles);

    // Create minimal JWT
    const accessToken = this.jwtService.sign(
      {
        sub: user.id,
        username: user.username,
        sid: sessionId,
      },
      { expiresIn: process.env.JWT_EXPIRES_IN || '30m' },
    );

    const refreshToken = this.jwtService.sign(
      {
        sub: user.id,
        type: 'refresh',
        sid: sessionId,
      },
      { expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d' },
    );

    // Store permissions in Redis
    await this.redisService.setUserPermissions(sessionId, {
      userId: user.id,
      username: user.username,
      permissions: aggregatedPermissions,
      roles: user.roles.map((role) => ({
        system: role.system.code,
        name: role.name,
      })),
    });

    // Cache system-specific permissions
    for (const [systemCode, permissions] of Object.entries(
      aggregatedPermissions,
    )) {
      await this.redisService.setServicePermissions(
        sessionId,
        systemCode,
        permissions as Record<string, string[]>,
      );
    }

    // Save session to database
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.sessionRepository.save({
      userId: user.id,
      sessionId,
      refreshToken,
      ipAddress,
      userAgent,
      expiresAt,
      isActive: true,
    });

    // Update last login
    await this.userRepository.update(user.id, { lastLoginAt: new Date() });

    this.logger.log(
      `User ${user.username} logged in with session ${sessionId}`,
    );

    // Get accessible systems
    const accessibleSystems = await this.getAccessibleSystems(user.roles);

    const result = {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        roles: user.roles.map((role) => ({
          system: role.system.code,
          name: role.name,
          permissions: role.permissions,
        })),
        permissions: aggregatedPermissions,
        systems: accessibleSystems,
      },
      accessToken,
      refreshToken,
      sessionId,
    };

    return result;
  }

  private aggregateUserPermissions(
    roles: any[],
  ): Record<string, Record<string, string[]>> {
    const aggregated: Record<string, Record<string, string[]>> = {};

    for (const role of roles) {
      const systemCode = role.system.code;

      if (!aggregated[systemCode]) {
        aggregated[systemCode] = {};
      }

      // Merge permissions for this system
      for (const [resource, actions] of Object.entries(role.permissions)) {
        if (!aggregated[systemCode][resource]) {
          aggregated[systemCode][resource] = [];
        }

        const existingActions = aggregated[systemCode][resource];
        const newActions = (actions as string[]).filter(
          (action) => !existingActions.includes(action),
        );
        existingActions.push(...newActions);
      }
    }

    return aggregated;
  }

  private async getAccessibleSystems(
    roles: any[],
  ): Promise<AccessibleSystem[]> {
    const systemCodes = [...new Set(roles.map((role) => role.system.code))];

    const systems = await this.systemRepository.find({
      where: systemCodes.map((code) => ({ code, isActive: true })),
    });

    return systems.map((system) => ({
      code: system.code,
      name: system.name,
      url: system.url,
      icon: system.icon,
      description: system.description,
    }));
  }

  async validateToken(token: string) {
    try {
      const payload = this.jwtService.verify(token);
      const cachedData = await this.redisService.getUserPermissions(
        payload.sid,
      );

      if (!cachedData) {
        const user = await this.userRepository.findOne({
          where: { id: payload.sub, isActive: true },
          relations: ['roles', 'roles.system'],
        });

        if (!user) {
          return null;
        }

        const aggregatedPermissions = this.aggregateUserPermissions(user.roles);

        await this.redisService.setUserPermissions(payload.sid, {
          userId: user.id,
          username: user.username,
          permissions: aggregatedPermissions,
        });

        const accessibleSystems = await this.getAccessibleSystems(user.roles);

        return {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          sessionId: payload.sid,
          roles: user.roles.map((role) => ({
            system: role.system.code,
            name: role.name,
            permissions: role.permissions,
          })),
          permissions: aggregatedPermissions,
          systems: accessibleSystems,
        };
      }

      const systems = await this.getSystemsFromPermissions(
        cachedData.permissions,
      );

      return {
        id: cachedData.userId,
        username: cachedData.username,
        sessionId: payload.sid,
        permissions: cachedData.permissions,
        roles: cachedData.roles || [],
        systems: systems,
      };
    } catch (error) {
      this.logger.error('Token validation failed:', error.message);
      return null;
    }
  }

  private async getSystemsFromPermissions(
    permissions: Record<string, Record<string, string[]>>,
  ): Promise<AccessibleSystem[]> {
    const systemCodes = Object.keys(permissions);

    if (systemCodes.length === 0) {
      return [];
    }

    const systems = await this.systemRepository
      .createQueryBuilder('system')
      .where('system.code IN (:...codes)', { codes: systemCodes })
      .andWhere('system.isActive = :isActive', { isActive: true })
      .getMany();

    return systems.map((system) => ({
      code: system.code,
      name: system.name,
      url: system.url,
      icon: system.icon,
      description: system.description,
    }));
  }

  async refreshToken(refreshToken: string, ipAddress: string) {
    try {
      const payload = this.jwtService.verify(refreshToken);

      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const session = await this.sessionRepository.findOne({
        where: {
          sessionId: payload.sid,
          refreshToken,
          isActive: true,
        },
      });

      if (!session || session.expiresAt < new Date()) {
        throw new UnauthorizedException('Refresh token expired');
      }

      const user = await this.userRepository.findOne({
        where: { id: payload.sub, isActive: true },
        relations: ['roles', 'roles.system'],
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // Generate new session ID
      const newSessionId = uuidv4();

      // Aggregate permissions
      const aggregatedPermissions = this.aggregateUserPermissions(user.roles);

      // Create new tokens
      const newAccessToken = this.jwtService.sign(
        {
          sub: user.id,
          username: user.username,
          sid: newSessionId,
        },
        { expiresIn: process.env.JWT_EXPIRES_IN },
      );

      const newRefreshToken = this.jwtService.sign(
        {
          sub: user.id,
          type: 'refresh',
          sid: newSessionId,
        },
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN },
      );

      // Store new permissions in Redis
      await this.redisService.setUserPermissions(newSessionId, {
        userId: user.id,
        username: user.username,
        permissions: aggregatedPermissions,
      });

      // Invalidate old session
      await this.redisService.invalidateSession(payload.sid);
      await this.sessionRepository.update(session.id, { isActive: false });

      // Create new session
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      await this.sessionRepository.save({
        userId: user.id,
        sessionId: newSessionId,
        refreshToken: newRefreshToken,
        ipAddress,
        expiresAt,
        isActive: true,
      });

      const accessibleSystems = await this.getAccessibleSystems(user.roles);

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        sessionId: newSessionId,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          systems: accessibleSystems,
        },
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(sessionId: string): Promise<void> {
    // Invalidate Redis cache
    await this.redisService.invalidateSession(sessionId);

    // Deactivate session in DB
    await this.sessionRepository.update(
      { sessionId, isActive: true },
      { isActive: false },
    );

    this.logger.log(`Session ${sessionId} logged out`);
  }

  decodeToken(token: string): any {
    try {
      return this.jwtService.decode(token);
    } catch (error) {
      return null;
    }
  }
}
