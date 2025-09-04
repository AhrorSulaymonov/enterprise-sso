import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../entities/user.entity';
import { Session } from '../entities/session.entity';
import { RedisService } from '../redis/redis.service';
import { LoginDto } from './dto/login.dto';

interface System {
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
    private jwtService: JwtService,
    private redisService: RedisService,
  ) {}

  async login(loginDto: LoginDto, ipAddress: string, userAgent?: string) {
    const { username, password } = loginDto;

    // Find user with role
    const user = await this.userRepository.findOne({
      where: [
        { username, isActive: true },
        { email: username, isActive: true },//loginuniqe
      ],
      relations: ['role'],
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Generate session ID
    const sessionId = uuidv4();

    // Create MINIMAL JWT
    const accessToken = this.jwtService.sign(
      {
        sub: user.id,
        username: user.username,
        sid: sessionId,
        role: user.role.name,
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

    // Store full permissions in Redis
    await this.redisService.setUserPermissions(sessionId, {
      userId: user.id,
      roleId: user.role.id,
      roleName: user.role.name,
      permissions: user.role.permissions,
    });

    // Also cache service-specific permissions
    const services = ['auth', 'erp', 'crm', 'hrm'] as const;
    for (const service of services) {
      if (user.role.permissions[service]) {
        await this.redisService.setServicePermissions(
          sessionId,
          service,
          user.role.permissions[service],
        );
      }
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
    });

    // Update last login
    await this.userRepository.update(user.id, { lastLoginAt: new Date() });

    this.logger.log(
      `User ${user.username} logged in with session ${sessionId}`,
    );

    // Get accessible systems for user
    const accessibleSystems = this.getAccessibleSystems(user.role.permissions);

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        role: {
          name: user.role.name,
          permissions: user.role.permissions, // MUHIM: permissions qaytarish
        },
        systems: accessibleSystems,
      },
      accessToken,
      refreshToken,
      sessionId,
    };
  }

  private getAccessibleSystems(permissions: any) {
    const systems: System[] = [];

    if (permissions.erp && Object.keys(permissions.erp).length > 0) {
      systems.push({
        name: 'ERP',
        url: 'http://localhost:5001',
        icon: '📊',
        description: 'Enterprise Resource Planning',
      });
    }

    if (permissions.crm && Object.keys(permissions.crm).length > 0) {
      systems.push({
        name: 'CRM',
        url: 'http://localhost:5002',
        icon: '👥',
        description: 'Customer Relationship Management',
      });
    }

    if (permissions.hrm && Object.keys(permissions.hrm).length > 0) {
      systems.push({
        name: 'HRM',
        url: 'http://localhost:5003',
        icon: '👨‍💼',
        description: 'Human Resource Management',
      });
    }

    return systems;
  }

  async validateToken(token: string) {
    try {
      const payload = this.jwtService.verify(token);

      // Get permissions from Redis
      const permissions = await this.redisService.getUserPermissions(
        payload.sid,
      );

      if (!permissions) {
        // If not in cache, fetch from DB and re-cache
        const user = await this.userRepository.findOne({
          where: { id: payload.sub, isActive: true },
          relations: ['role'],
        });

        if (!user) {
          return null;
        }

        // Re-cache permissions
        await this.redisService.setUserPermissions(payload.sid, {
          userId: user.id,
          roleId: user.role.id,
          roleName: user.role.name,
          permissions: user.role.permissions,
        });

        return {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          sessionId: payload.sid,
          role: {
            name: user.role.name,
            permissions: user.role.permissions,
          },
        };
      }

      return {
        id: permissions.userId,
        username: payload.username,
        sessionId: payload.sid,
        role: {
          name: permissions.roleName,
          permissions: permissions.permissions,
        },
      };
    } catch (error) {
      this.logger.error('Token validation failed:', error.message);
      return null;
    }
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
        relations: ['role'],
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // Generate new session ID
      const newSessionId = uuidv4();

      // Create new tokens
      const newAccessToken = this.jwtService.sign(
        {
          sub: user.id,
          username: user.username,
          sid: newSessionId,
          role: user.role.name,
        },
        { expiresIn: process.env.JWT_EXPIRES_IN || '30m' },
      );

      const newRefreshToken = this.jwtService.sign(
        {
          sub: user.id,
          type: 'refresh',
          sid: newSessionId,
        },
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d' },
      );

      // Store new permissions in Redis
      await this.redisService.setUserPermissions(newSessionId, {
        userId: user.id,
        roleId: user.role.id,
        roleName: user.role.name,
        permissions: user.role.permissions,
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
      });

      const accessibleSystems = this.getAccessibleSystems(
        user.role.permissions,
      );

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        sessionId: newSessionId,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          role: user.role.name,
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

  // AuthService class'ga qo'shish
  decodeToken(token: string): any {
    try {
      return this.jwtService.decode(token);
    } catch (error) {
      return null;
    }
  }
}
